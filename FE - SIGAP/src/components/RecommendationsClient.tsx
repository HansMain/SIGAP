"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Sparkles,
  Clock,
  CheckCircle2,
  BookOpenCheck,
  User,
  ListChecks,
  X,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Award,
  AlertTriangle,
} from "lucide-react";
import type { KkmTarget, LiteratureBookSuggestion } from "@/lib/types";
import { formatDateInput, KKM_TARGET_LABELS } from "@/lib/format";
import { AnimatedModal, InteractiveCarousel, PageSkeleton } from "@/components/MotionPrimitives";

interface ChildSummary {
  id: number;
  nisn: string;
  name: string;
  age: number;
  birthDate: string;
  classroom: {
    id: number;
    name: string;
    gradeLevel: number;
    homeroomTeacher: { id: number; name: string } | null;
  };
}

interface PerformanceSummary {
  hasAssessments: boolean;
  averageScore: number | null;
  belowKkmSubjects: { subjectName: string; latestScore: number; kkm: number }[];
  aboveKkmSubjects: { subjectName: string; latestScore: number; kkm: number }[];
  dominantKkmStatus: KkmTarget;
}

interface RecommendationItem {
  rule: {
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
    durationMinutes: number;
    minAge: number;
    maxAge: number;
    minGrade: number;
    maxGrade: number;
    kkmTarget: KkmTarget;
    priority: number;
  };
  recommendationType: "PENGUATAN_KKM" | "PENGAYAAN_PRESTASI" | "LITERASI_HARIAN";
  reasonLabel: string;
  completedRecently: boolean;
}

export default function RecommendationsClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialStudentId = searchParams.get("studentId");

  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [selectedChild, setSelectedChild] = useState<ChildSummary | null>(null);
  const [performance, setPerformance] = useState<PerformanceSummary | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [apiBooks, setApiBooks] = useState<LiteratureBookSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Catat Jurnal
  const [journalTarget, setJournalTarget] = useState<{
    ruleId: number | null;
    title: string;
    durationMinutes: number;
  } | null>(null);
  const [activityDate, setActivityDate] = useState(() => formatDateInput(new Date()));
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [completionStatus, setCompletionStatus] = useState<"SELESAI" | "PROGRES">("SELESAI");
  const [childResponse, setChildResponse] = useState<
    "SANGAT_ANTUSIAS" | "ANTUSIAS" | "CUKUP" | "PERLU_BIMBINGAN"
  >("ANTUSIAS");
  const [parentNotes, setParentNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadRecommendations = useCallback(async (studentId?: string | number | null) => {
    setLoading(true);
    setError(null);
    try {
      const qs = studentId ? `?studentId=${studentId}` : "";
      const res = await fetch(`/api/recommendations${qs}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memuat rekomendasi literasi.");
        return;
      }
      setChildren(data.children || []);
      setSelectedChild(data.selectedChild || null);
      setPerformance(data.performance || null);
      setRecommendations(data.recommendations || []);
      setApiBooks(data.apiBooks || []);
    } catch {
      setError("Terjadi gangguan koneksi saat memuat rekomendasi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecommendations(initialStudentId);
  }, [initialStudentId, loadRecommendations]);

  function openJournalModal(target: { ruleId: number | null; title: string; durationMinutes: number }) {
    setJournalTarget(target);
    setActivityDate(formatDateInput(new Date()));
    setDurationMinutes(target.durationMinutes);
    setCompletionStatus("SELESAI");
    setChildResponse("ANTUSIAS");
    setParentNotes("");
    setSubmitError(null);
  }

  async function handleSaveJournal(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedChild || !journalTarget) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedChild.id,
          ruleId: journalTarget.ruleId,
          activityTitle: journalTarget.title,
          activityDate,
          durationMinutes,
          completionStatus,
          childResponse,
          parentNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Gagal menyimpan jurnal.");
        return;
      }
      setJournalTarget(null);
      setToast("Jurnal pendampingan berhasil dicatat dan dikirim ke Wali Kelas.");
      setTimeout(() => setToast(null), 5000);
      loadRecommendations(selectedChild.id);
    } catch {
      setSubmitError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-rule">
        <h2 className="font-display text-2xl font-bold text-ink">
          Rekomendasi Bacaan & Literasi Anak
        </h2>
        <p className="text-sm text-muted mt-1 max-w-[65ch]">
          Saran bacaan dan aktivitas pendampingan yang disesuaikan otomatis dengan usia, tingkat
          kelas, serta capaian nilai anak terhadap KKM.
        </p>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-control bg-success-soft border border-success-border px-4 py-3 text-sm text-success flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => router.push("/journals")}
            className="text-xs font-bold underline shrink-0 whitespace-nowrap cursor-pointer"
          >
            Buka Jurnal
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-control bg-error-soft border border-error-border px-4 py-3 text-sm text-error flex items-center gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      {/* Selector Profil Anak */}
      {children.length > 0 && (
        <section aria-label="Pilih profil anak" className="space-y-3">
          <p className="text-sm font-semibold text-ink-2">Profil anak</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {children.map((child) => {
              const isSelected = selectedChild?.id === child.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => loadRecommendations(child.id)}
                  className={`text-left p-4 rounded-card border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-dark text-dark-ink border-dark"
                      : "bg-paper-2 text-ink border-rule hover:border-rule-2"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold">
                      <User
                        className={`h-4 w-4 ${isSelected ? "text-accent-soft" : "text-accent"}`}
                        aria-hidden="true"
                      />
                      {child.name}
                    </span>
                    {isSelected && (
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent text-accent-ink">
                        Aktif
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <span className={isSelected ? "text-dark-muted" : "text-muted"}>
                      Usia {child.age} tahun
                    </span>
                    <span className={isSelected ? "text-dark-muted" : "text-muted"}>
                      {child.classroom.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Ringkasan Fokus Pendampingan Berdasarkan KKM */}
      {!loading && selectedChild && performance && (
        <section
          className={`rounded-card border px-5 py-4 space-y-1.5 ${
            performance.dominantKkmStatus === "DI_BAWAH_KKM"
              ? "border-error-border bg-error-soft/60"
              : performance.dominantKkmStatus === "DI_ATAS_KKM"
              ? "border-success-border bg-success-soft/60"
              : "border-accent-border bg-accent-soft/60"
          }`}
        >
          <div className="text-sm font-bold flex items-center gap-2">
            {performance.dominantKkmStatus === "DI_BAWAH_KKM" ? (
              <span className="text-error inline-flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Fokus saat ini: Penguatan Pemahaman Dasar (Di Bawah KKM)
              </span>
            ) : performance.dominantKkmStatus === "DI_ATAS_KKM" ? (
              <span className="text-success inline-flex items-center gap-1.5">
                <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                Fokus saat ini: Pengayaan & Peningkatan Prestasi (Di Atas KKM)
              </span>
            ) : (
              <span className="text-accent inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                Fokus saat ini: Pembiasaan Literasi Harian Usia {selectedChild.age} Tahun
              </span>
            )}
          </div>
          <p className="text-sm text-ink-2 leading-relaxed max-w-[70ch]">
            {performance.dominantKkmStatus === "DI_BAWAH_KKM"
              ? `Terdapat mata pelajaran yang perlu pendampingan ekstra (${performance.belowKkmSubjects
                  .map((s) => `${s.subjectName}: ${s.latestScore}/${s.kkm}`)
                  .join(", ")}). Bacaan di bawah diprioritaskan untuk memperkuat konsep dasar.`
              : performance.dominantKkmStatus === "DI_ATAS_KKM"
              ? `Rata-rata nilai ${selectedChild.name} sangat baik (${performance.averageScore}). Bacaan di bawah dirancang untuk memperluas wawasan dan menantang daya kritis.`
              : `Belum ada nilai tugas atau ujian tercatat. Sistem menyajikan bacaan pilihan yang sesuai untuk usia ${selectedChild.age} tahun (${selectedChild.classroom.name}).`}
          </p>
        </section>
      )}

      {loading ? (
        <PageSkeleton variant="cards" label="Menyiapkan rekomendasi literasi" />
      ) : (
        <>
          {/* Horizontal Book Rail */}
          <section className="pt-4 border-t border-rule">
            <InteractiveCarousel
              title="Sugesti Buku & Literatur Pilihan Otomatis"
              subtitle="Diperbarui otomatis dari perpustakaan digital sesuai usia, tingkat kelas, dan capaian belajar anak."
              items={apiBooks}
              emptyMessage="Belum ada sugesti buku untuk profil ini."
              renderItem={(book) => (
                <article className="h-full rounded-card border border-rule bg-paper-2 hover:border-rule-2 transition-colors p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex gap-3.5">
                      {book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          width={64}
                          height={96}
                          className="w-16 h-24 object-cover rounded-control border border-rule shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-24 rounded-control bg-dark text-dark-ink flex items-center justify-center shrink-0">
                          <BookOpen className="h-6 w-6 text-accent-soft" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span
                          className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-pill border ${
                            KKM_TARGET_LABELS[book.kkmTarget].badgeClass
                          }`}
                        >
                          {KKM_TARGET_LABELS[book.kkmTarget].shortLabel}
                        </span>
                        <h4 className="font-display text-sm font-bold text-ink line-clamp-2 mt-1.5 leading-snug">
                          {book.title}
                        </h4>
                        <p className="text-xs text-muted truncate mt-0.5">{book.authors}</p>
                        <p className="text-xs text-accent font-semibold mt-1">
                          {book.ageRange} ({book.durationMinutes} mnt)
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-ink-2 line-clamp-3 leading-relaxed">
                      {book.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-rule flex items-center justify-between gap-2">
                    {book.previewUrl ? (
                      <a
                        href={book.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-accent transition-colors whitespace-nowrap"
                      >
                        Pratinjau
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted truncate">{book.source}</span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        openJournalModal({
                          ruleId: null,
                          title: `Membaca: ${book.title}`,
                          durationMinutes: book.durationMinutes,
                        })
                      }
                      className="sigap-btn-primary min-h-[34px] px-3 text-xs"
                    >
                      <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Catat Jurnal
                    </button>
                  </div>
                </article>
              )}
            />
          </section>

          {/* Katalog Panduan Terverifikasi Sekolah */}
          <section className="space-y-4 pt-6 border-t border-rule">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Panduan Aktivitas Literasi Terverifikasi Sekolah ({recommendations.length})
              </h3>
              <p className="text-sm text-muted">
                Langkah pendampingan praktis di rumah yang telah disetujui oleh guru dan pihak sekolah.
              </p>
            </div>

            {recommendations.length === 0 ? (
              <div className="rounded-card bg-paper-2 border border-rule p-8 text-center space-y-1">
                <p className="text-sm font-semibold text-ink">
                  Katalog panduan khusus sekolah belum ditambahkan untuk jenjang ini.
                </p>
                <p className="text-xs text-muted">
                  Anda tetap dapat menggunakan daftar buku rekomendasi otomatis di atas dan mencatatnya di Jurnal Pendampingan.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {recommendations.map((rec) => {
                  const steps = rec.rule.guidanceSteps
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const kkmBadge = KKM_TARGET_LABELS[rec.rule.kkmTarget];

                  return (
                    <article
                      key={rec.rule.id}
                      className="rounded-card bg-paper-2 border border-rule p-5 sm:p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${kkmBadge.badgeClass}`}>
                            {kkmBadge.shortLabel}
                          </span>
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent border border-accent-border">
                            {rec.rule.literacyFocus}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-muted">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {rec.rule.durationMinutes} menit
                          </span>
                          {rec.completedRecently && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success bg-success-soft border border-success-border px-2.5 py-0.5 rounded-pill ml-auto">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Sudah dicatat
                            </span>
                          )}
                        </div>

                        <div>
                          <h4 className="font-display text-lg font-bold text-ink leading-snug">
                            {rec.rule.title}
                          </h4>
                          <p className="text-sm text-ink-2 mt-1.5 leading-relaxed">
                            {rec.rule.description}
                          </p>
                          <p className="text-xs text-accent font-semibold mt-2">
                            {rec.reasonLabel}
                          </p>
                        </div>

                        <div className="rounded-control bg-paper px-4 py-3.5 space-y-2">
                          <p className="text-xs font-bold text-ink flex items-center gap-1.5">
                            <ListChecks className="h-4 w-4 text-accent" aria-hidden="true" />
                            Langkah pendampingan di rumah
                          </p>
                          <ol className="space-y-1.5 text-sm text-ink-2 leading-relaxed list-decimal pl-4">
                            {steps.map((step, sIdx) => (
                              <li key={sIdx}>{step.replace(/^\d+\.\s*/, "")}</li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-muted">
                          Usia {rec.rule.minAge} s.d. {rec.rule.maxAge} thn, Kelas {rec.rule.minGrade} s.d. {rec.rule.maxGrade} SD
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            openJournalModal({
                              ruleId: rec.rule.id,
                              title: rec.rule.title,
                              durationMinutes: rec.rule.durationMinutes,
                            })
                          }
                          className="sigap-btn-primary whitespace-nowrap"
                        >
                          <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                          Catat Jurnal
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Modal Catat Jurnal */}
      <AnimatedModal open={Boolean(journalTarget && selectedChild)} onClose={() => setJournalTarget(null)}>
        {journalTarget && selectedChild && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  Catat Jurnal Pendampingan
                </h3>
                <p className="text-xs text-muted">
                  Untuk {selectedChild.name} ({selectedChild.classroom.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJournalTarget(null)}
                aria-label="Tutup dialog"
                className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveJournal} className="p-6 space-y-4">
              {submitError && (
                <div role="alert" className="rounded-control bg-error-soft border border-error-border px-3.5 py-2.5 text-sm text-error">
                  {submitError}
                </div>
              )}

              <div className="rounded-control bg-paper px-4 py-3">
                <span className="text-xs font-semibold text-accent">Kegiatan literasi</span>
                <p className="text-sm font-bold text-ink mt-0.5">{journalTarget.title}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="rec-date" className="block text-sm font-semibold text-ink mb-1">Tanggal</label>
                  <input
                    id="rec-date"
                    type="date"
                    required
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    className="sigap-input"
                  />
                </div>
                <div>
                  <label htmlFor="rec-duration" className="block text-sm font-semibold text-ink mb-1">Durasi (Menit)</label>
                  <input
                    id="rec-duration"
                    type="number"
                    min={5}
                    max={180}
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="sigap-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="rec-status" className="block text-sm font-semibold text-ink mb-1">Status</label>
                  <select
                    id="rec-status"
                    value={completionStatus}
                    onChange={(e) => setCompletionStatus(e.target.value as "SELESAI" | "PROGRES")}
                    className="sigap-input"
                  >
                    <option value="SELESAI">Selesai Dilaksanakan</option>
                    <option value="PROGRES">Masih Dalam Progres</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rec-resp" className="block text-sm font-semibold text-ink mb-1">Respons Anak</label>
                  <select
                    id="rec-resp"
                    value={childResponse}
                    onChange={(e) =>
                      setChildResponse(
                        e.target.value as "SANGAT_ANTUSIAS" | "ANTUSIAS" | "CUKUP" | "PERLU_BIMBINGAN"
                      )
                    }
                    className="sigap-input"
                  >
                    <option value="SANGAT_ANTUSIAS">Sangat Antusias</option>
                    <option value="ANTUSIAS">Antusias</option>
                    <option value="CUKUP">Cukup Baik</option>
                    <option value="PERLU_BIMBINGAN">Perlu Bimbingan Lebih</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rec-notes" className="block text-sm font-semibold text-ink mb-1">
                  Catatan Progres Pendampingan
                </label>
                <textarea
                  id="rec-notes"
                  rows={4}
                  required
                  minLength={5}
                  value={parentNotes}
                  onChange={(e) => setParentNotes(e.target.value)}
                  placeholder="Ceritakan secara singkat perkembangan membaca dan pemahaman anak…"
                  className="sigap-input py-2.5"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setJournalTarget(null)}
                  className="sigap-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="sigap-btn-primary">
                  {submitting ? "Menyimpan…" : "Simpan Jurnal"}
                </button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
