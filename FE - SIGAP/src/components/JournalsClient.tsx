"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpenCheck,
  Plus,
  Award,
  CheckCircle2,
  Clock,
  MessageSquareHeart,
  Trash2,
  X,
  Filter,
  AlertCircle,
} from "lucide-react";
import type { Role } from "@/lib/types";
import {
  CHILD_RESPONSE_LABELS,
  COMPLETION_STATUS_LABELS,
  formatDateID,
  formatDateInput,
  JOURNAL_STATUS_LABELS,
} from "@/lib/format";
import { AnimatedModal, PageSkeleton } from "@/components/MotionPrimitives";

interface StudentOption {
  id: number;
  name: string;
  age: number;
  classroom: { id: number; name: string; gradeLevel: number };
}

interface JournalRecord {
  id: number;
  studentId: number;
  activityTitle: string;
  activityDate: string;
  durationMinutes: number;
  completionStatus: "SELESAI" | "PROGRES";
  parentNotes: string;
  childResponse: "SANGAT_ANTUSIAS" | "ANTUSIAS" | "CUKUP" | "PERLU_BIMBINGAN";
  verificationStatus: "MENUNGGU" | "TERVERIFIKASI" | "PERLU_CATATAN";
  teacherFeedback: string | null;
  appreciationBadge: string | null;
  verifiedAt: string | null;
  student: {
    id: number;
    nisn: string;
    name: string;
    age: number;
    classroom: { id: number; name: string; gradeLevel: number };
  };
  parent: { id: number; name: string };
  rule: { id: number; code: string; title: string; literacyFocus: string } | null;
  verifiedBy: { id: number; name: string } | null;
}

const APPRECIATION_BADGES = [
  "Hebat",
  "Konsisten",
  "Kreatif",
  "Kritis & Cermat",
  "Terus Semangat",
];

export default function JournalsClient({ role }: { role: Role }) {
  const searchParams = useSearchParams();
  const initialStudent = searchParams.get("studentId") || "";

  const [journals, setJournals] = useState<JournalRecord[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [studentFilter, setStudentFilter] = useState(initialStudent);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modal Tambah Jurnal (Orang Tua)
  const [createOpen, setCreateOpen] = useState(false);
  const [formStudentId, setFormStudentId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDate, setFormDate] = useState(() => formatDateInput(new Date()));
  const [formDuration, setFormDuration] = useState(20);
  const [formCompletion, setFormCompletion] = useState<"SELESAI" | "PROGRES">("SELESAI");
  const [formResponse, setFormResponse] = useState<
    "SANGAT_ANTUSIAS" | "ANTUSIAS" | "CUKUP" | "PERLU_BIMBINGAN"
  >("ANTUSIAS");
  const [formNotes, setFormNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Modal Verifikasi & Umpan Balik (Guru)
  const [reviewItem, setReviewItem] = useState<JournalRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState<"TERVERIFIKASI" | "PERLU_CATATAN">("TERVERIFIKASI");
  const [reviewBadge, setReviewBadge] = useState("Hebat");
  const [reviewFeedback, setReviewFeedback] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (studentFilter) params.set("studentId", studentFilter);
      if (statusFilter) params.set("status", statusFilter);

      const [jRes, sRes] = await Promise.all([
        fetch(`/api/journals?${params.toString()}`),
        fetch("/api/master/students"),
      ]);
      const jData = await jRes.json();
      const sData = await sRes.json();

      if (!jRes.ok) {
        setError(jData.error || "Gagal memuat jurnal.");
        return;
      }
      setJournals(jData.journals || []);
      const stuList: StudentOption[] = sData.students || [];
      setStudents(stuList);
      if (stuList.length > 0 && !formStudentId) {
        setFormStudentId(String(stuList[0].id));
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [studentFilter, statusFilter, formStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreateJournal(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(formStudentId),
          activityTitle: formTitle,
          activityDate: formDate,
          durationMinutes: formDuration,
          completionStatus: formCompletion,
          childResponse: formResponse,
          parentNotes: formNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan jurnal.");
        return;
      }
      setCreateOpen(false);
      setFormTitle("");
      setFormNotes("");
      showToast("Jurnal pendampingan berhasil disimpan.");
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  function openReviewModal(j: JournalRecord) {
    setReviewItem(j);
    setReviewStatus(j.verificationStatus === "PERLU_CATATAN" ? "PERLU_CATATAN" : "TERVERIFIKASI");
    setReviewBadge(j.appreciationBadge || "Hebat");
    setReviewFeedback(
      j.teacherFeedback ||
        "Terima kasih atas pendampingan literasi yang sangat baik di rumah. Terus pertahankan."
    );
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewItem) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/journals/${reviewItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationStatus: reviewStatus,
          appreciationBadge: reviewStatus === "TERVERIFIKASI" ? reviewBadge : null,
          teacherFeedback: reviewFeedback,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan verifikasi guru.");
        return;
      }
      setReviewItem(null);
      showToast("Verifikasi dan umpan balik berhasil dikirim ke orang tua.");
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus catatan jurnal ini?")) return;
    const res = await fetch(`/api/journals/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Jurnal dihapus.");
      loadData();
    } else {
      const d = await res.json();
      setError(d.error || "Gagal menghapus jurnal.");
    }
  }

  const isParent = role === "ORANG_TUA";
  const isTeacher = role === "GURU";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-rule">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-ink">
            {isTeacher ? "Verifikasi & Umpan Balik Jurnal Literasi" : "Jurnal Pendampingan Literasi"}
          </h2>
          <p className="text-sm text-muted mt-1 max-w-[65ch]">
            {isTeacher
              ? "Pantau log pendampingan literasi siswa kelas ampuan serta berikan apresiasi dan catatan umpan balik."
              : "Catat progres penyelesaian aktivitas literasi bersama anak di rumah dan pantau apresiasi dari wali kelas."}
          </p>
        </div>

        {isParent && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="sigap-btn-primary shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Catat Jurnal Baru
          </button>
        )}
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-control bg-success-soft border border-success-border px-4 py-3 text-sm text-success flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {toast}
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

      {/* Inline Filter Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center pb-4 border-b border-rule">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink-2 shrink-0">
          <Filter className="h-4 w-4 text-muted" aria-hidden="true" />
          Filter
        </div>
        <select
          aria-label="Filter berdasarkan siswa"
          value={studentFilter}
          onChange={(e) => setStudentFilter(e.target.value)}
          className="sigap-input sm:w-64"
        >
          <option value="">Semua Siswa ({students.length})</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.classroom.name})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter berdasarkan status verifikasi"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="sigap-input sm:w-56"
        >
          <option value="">Semua Status Verifikasi</option>
          <option value="MENUNGGU">Menunggu Verifikasi</option>
          <option value="TERVERIFIKASI">Terverifikasi Guru</option>
          <option value="PERLU_CATATAN">Ada Catatan Guru</option>
        </select>
      </div>

      {/* Journal Feed */}
      {loading ? (
        <PageSkeleton variant="cards" label="Memuat riwayat jurnal pendampingan" />
      ) : journals.length === 0 ? (
        <div className="rounded-card bg-paper-2 border border-rule py-12 px-6 text-center space-y-3">
          <BookOpenCheck className="h-8 w-8 text-muted mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">Belum ada catatan jurnal ditemukan.</p>
          <p className="text-xs text-muted max-w-md mx-auto">
            {studentFilter || statusFilter
              ? "Tidak ada jurnal yang sesuai dengan filter saat ini."
              : isParent
              ? "Mulai catat kegiatan membaca bersama anak di rumah agar wali kelas dapat memantau dan memberi apresiasi."
              : "Jurnal yang dicatat orang tua siswa kelas Anda akan muncul di sini."}
          </p>
          <div className="pt-1 flex justify-center gap-2">
            {(studentFilter || statusFilter) && (
              <button
                type="button"
                onClick={() => {
                  setStudentFilter("");
                  setStatusFilter("");
                }}
                className="sigap-btn-secondary"
              >
                Reset Filter
              </button>
            )}
            {isParent && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="sigap-btn-primary"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Catat Jurnal Baru
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {journals.map((j) => {
            const st = JOURNAL_STATUS_LABELS[j.verificationStatus];
            return (
              <article
                key={j.id}
                className="rounded-card bg-paper-2 border border-rule p-5 sm:p-6 space-y-4"
              >
                {/* Top Metadata Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-pill bg-dark text-dark-ink">
                    {j.student.name}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-paper-3 text-ink-2">
                    {j.student.classroom.name}, Usia {j.student.age} tahun
                  </span>
                  {j.rule && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent border border-accent-border">
                      {j.rule.code}: {j.rule.literacyFocus}
                    </span>
                  )}
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ml-auto ${st.badgeClass}`}
                  >
                    {st.label}
                  </span>
                </div>

                {/* Activity Detail */}
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{j.activityTitle}</h3>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted mt-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateID(j.activityDate)} ({j.durationMinutes} menit)
                    </span>
                    <span>
                      Status: <strong className="text-ink-2">{COMPLETION_STATUS_LABELS[j.completionStatus]}</strong>
                    </span>
                    <span>
                      Respons anak: <strong className="text-ink-2">{CHILD_RESPONSE_LABELS[j.childResponse]}</strong>
                    </span>
                    <span>
                      Pendamping: <strong className="text-ink-2">{j.parent.name}</strong>
                    </span>
                  </div>
                </div>

                {/* Catatan Orang Tua (Tinted well, zero one-sided stripe) */}
                <div className="rounded-control bg-paper px-4 py-3 space-y-1">
                  <p className="text-xs font-semibold text-muted">Catatan progres orang tua</p>
                  <p className="text-sm text-ink-2 leading-relaxed whitespace-pre-line max-w-[70ch]">
                    {j.parentNotes}
                  </p>
                </div>

                {/* Umpan Balik & Apresiasi Guru */}
                {j.teacherFeedback && (
                  <div className="rounded-control bg-success-soft/70 px-4 py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-success">
                        <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
                        Umpan balik wali kelas ({j.verifiedBy?.name ?? "Wali Kelas"})
                      </span>
                      {j.appreciationBadge && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-pill bg-warn-soft text-warn border border-warn-border">
                          <Award className="h-3.5 w-3.5" aria-hidden="true" />
                          Apresiasi: {j.appreciationBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-ink leading-relaxed">{j.teacherFeedback}</p>
                    {j.verifiedAt && (
                      <p className="text-xs text-muted">
                        Diverifikasi pada {formatDateID(j.verifiedAt, true)}
                      </p>
                    )}
                  </div>
                )}

                {/* Action Footer */}
                {(isTeacher || (isParent && j.verificationStatus !== "TERVERIFIKASI")) && (
                  <div className="pt-3 border-t border-rule flex flex-wrap items-center justify-end gap-2">
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(j)}
                        className="sigap-btn-primary"
                      >
                        <Award className="h-4 w-4" aria-hidden="true" />
                        {j.verificationStatus === "MENUNGGU"
                          ? "Verifikasi & Beri Apresiasi"
                          : "Perbarui Umpan Balik"}
                      </button>
                    )}

                    {isParent && j.verificationStatus !== "TERVERIFIKASI" && (
                      <button
                        type="button"
                        onClick={() => handleDelete(j.id)}
                        className="sigap-btn-secondary text-error border-error-border"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Jurnal (Orang Tua) */}
      <AnimatedModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        ariaLabel="Catat Jurnal Pendampingan Baru"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            Catat Jurnal Pendampingan Baru
          </h3>
          <button
            type="button"
            onClick={() => setCreateOpen(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleCreateJournal} className="p-6 space-y-4">
              <div>
                <label htmlFor="journal-student" className="block text-sm font-semibold text-ink mb-1">
                  Profil Anak
                </label>
                <select
                  id="journal-student"
                  required
                  value={formStudentId}
                  onChange={(e) => setFormStudentId(e.target.value)}
                  className="sigap-input"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.classroom.name}, Usia {s.age} tahun)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="journal-title" className="block text-sm font-semibold text-ink mb-1">
                  Judul Kegiatan Literasi
                </label>
                <input
                  id="journal-title"
                  type="text"
                  required
                  minLength={3}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Contoh: Membaca buku cerita bergambar sebelum tidur"
                  className="sigap-input"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="journal-date" className="block text-sm font-semibold text-ink mb-1">
                    Tanggal Pelaksanaan
                  </label>
                  <input
                    id="journal-date"
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="sigap-input"
                  />
                </div>
                <div>
                  <label htmlFor="journal-duration" className="block text-sm font-semibold text-ink mb-1">
                    Durasi (Menit)
                  </label>
                  <input
                    id="journal-duration"
                    type="number"
                    min={5}
                    max={180}
                    required
                    value={formDuration}
                    onChange={(e) => setFormDuration(Number(e.target.value))}
                    className="sigap-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="journal-completion" className="block text-sm font-semibold text-ink mb-1">
                    Status Penyelesaian
                  </label>
                  <select
                    id="journal-completion"
                    value={formCompletion}
                    onChange={(e) => setFormCompletion(e.target.value as "SELESAI" | "PROGRES")}
                    className="sigap-input"
                  >
                    <option value="SELESAI">Selesai</option>
                    <option value="PROGRES">Dalam Progres</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="journal-response" className="block text-sm font-semibold text-ink mb-1">
                    Respons Anak
                  </label>
                  <select
                    id="journal-response"
                    value={formResponse}
                    onChange={(e) =>
                      setFormResponse(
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
                <label htmlFor="journal-notes" className="block text-sm font-semibold text-ink mb-1">
                  Catatan Progres Pendampingan
                </label>
                <textarea
                  id="journal-notes"
                  rows={4}
                  required
                  minLength={5}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Tuliskan ringkasan kegiatan dan perkembangan anak…"
                  className="sigap-input py-2.5"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="sigap-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="sigap-btn-primary">
                  {submitting ? "Menyimpan…" : "Simpan Jurnal"}
                </button>
              </div>
        </form>
      </AnimatedModal>

      {/* Modal Verifikasi & Umpan Balik (Guru / Wali Kelas) */}
      <AnimatedModal
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        ariaLabel="Verifikasi dan Umpan Balik Guru"
      >
        {reviewItem && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  Verifikasi & Umpan Balik Guru
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  {reviewItem.student.name} ({reviewItem.student.classroom.name}), Wali:{" "}
                  {reviewItem.parent.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewItem(null)}
                aria-label="Tutup dialog"
                className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
              <div className="rounded-control bg-paper px-4 py-3 text-sm space-y-1">
                <p className="font-bold text-ink">{reviewItem.activityTitle}</p>
                <p className="text-ink-2">{reviewItem.parentNotes}</p>
              </div>

              <div>
                <label htmlFor="review-status" className="block text-sm font-semibold text-ink mb-1">
                  Status Verifikasi
                </label>
                <select
                  id="review-status"
                  value={reviewStatus}
                  onChange={(e) =>
                    setReviewStatus(e.target.value as "TERVERIFIKASI" | "PERLU_CATATAN")
                  }
                  className="sigap-input"
                >
                  <option value="TERVERIFIKASI">Terverifikasi (Sesuai & Apresiasi)</option>
                  <option value="PERLU_CATATAN">Beri Catatan Bimbingan Lanjutan</option>
                </select>
              </div>

              {reviewStatus === "TERVERIFIKASI" && (
                <div>
                  <span className="block text-sm font-semibold text-ink mb-2">
                    Pilih Lencana Apresiasi
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {APPRECIATION_BADGES.map((badge) => (
                      <button
                        key={badge}
                        type="button"
                        onClick={() => setReviewBadge(badge)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill text-xs font-semibold border transition-colors cursor-pointer ${
                          reviewBadge === badge
                            ? "bg-warn-soft text-warn border-warn-border"
                            : "bg-paper text-ink-2 border-rule hover:border-rule-2"
                        }`}
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        {badge}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="review-feedback" className="block text-sm font-semibold text-ink mb-1">
                  Catatan Umpan Balik untuk Orang Tua
                </label>
                <textarea
                  id="review-feedback"
                  rows={4}
                  required
                  minLength={3}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  className="sigap-input py-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setReviewItem(null)}
                  className="sigap-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="sigap-btn-primary">
                  {submitting ? "Menyimpan…" : "Kirim Verifikasi & Umpan Balik"}
                </button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
