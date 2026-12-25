import type { KkmTarget } from "@prisma/client";

export interface LiteratureSuggestion {
  id: string;
  title: string;
  authors: string;
  description: string;
  coverUrl: string | null;
  previewUrl: string | null;
  source: "Open Library" | "Project Gutenberg" | "Google Books" | "Kurasi SIGAP";
  ageRange: string;
  gradeRange: string;
  kkmTarget: KkmTarget;
  literacyFocus: string;
  subjectTopic: string;
  durationMinutes: number;
  guidanceSteps: string;
}

interface CacheEntry {
  expiresAt: number;
  items: LiteratureSuggestion[];
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 menit

const SUBJECT_TRANSLATIONS: Record<string, string> = {
  matematika: "mathematics arithmetic",
  ipa: "science nature",
  ipas: "science nature social",
  sains: "science experiments",
  "bahasa indonesia": "reading stories fables",
  "bahasa inggris": "english vocabulary stories",
  ips: "geography history",
  ppkn: "citizenship values",
  pancasila: "character education values",
  seni: "art drawing music",
  pjok: "sports health",
};

function translateSubjectForOpenLibrary(subject?: string): string {
  if (!subject?.trim()) return "";
  const lower = subject.toLowerCase().trim();
  for (const [idKey, enVal] of Object.entries(SUBJECT_TRANSLATIONS)) {
    if (lower.includes(idKey)) return enVal;
  }
  return lower;
}

function getAgeTierProfile(age: number, grade: number, kkmTarget: KkmTarget, subject?: string) {
  const cleanSubject = subject?.trim() || "";
  const enSubject = translateSubjectForOpenLibrary(cleanSubject);
  const isLower = grade <= 2 || age <= 8;
  const isMiddle = (grade >= 3 && grade <= 4) || (age >= 9 && age <= 10);

  const minAge = Math.max(6, Math.min(12, age - 1));
  const maxAge = Math.max(minAge, Math.min(13, age + 1));
  const minGrade = Math.max(1, Math.min(6, grade));
  const maxGrade = Math.max(minGrade, Math.min(6, grade + (grade < 6 ? 1 : 0)));

  if (kkmTarget === "DI_BAWAH_KKM") {
    return {
      queryOpenLib: enSubject
        ? `${enSubject} children beginner`
        : isLower
        ? "children picture book easy reader"
        : isMiddle
        ? "children elementary learning reading"
        : "middle grade reading comprehension basics",
      gutendexTopic: isLower ? "children" : "juvenile",
      literacyFocus: cleanSubject
        ? `Penguatan Dasar ${cleanSubject}`
        : "Penguatan Pemahaman Dasar (Remedial)",
      subjectTopic: cleanSubject || "Literasi Dasar",
      durationMinutes: isLower ? 15 : 20,
      ageRange: `${minAge}–${maxAge} thn`,
      gradeRange: `Kelas ${minGrade}–${maxGrade} SD`,
      steps: (bookTitle: string) =>
        [
          `1. Dampingi anak membaca bagian pendek dari "${bookTitle}" secara perlahan dan santai.`,
          "2. Berhenti di setiap paragraf untuk memastikan anak memahami arti dan ide pokoknya.",
          "3. Ulangi konsep atau kosakata yang sulit menggunakan contoh benda nyata di rumah.",
          "4. Berikan pujian atas usaha anak dan tanyakan 2 pertanyaan ringan untuk membangun percaya diri.",
        ].join("\n"),
    };
  }

  if (kkmTarget === "DI_ATAS_KKM") {
    return {
      queryOpenLib: enSubject
        ? `${enSubject} children encyclopedia challenge`
        : isLower
        ? "children creative science discovery"
        : isMiddle
        ? "children encyclopedia science biography"
        : "young readers science invention biography",
      gutendexTopic: "science",
      literacyFocus: cleanSubject
        ? `Pengayaan Prestasi ${cleanSubject}`
        : "Pengayaan & Peningkatan Prestasi",
      subjectTopic: cleanSubject || "Pengayaan Wawasan",
      durationMinutes: isLower ? 20 : 30,
      ageRange: `${minAge}–${maxAge} thn`,
      gradeRange: `Kelas ${minGrade}–${maxGrade} SD`,
      steps: (bookTitle: string) =>
        [
          `1. Ajak anak mengeksplorasi satu topik menantang dari "${bookTitle}".`,
          "2. Minta anak merangkum 3 gagasan baru dan mengaitkannya dengan materi kelas.",
          "3. Diskusikan pertanyaan terbuka ('Mengapa terjadi demikian?') untuk mengasah daya kritis.",
          "4. Tantang anak membuat peta pikiran atau ulasan singkat guna meningkatkan prestasinya.",
        ].join("\n"),
    };
  }

  return {
    queryOpenLib: enSubject
      ? `${enSubject} children stories`
      : isLower
      ? "children fables picture stories"
      : isMiddle
      ? "children adventure folktales"
      : "juvenile literature adventure mystery",
    gutendexTopic: "children",
    literacyFocus: cleanSubject
      ? `Literasi ${cleanSubject}`
      : isLower
      ? "Membaca Nyaring & Kosakata"
      : isMiddle
      ? "Pemahaman Bacaan & Cerita"
      : "Literasi Kritis & Analisis",
    subjectTopic: cleanSubject || "Literasi Umum",
    durationMinutes: isLower ? 15 : isMiddle ? 20 : 25,
    ageRange: `${minAge}–${maxAge} thn`,
    gradeRange: `Kelas ${minGrade}–${maxGrade} SD`,
    steps: (bookTitle: string) =>
      [
        `1. Sediakan waktu 15–25 menit tanpa gawai bersama anak untuk membaca "${bookTitle}".`,
        "2. Baca bergantian dengan intonasi ekspresif agar anak menikmati alur bacaan.",
        "3. Tanyakan bagian paling menarik dan 2–3 kosakata baru yang ditemui hari ini.",
        "4. Catat perkembangan membaca anak pada Jurnal Pendampingan SIGAP.",
      ].join("\n"),
  };
}

async function fetchWithTimeout(url: string, ms = 8500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "SIGAP-Portal/2.0 (Educational App)" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function queryOpenLibrary(
  query: string,
  profile: ReturnType<typeof getAgeTierProfile>,
  kkmTarget: KkmTarget,
  limit: number
): Promise<LiteratureSuggestion[]> {
  try {
    // Gunakan Open Library Subjects CDN endpoint yang cepat & stabil, atau search ringkas jika ada mapel spesifik
    const words = query.split(/\s+/).filter(Boolean).slice(0, 2).join(" ");
    const subjectSlug =
      kkmTarget === "DI_ATAS_KKM"
        ? "science_juvenile_literature"
        : kkmTarget === "DI_BAWAH_KKM"
        ? "picture_books"
        : "juvenile_fiction";

    const searchUrl = `https://openlibrary.org/search.json?q=${encodeURIComponent(
      words
    )}&fields=key,title,author_name,cover_i,subject&limit=${limit + 2}`;

    const subjectUrl = `https://openlibrary.org/subjects/${subjectSlug}.json?limit=${limit + 2}`;

    let results: LiteratureSuggestion[] = [];

    // 1. Coba Subjects API (super cepat dari CDN Open Library)
    try {
      const sRes = await fetchWithTimeout(subjectUrl, 6000);
      if (sRes.ok) {
        const sJson = (await sRes.json()) as {
          works?: Array<{
            key?: string;
            title?: string;
            authors?: Array<{ name: string }>;
            cover_id?: number;
            subject?: string[];
          }>;
        };
        for (const w of sJson.works || []) {
          if (!w.title) continue;
          results.push({
            id: `ol-${(w.key || w.title).replace(/[^a-zA-Z0-9]/g, "")}`,
            title: w.title,
            authors: w.authors?.map((a) => a.name).slice(0, 2).join(", ") || "Penulis Literatur Anak",
            description: w.subject?.slice(0, 3).join(", ")
              ? `Tema: ${w.subject.slice(0, 3).join(", ")} — direkomendasikan untuk ${profile.literacyFocus.toLowerCase()}.`
              : `Bacaan pilihan dari Open Library sesuai rentang ${profile.ageRange}.`,
            coverUrl: w.cover_id ? `https://covers.openlibrary.org/b/id/${w.cover_id}-M.jpg` : null,
            previewUrl: w.key ? `https://openlibrary.org${w.key}` : null,
            source: "Open Library",
            ageRange: profile.ageRange,
            gradeRange: profile.gradeRange,
            kkmTarget,
            literacyFocus: profile.literacyFocus,
            subjectTopic: profile.subjectTopic,
            durationMinutes: profile.durationMinutes,
            guidanceSteps: profile.steps(w.title),
          });
          if (results.length >= limit) break;
        }
      }
    } catch {
      // Lanjut ke Search API jika subjects endpoint lambat
    }

    // 2. Jika ada subject spesifik atau hasil belum penuh, lengkapi dengan Search API
    if (results.length < limit) {
      const res = await fetchWithTimeout(searchUrl, 6000);
      if (res.ok) {
        const json = (await res.json()) as {
          docs?: Array<{
            key?: string;
            title?: string;
            author_name?: string[];
            cover_i?: number;
            subject?: string[];
          }>;
        };
        for (const doc of json.docs || []) {
          if (!doc.title) continue;
          results.push({
            id: `ol-s-${(doc.key || doc.title).replace(/[^a-zA-Z0-9]/g, "")}`,
            title: doc.title,
            authors: doc.author_name?.slice(0, 2).join(", ") || "Penulis Literatur Anak",
            description: doc.subject?.slice(0, 3).join(", ")
              ? `Referensi bacaan bertema ${doc.subject.slice(0, 3).join(", ")} untuk ${profile.literacyFocus.toLowerCase()}.`
              : `Bacaan literasi dari katalog Open Library sesuai rentang ${profile.ageRange}.`,
            coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
            previewUrl: doc.key ? `https://openlibrary.org${doc.key}` : null,
            source: "Open Library",
            ageRange: profile.ageRange,
            gradeRange: profile.gradeRange,
            kkmTarget,
            literacyFocus: profile.literacyFocus,
            subjectTopic: profile.subjectTopic,
            durationMinutes: profile.durationMinutes,
            guidanceSteps: profile.steps(doc.title),
          });
          if (results.length >= limit) break;
        }
      }
    }

    return results;
  } catch {
    return [];
  }
}

async function queryGutendex(
  topic: string,
  profile: ReturnType<typeof getAgeTierProfile>,
  kkmTarget: KkmTarget,
  limit: number
): Promise<LiteratureSuggestion[]> {
  try {
    const url = `https://gutendex.com/books/?topic=${encodeURIComponent(topic)}`;
    const res = await fetchWithTimeout(url, 6500);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      results?: Array<{
        id: number;
        title?: string;
        authors?: Array<{ name: string }>;
        subjects?: string[];
        formats?: Record<string, string>;
      }>;
    };
    const rows = json.results || [];
    const out: LiteratureSuggestion[] = [];
    for (const b of rows) {
      if (!b.title) continue;
      const coverUrl = b.formats?.["image/jpeg"] || null;
      const previewUrl =
        b.formats?.["text/html"] || `https://www.gutenberg.org/ebooks/${b.id}`;
      out.push({
        id: `pg-${b.id}`,
        title: b.title,
        authors: b.authors?.map((a) => a.name).slice(0, 2).join(", ") || "Klasik Anak",
        description: b.subjects?.slice(0, 2).join(" • ") || `Bacaan klasik terbuka untuk ${profile.ageRange}.`,
        coverUrl,
        previewUrl,
        source: "Project Gutenberg",
        ageRange: profile.ageRange,
        gradeRange: profile.gradeRange,
        kkmTarget,
        literacyFocus: profile.literacyFocus,
        subjectTopic: profile.subjectTopic,
        durationMinutes: profile.durationMinutes,
        guidanceSteps: profile.steps(b.title),
      });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

function getCuratedFallback(
  age: number,
  grade: number,
  kkmTarget: KkmTarget,
  profile: ReturnType<typeof getAgeTierProfile>
): LiteratureSuggestion[] {
  const isLower = grade <= 2 || age <= 8;
  const isMiddle = (grade >= 3 && grade <= 4) || (age >= 9 && age <= 10);

  const presets =
    kkmTarget === "DI_BAWAH_KKM"
      ? [
          {
            title: isLower
              ? `Membaca Bertahap: Mengenal Dasar ${profile.subjectTopic} Lewat Cerita Bergambar`
              : `Panduan Visual & Latihan Ringan ${profile.subjectTopic} Kelas ${grade}`,
            desc: `Materi penguatan bertahap untuk membantu siswa menuntaskan pemahaman dasar ${profile.subjectTopic} bersama orang tua.`,
          },
          {
            title: `Kartu Konsep & Tanya Jawab Santai ${profile.subjectTopic} di Rumah`,
            desc: `Pendekatan belajar 15 menit tanpa tekanan untuk mengulang bagian yang belum dikuasai siswa.`,
          },
          {
            title: `Cerita Kontekstual Sehari-hari untuk Penguatan ${profile.subjectTopic}`,
            desc: `Mengaitkan materi pelajaran dengan aktivitas nyata di rumah agar anak lebih mudah memahami inti materi.`,
          },
        ]
      : kkmTarget === "DI_ATAS_KKM"
      ? [
          {
            title: isLower
              ? `Eksplorasi Sains & Cerita Kreatif Anak (${profile.subjectTopic})`
              : `Ensiklopedia Mini & Tantangan Proyek ${profile.subjectTopic}`,
            desc: `Bacaan pengayaan untuk memperluas wawasan siswa yang telah melampaui KKM kelas.`,
          },
          {
            title: `Kisah Penemu & Tokoh Inspiratif Bidang ${profile.subjectTopic}`,
            desc: `Memotivasi anak untuk berpikir kritis, kreatif, dan terinspirasi meningkatkan prestasi belajarnya.`,
          },
          {
            title: `Tantangan Resensi & Peta Pikiran Bacaan Nonfiksi Kelas ${grade}`,
            desc: `Melatih kemampuan merangkum, mengevaluasi informasi, dan mempresentasikan gagasan secara terstruktur.`,
          },
        ]
      : [
          {
            title: isLower
              ? "Fabel Nusantara & Membaca Nyaring 15 Menit"
              : isMiddle
              ? "Cerita Rakyat Nusantara & Eksplorasi Kosakata"
              : "Wawasan Pengetahuan Populer & Resensi Buku Anak",
            desc: `Aktivitas membaca rutin harian yang dirancang khusus untuk usia ${age} tahun (Kelas ${grade} SD).`,
          },
          {
            title: "Pojok Baca Keluarga Tanpa Gawai",
            desc: "Pembiasaan membaca bersama keluarga selama 15–20 menit setiap sore atau malam hari.",
          },
        ];

  return presets.map((p, idx) => ({
    id: `curated-${kkmTarget}-${grade}-${idx}`,
    title: p.title,
    authors: "Kurasi Literasi Pendidikan Dasar",
    description: p.desc,
    coverUrl: null,
    previewUrl: null,
    source: "Kurasi SIGAP",
    ageRange: profile.ageRange,
    gradeRange: profile.gradeRange,
    kkmTarget,
    literacyFocus: profile.literacyFocus,
    subjectTopic: profile.subjectTopic,
    durationMinutes: profile.durationMinutes,
    guidanceSteps: profile.steps(p.title),
  }));
}

/**
 * Mengambil sugesti literatur & buku anak otomatis dari API publik gratis tanpa API Key:
 * Open Library API + Project Gutenberg (Gutendex) + Kurasi SIGAP sebagai cadangan handal.
 */
export async function fetchLiteratureSuggestions(params: {
  age: number;
  grade: number;
  kkmTarget: KkmTarget;
  subject?: string;
  limit?: number;
}): Promise<LiteratureSuggestion[]> {
  const { age, grade, kkmTarget, subject, limit = 6 } = params;
  const cacheKey = `${age}-${grade}-${kkmTarget}-${(subject || "").toLowerCase()}-${limit}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.items;
  }

  const profile = getAgeTierProfile(age, grade, kkmTarget, subject);

  const [openLibItems, gutenbergItems] = await Promise.all([
    queryOpenLibrary(profile.queryOpenLib, profile, kkmTarget, limit),
    queryGutendex(profile.gutendexTopic, profile, kkmTarget, Math.min(3, limit)),
  ]);

  const seen = new Set<string>();
  const combined: LiteratureSuggestion[] = [];
  for (const item of [...openLibItems, ...gutenbergItems]) {
    const norm = item.title.toLowerCase().trim();
    if (seen.has(norm)) continue;
    seen.add(norm);
    combined.push(item);
    if (combined.length >= limit) break;
  }

  const finalItems =
    combined.length > 0 ? combined : getCuratedFallback(age, grade, kkmTarget, profile);

  cache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    items: finalItems,
  });

  return finalItems;
}
