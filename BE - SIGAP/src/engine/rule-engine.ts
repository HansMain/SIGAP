import type { KkmTarget, RuleLogic, RuleVerificationStatus } from "@prisma/client";

export interface RuleInput {
  id: number;
  code: string;
  title: string;
  description: string;
  guidanceSteps: string;
  literacyFocus: string;
  subjectTopic: string | null;
  sourceBookTitle: string | null;
  sourceBookAuthor: string | null;
  sourceBookUrl: string | null;
  sourceBookCover: string | null;
  durationMinutes: number;
  minAge: number;
  maxAge: number;
  minGrade: number;
  maxGrade: number;
  kkmTarget: KkmTarget;
  matchLogic: RuleLogic;
  priority: number;
  verificationStatus: RuleVerificationStatus;
  verificationNote: string | null;
  isActive: boolean;
}

export interface StudentPerformanceContext {
  hasAssessments: boolean;
  averageScore: number | null;
  belowKkmSubjects: { subjectName: string; latestScore: number; kkm: number }[];
  aboveKkmSubjects: { subjectName: string; latestScore: number; kkm: number }[];
  dominantKkmStatus: KkmTarget;
}

export interface EvaluatedRecommendation {
  rule: RuleInput;
  recommendationType: "PENGUATAN_KKM" | "PENGAYAAN_PRESTASI" | "LITERASI_HARIAN";
  reasonLabel: string;
  specificityScore: number;
}

/**
 * Menghitung usia siswa dalam tahun penuh berdasarkan tanggal lahir.
 */
export function calculateAge(birthDate: Date | string, referenceDate: Date = new Date()): number {
  const dob = typeof birthDate === "string" ? new Date(birthDate) : birthDate;
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < dob.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

/**
 * Meringkas capaian nilai tugas/ujian siswa terhadap KKM mata pelajaran masing-masing kelas.
 */
export function analyzeStudentKkmContext(
  assessments: Array<{
    score: number;
    kkm: number;
    assessmentDate: Date | string;
    subject: { name: string };
  }>
): StudentPerformanceContext {
  if (assessments.length === 0) {
    return {
      hasAssessments: false,
      averageScore: null,
      belowKkmSubjects: [],
      aboveKkmSubjects: [],
      dominantKkmStatus: "SEMUA",
    };
  }

  // Ambil nilai terbaru per mata pelajaran
  const latestBySubject = new Map<string, { score: number; kkm: number; date: number }>();
  let totalScore = 0;

  for (const a of assessments) {
    totalScore += a.score;
    const t = new Date(a.assessmentDate).getTime();
    const prev = latestBySubject.get(a.subject.name);
    if (!prev || t >= prev.date) {
      latestBySubject.set(a.subject.name, { score: a.score, kkm: a.kkm, date: t });
    }
  }

  const belowKkmSubjects: { subjectName: string; latestScore: number; kkm: number }[] = [];
  const aboveKkmSubjects: { subjectName: string; latestScore: number; kkm: number }[] = [];

  for (const [subjectName, stat] of latestBySubject.entries()) {
    if (stat.score < stat.kkm) {
      belowKkmSubjects.push({ subjectName, latestScore: stat.score, kkm: stat.kkm });
    } else {
      aboveKkmSubjects.push({ subjectName, latestScore: stat.score, kkm: stat.kkm });
    }
  }

  const averageScore = Math.round(totalScore / assessments.length);
  const dominantKkmStatus: KkmTarget =
    belowKkmSubjects.length > 0 ? "DI_BAWAH_KKM" : "DI_ATAS_KKM";

  return {
    hasAssessments: true,
    averageScore,
    belowKkmSubjects,
    aboveKkmSubjects,
    dominantKkmStatus,
  };
}

/**
 * Mesin Inferensi Rule-Based System (berjalan bersih di belakang layar)
 * Menggabungkan parameter Usia + Tingkat Kelas + Capaian Nilai vs KKM.
 */
export function evaluateLiteracyRecommendations(
  rules: RuleInput[],
  studentAge: number,
  studentGradeLevel: number,
  perf?: StudentPerformanceContext
): EvaluatedRecommendation[] {
  const matched: EvaluatedRecommendation[] = [];

  const hasBelow = (perf?.belowKkmSubjects.length ?? 0) > 0;
  const hasAbove = (perf?.aboveKkmSubjects.length ?? 0) > 0;

  for (const rule of rules) {
    if (!rule.isActive) continue;
    if (rule.verificationStatus !== "TERVERIFIKASI") continue;

    // 1. Evaluasi kriteria usia & tingkat kelas
    const ageMatch = studentAge >= rule.minAge && studentAge <= rule.maxAge;
    const gradeMatch = studentGradeLevel >= rule.minGrade && studentGradeLevel <= rule.maxGrade;
    const profileMatch = rule.matchLogic === "AND" ? ageMatch && gradeMatch : ageMatch || gradeMatch;
    if (!profileMatch) continue;

    // 2. Evaluasi kriteria KKM (IF score < KKM -> Penguatan; IF score >= KKM -> Pengayaan Prestasi)
    if (perf?.hasAssessments) {
      if (rule.kkmTarget === "DI_BAWAH_KKM" && !hasBelow) continue;
      if (rule.kkmTarget === "DI_ATAS_KKM" && !hasAbove) continue;
    } else {
      // Jika belum ada nilai, tampilkan materi umum & pengayaan dasar
      if (rule.kkmTarget === "DI_BAWAH_KKM") continue;
    }

    const ageSpan = Math.max(0, rule.maxAge - rule.minAge);
    const gradeSpan = Math.max(0, rule.maxGrade - rule.minGrade);
    let specificityScore = ageSpan + gradeSpan * 2;

    let recommendationType: EvaluatedRecommendation["recommendationType"] = "LITERASI_HARIAN";
    let reasonLabel = `Sesuai tahap perkembangan usia ${studentAge} tahun (Kelas ${studentGradeLevel} SD).`;

    if (rule.kkmTarget === "DI_BAWAH_KKM" && hasBelow) {
      recommendationType = "PENGUATAN_KKM";
      specificityScore -= 10; // Prioritaskan penguatan jika ada nilai di bawah KKM
      const subjectMatch = perf!.belowKkmSubjects.find(
        (s) =>
          rule.subjectTopic &&
          s.subjectName.toLowerCase().includes(rule.subjectTopic.toLowerCase())
      );
      if (subjectMatch) {
        specificityScore -= 5;
        reasonLabel = `Disarankan untuk penguatan ${subjectMatch.subjectName} (nilai ${subjectMatch.latestScore}, KKM ${subjectMatch.kkm}).`;
      } else {
        const names = perf!.belowKkmSubjects.map((s) => s.subjectName).slice(0, 2).join(", ");
        reasonLabel = `Fokus penguatan pemahaman dasar untuk membantu menuntaskan KKM (${names}).`;
      }
    } else if (rule.kkmTarget === "DI_ATAS_KKM" && hasAbove) {
      recommendationType = "PENGAYAAN_PRESTASI";
      specificityScore -= 4;
      const subjectMatch = perf!.aboveKkmSubjects.find(
        (s) =>
          rule.subjectTopic &&
          s.subjectName.toLowerCase().includes(rule.subjectTopic.toLowerCase())
      );
      if (subjectMatch) {
        specificityScore -= 3;
        reasonLabel = `Tantangan pengayaan ${subjectMatch.subjectName} untuk meningkatkan prestasi (nilai ${subjectMatch.latestScore} ≥ KKM ${subjectMatch.kkm}).`;
      } else {
        reasonLabel = `Materi pengayaan prestasi untuk mengembangkan potensi anak yang telah melampaui KKM.`;
      }
    }

    matched.push({
      rule,
      recommendationType,
      reasonLabel,
      specificityScore,
    });
  }

  return matched.sort((a, b) => {
    if (a.specificityScore !== b.specificityScore) return a.specificityScore - b.specificityScore;
    if (a.rule.priority !== b.rule.priority) return a.rule.priority - b.rule.priority;
    return a.rule.code.localeCompare(b.rule.code);
  });
}
