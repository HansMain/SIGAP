"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  BookMarked,
  Plus,
  CheckCircle2,
  X,
  Trash2,
  Edit3,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  Clock,
  Wand2,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import type {
  KkmTarget,
  LiteratureBookSuggestion,
  Role,
  RuleLogic,
  RuleVerificationStatus,
} from "@/lib/types";
import { KKM_TARGET_LABELS, RULE_STATUS_LABELS, formatDateID } from "@/lib/format";
import { AnimatedModal, InteractiveCarousel, PageSkeleton } from "@/components/MotionPrimitives";

interface RuleRecord {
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
  verifiedAt: string | null;
  isActive: boolean;
  isRelevantToMyClass: boolean;
  createdBy: { id: number; name: string };
  verifiedBy: { id: number; name: string } | null;
}

const EMPTY_FORM = {
  code: "",
  title: "",
  description: "",
  guidanceSteps: "",
  literacyFocus: "",
  subjectTopic: "",
  durationMinutes: 20,
  minAge: 6,
  maxAge: 8,
  minGrade: 1,
  maxGrade: 2,
  kkmTarget: "SEMUA" as KkmTarget,
  matchLogic: "AND" as RuleLogic,
  priority: 1,
  isActive: true,
};

export default function RulesClient({ role }: { role: Role }) {
  const [rules, setRules] = useState<RuleRecord[]>([]);
  const [teacherGrades, setTeacherGrades] = useState<number[]>([]);
  const [onlyMyClass, setOnlyMyClass] = useState(role === "GURU");
  const [kkmFilter, setKkmFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleRecord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Guru Verification Modal
  const [verifyTarget, setVerifyTarget] = useState<RuleRecord | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<RuleVerificationStatus>("TERVERIFIKASI");
  const [verifyNote, setVerifyNote] = useState("");

  // Generator Otomatis API Literatur
  const [genAge, setGenAge] = useState(8);
  const [genGrade, setGenGrade] = useState(2);
  const [genKkm, setGenKkm] = useState<KkmTarget>("DI_BAWAH_KKM");
  const [genSubject, setGenSubject] = useState("");
  const [genSuggestions, setGenSuggestions] = useState<LiteratureBookSuggestion[] | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  const [savingAuto, setSavingAuto] = useState(false);

  const isAdmin = role === "ADMIN_SEKOLAH";
  const isTeacher = role === "GURU";

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/rules");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memuat katalog literasi.");
        return;
      }
      setRules(data.rules || []);
      setTeacherGrades(data.teacherGrades || []);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  async function handleFetchSuggestions(e: React.FormEvent) {
    e.preventDefault();
    setGenLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        age: String(genAge),
        grade: String(genGrade),
        kkmTarget: genKkm,
        limit: "6",
      });
      if (genSubject.trim()) params.set("subject", genSubject.trim());

      const res = await fetch(`/api/literature/suggest?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengambil sugesti literatur.");
        return;
      }
      setGenSuggestions(data.suggestions || []);
    } finally {
      setGenLoading(false);
    }
  }

  async function handleAutoGenerateSave() {
    setSavingAuto(true);
    setError(null);
    try {
      const res = await fetch("/api/literature/auto-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: genAge,
          grade: genGrade,
          kkmTarget: genKkm,
          subject: genSubject.trim() || undefined,
          count: 2,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan materi otomatis.");
        return;
      }
      showToast(
        `Berhasil menyimpan ${data.generatedCount} materi literasi otomatis ke katalog sekolah.`
      );
      loadRules();
    } finally {
      setSavingAuto(false);
    }
  }

  async function handleSaveSingleBookToCatalog(book: LiteratureBookSuggestion) {
    setSavingAuto(true);
    try {
      const nextNum = rules.length + 1;
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: `M${String(nextNum).padStart(2, "0")}`,
          title: book.title.slice(0, 175),
          description: book.description,
          guidanceSteps: book.guidanceSteps,
          literacyFocus: book.literacyFocus,
          subjectTopic: genSubject.trim() || book.subjectTopic,
          sourceBookTitle: book.title,
          sourceBookAuthor: book.authors,
          sourceBookUrl: book.previewUrl,
          sourceBookCover: book.coverUrl,
          durationMinutes: book.durationMinutes,
          minAge: Math.max(6, genAge - 1),
          maxAge: Math.min(13, genAge + 1),
          minGrade: genGrade,
          maxGrade: Math.min(6, genGrade + (genGrade < 6 ? 1 : 0)),
          kkmTarget: genKkm,
          matchLogic: "AND",
          priority: genKkm === "DI_BAWAH_KKM" ? 1 : 2,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambahkan buku ke katalog.");
        return;
      }
      showToast(`"${book.title}" berhasil ditambahkan ke katalog literasi sekolah.`);
      loadRules();
    } finally {
      setSavingAuto(false);
    }
  }

  function openCreateModal() {
    setEditingRule(null);
    const nextNum = rules.length + 1;
    setForm({
      ...EMPTY_FORM,
      code: `M${String(nextNum).padStart(2, "0")}`,
    });
    setModalOpen(true);
  }

  function openEditModal(r: RuleRecord) {
    setEditingRule(r);
    setForm({
      code: r.code,
      title: r.title,
      description: r.description,
      guidanceSteps: r.guidanceSteps,
      literacyFocus: r.literacyFocus,
      subjectTopic: r.subjectTopic || "",
      durationMinutes: r.durationMinutes,
      minAge: r.minAge,
      maxAge: r.maxAge,
      minGrade: r.minGrade,
      maxGrade: r.maxGrade,
      kkmTarget: r.kkmTarget,
      matchLogic: r.matchLogic,
      priority: r.priority,
      isActive: r.isActive,
    });
    setModalOpen(true);
  }

  async function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const url = editingRule ? `/api/rules/${editingRule.id}` : "/api/rules";
      const method = editingRule ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan materi literasi.");
        return;
      }
      setModalOpen(false);
      showToast(editingRule ? "Materi literasi diperbarui." : "Materi literasi baru ditambahkan.");
      loadRules();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminToggleActive(r: RuleRecord) {
    const res = await fetch(`/api/rules/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !r.isActive }),
    });
    if (res.ok) {
      showToast(`Status materi ${r.title} diperbarui.`);
      loadRules();
    }
  }

  async function handleDeleteRule(r: RuleRecord) {
    if (!confirm(`Hapus materi "${r.title}"?`)) return;
    const res = await fetch(`/api/rules/${r.id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Materi literasi dihapus.");
      loadRules();
    }
  }

  async function handleVerifyRule(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyTarget) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rules/${verifyTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationStatus: verifyStatus,
          verificationNote: verifyNote,
        }),
      });
      if (res.ok) {
        setVerifyTarget(null);
        showToast("Verifikasi materi literasi berhasil disimpan.");
        loadRules();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const displayedRules = rules.filter((r) => {
    if (isTeacher && onlyMyClass && !r.isRelevantToMyClass) return false;
    if (kkmFilter !== "ALL" && r.kkmTarget !== kkmFilter) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-rule">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-ink">
            Katalog Materi & Generator Literatur Otomatis
          </h2>
          <p className="text-sm text-muted mt-1 max-w-[65ch]">
            {isTeacher
              ? `Generate sugesti buku gratis sesuai umur dan status KKM, atau verifikasi materi untuk kelas ampuan Anda (Kelas ${teacherGrades.join(", ") || "-"}).`
              : "Kelola katalog materi literasi anak berdasarkan rentang usia, tingkat kelas, serta program penguatan KKM dan pengayaan prestasi."}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="sigap-btn-primary shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Materi
        </button>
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

      {/* GENERATOR OTOMATIS API LITERATUR */}
      <section className="rounded-card bg-paper-2 border border-rule p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-rule">
          <div>
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <Wand2 className="h-4.5 w-4.5 text-accent" aria-hidden="true" />
              Cari & Generate Rekomendasi Bacaan Berdasarkan Usia & KKM
            </h3>
            <p className="text-sm text-muted mt-1">
              Terhubung ke perpustakaan digital gratis (Open Library dan Project Gutenberg) agar sekolah tidak perlu menginput seluruh materi secara manual.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleFetchSuggestions}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label htmlFor="gen-age" className="block text-xs font-semibold text-ink-2 mb-1">Usia Anak</label>
            <select
              id="gen-age"
              value={genAge}
              onChange={(e) => setGenAge(Number(e.target.value))}
              className="sigap-input"
            >
              {[6, 7, 8, 9, 10, 11, 12, 13].map((a) => (
                <option key={a} value={a}>
                  {a} Tahun
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gen-grade" className="block text-xs font-semibold text-ink-2 mb-1">Tingkat Kelas</label>
            <select
              id="gen-grade"
              value={genGrade}
              onChange={(e) => setGenGrade(Number(e.target.value))}
              className="sigap-input"
            >
              {[1, 2, 3, 4, 5, 6].map((g) => (
                <option key={g} value={g}>
                  Kelas {g} SD
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="gen-kkm" className="block text-xs font-semibold text-ink-2 mb-1">Program KKM</label>
            <select
              id="gen-kkm"
              value={genKkm}
              onChange={(e) => setGenKkm(e.target.value as KkmTarget)}
              className="sigap-input"
            >
              <option value="DI_BAWAH_KKM">Di Bawah KKM (Penguatan)</option>
              <option value="DI_ATAS_KKM">Di Atas KKM (Prestasi)</option>
              <option value="SEMUA">Literasi Harian Umum</option>
            </select>
          </div>

          <div>
            <label htmlFor="gen-subject" className="block text-xs font-semibold text-ink-2 mb-1">
              Topik / Mapel (Opsional)
            </label>
            <input
              id="gen-subject"
              type="text"
              value={genSubject}
              onChange={(e) => setGenSubject(e.target.value)}
              placeholder="Misal: Matematika, Sains"
              className="sigap-input"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={genLoading}
              className="sigap-btn-primary flex-1"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {genLoading ? "Mencari…" : "Cari"}
            </button>
            <button
              type="button"
              onClick={handleAutoGenerateSave}
              disabled={savingAuto}
              title="Langsung simpan 2 materi otomatis ke katalog sekolah"
              className="sigap-btn-secondary"
            >
              <Wand2 className="h-4 w-4 text-accent" aria-hidden="true" />
              {savingAuto ? "…" : "Auto"}
            </button>
          </div>
        </form>

        {/* Hasil Rail API Literatur */}
        {genSuggestions !== null && (
          <div className="pt-5 border-t border-rule">
            <InteractiveCarousel
              title={`Hasil Literatur Otomatis (${genSuggestions.length} buku ditemukan)`}
              subtitle="Klik Simpan ke Katalog pada buku yang sesuai untuk ditambahkan langsung ke panduan sekolah."
              items={genSuggestions}
              renderItem={(book) => (
                <article className="h-full rounded-card border border-rule bg-paper p-4 flex flex-col justify-between gap-3">
                  <div className="flex gap-3">
                    {book.coverUrl ? (
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        width={56}
                        height={80}
                        className="w-14 h-20 object-cover rounded-control border border-rule shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-20 rounded-control bg-dark text-dark-ink flex items-center justify-center shrink-0">
                        <BookOpen className="h-5 w-5 text-accent-soft" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-accent">{book.source}</span>
                      <h4 className="font-display text-sm font-bold text-ink line-clamp-2 mt-0.5">
                        {book.title}
                      </h4>
                      <p className="text-xs text-muted truncate mt-0.5">{book.authors}</p>
                    </div>
                  </div>
                  <p className="text-xs text-ink-2 line-clamp-2">{book.description}</p>
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-rule">
                    {book.previewUrl ? (
                      <a
                        href={book.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ink-2 hover:text-accent"
                      >
                        Detail
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      disabled={savingAuto}
                      onClick={() => handleSaveSingleBookToCatalog(book)}
                      className="sigap-btn-primary min-h-[32px] px-3 text-xs"
                    >
                      Simpan ke Katalog
                    </button>
                  </div>
                </article>
              )}
            />
          </div>
        )}
      </section>

      {/* Hairline Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-3">
        <div className="flex items-center gap-5 overflow-x-auto pb-1">
          {[
            { key: "ALL", label: "Semua Program" },
            { key: "DI_BAWAH_KKM", label: "Penguatan (< KKM)" },
            { key: "DI_ATAS_KKM", label: "Pengayaan (≥ KKM)" },
            { key: "SEMUA", label: "Literasi Harian" },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setKkmFilter(f.key)}
              className={`pb-2 -mb-[13px] text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                kkmFilter === f.key
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isTeacher && (
          <label className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMyClass}
              onChange={(e) => setOnlyMyClass(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            Hanya relevan kelas ampuan saya
          </label>
        )}
      </div>

      {/* Katalog Materi */}
      {loading ? (
        <PageSkeleton variant="cards" label="Memuat katalog materi literasi" />
      ) : displayedRules.length === 0 ? (
        <div className="rounded-card bg-paper-2 border border-rule py-12 px-6 text-center space-y-3">
          <BookMarked className="h-8 w-8 text-muted mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">Katalog materi literasi masih kosong.</p>
          <p className="text-xs text-muted max-w-md mx-auto">
            {kkmFilter !== "ALL" || (isTeacher && onlyMyClass)
              ? "Tidak ada materi pada filter saat ini. Coba tampilkan semua program."
              : "Gunakan Generator API Literatur Otomatis di atas atau tambahkan materi panduan secara manual."}
          </p>
          <div className="pt-1 flex justify-center gap-2">
            {(kkmFilter !== "ALL" || (isTeacher && onlyMyClass)) && (
              <button
                type="button"
                onClick={() => {
                  setKkmFilter("ALL");
                  setOnlyMyClass(false);
                }}
                className="sigap-btn-secondary"
              >
                Reset Filter
              </button>
            )}
            <button type="button" onClick={openCreateModal} className="sigap-btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Materi
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {displayedRules.map((r) => {
            const st = RULE_STATUS_LABELS[r.verificationStatus];
            const kkmBadge = KKM_TARGET_LABELS[r.kkmTarget];
            return (
              <article
                key={r.id}
                className={`rounded-card bg-paper-2 border border-rule p-5 flex flex-col justify-between gap-4 ${
                  !r.isActive ? "opacity-60" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${kkmBadge.badgeClass}`}>
                      {kkmBadge.shortLabel}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent border border-accent-border">
                      {r.literacyFocus}
                    </span>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ml-auto ${st.badgeClass}`}>
                      {st.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-bold text-ink">{r.title}</h3>
                    <p className="text-sm text-ink-2 mt-1 leading-relaxed">{r.description}</p>
                  </div>

                  <dl className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted pt-1">
                    <div>
                      <dt className="inline">Usia: </dt>
                      <dd className="inline font-semibold text-ink num">
                        {r.minAge} s.d. {r.maxAge} thn
                      </dd>
                    </div>
                    <div>
                      <dt className="inline">Jenjang: </dt>
                      <dd className="inline font-semibold text-ink num">
                        Kelas {r.minGrade} s.d. {r.maxGrade} SD
                      </dd>
                    </div>
                    <div className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <dd className="font-semibold text-ink num">{r.durationMinutes} menit</dd>
                    </div>
                    {r.subjectTopic && (
                      <div>
                        <dt className="inline">Topik: </dt>
                        <dd className="inline font-semibold text-accent">{r.subjectTopic}</dd>
                      </div>
                    )}
                  </dl>

                  {r.verificationNote && (
                    <div className="rounded-control bg-success-soft/60 px-3.5 py-2.5 text-xs text-ink-2">
                      <span className="font-semibold text-success">
                        Catatan ({r.verifiedBy?.name ?? "Sekolah"}):
                      </span>{" "}
                      {r.verificationNote}
                      {r.verifiedAt && (
                        <span className="text-muted block mt-0.5">{formatDateID(r.verifiedAt)}</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-rule flex flex-wrap items-center justify-end gap-2">
                  {isTeacher && r.isRelevantToMyClass && (
                    <button
                      type="button"
                      onClick={() => {
                        setVerifyTarget(r);
                        setVerifyStatus(
                          r.verificationStatus === "PERLU_REVISI" ? "PERLU_REVISI" : "TERVERIFIKASI"
                        );
                        setVerifyNote(r.verificationNote || "Sesuai untuk tahap perkembangan kelas.");
                      }}
                      className="sigap-btn-primary min-h-[34px] px-3.5 text-xs"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Verifikasi
                    </button>
                  )}

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAdminToggleActive(r)}
                        className="sigap-btn-secondary min-h-[34px] px-3 text-xs"
                      >
                        {r.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="sigap-btn-secondary min-h-[34px] px-3 text-xs text-accent border-accent-border"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRule(r)}
                        className="sigap-btn-secondary min-h-[34px] px-3 text-xs text-error border-error-border"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Materi */}
      <AnimatedModal open={modalOpen} onClose={() => setModalOpen(false)} maxWidthClass="max-w-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            {editingRule ? "Edit Materi Literasi" : "Tambah Materi Literasi Baru"}
          </h3>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSaveRule} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="rule-code" className="block text-sm font-semibold text-ink mb-1">Kode Materi</label>
              <input
                id="rule-code"
                type="text"
                required
                disabled={Boolean(editingRule)}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="sigap-input"
              />
            </div>
            <div>
              <label htmlFor="rule-focus" className="block text-sm font-semibold text-ink mb-1">Fokus Literasi</label>
              <input
                id="rule-focus"
                type="text"
                required
                value={form.literacyFocus}
                onChange={(e) => setForm({ ...form, literacyFocus: e.target.value })}
                placeholder="Misal: Membaca Nyaring"
                className="sigap-input"
              />
            </div>
            <div>
              <label htmlFor="rule-topic" className="block text-sm font-semibold text-ink mb-1">Topik Mapel (Opsional)</label>
              <input
                id="rule-topic"
                type="text"
                value={form.subjectTopic}
                onChange={(e) => setForm({ ...form, subjectTopic: e.target.value })}
                placeholder="Misal: Matematika"
                className="sigap-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rule-title" className="block text-sm font-semibold text-ink mb-1">Judul Kegiatan / Bacaan</label>
            <input
              id="rule-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="sigap-input"
            />
          </div>

          <div>
            <label htmlFor="rule-desc" className="block text-sm font-semibold text-ink mb-1">Deskripsi Singkat</label>
            <textarea
              id="rule-desc"
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sigap-input py-2"
            />
          </div>

          <div>
            <label htmlFor="rule-steps" className="block text-sm font-semibold text-ink mb-1">
              Panduan Langkah Pendampingan Orang Tua (pisahkan per baris)
            </label>
            <textarea
              id="rule-steps"
              rows={4}
              required
              value={form.guidanceSteps}
              onChange={(e) => setForm({ ...form, guidanceSteps: e.target.value })}
              className="sigap-input py-2"
            />
          </div>

          <div className="pt-3 border-t border-rule space-y-3">
            <p className="text-sm font-bold text-ink">Target Sasaran Siswa & Capaian KKM</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="rule-min-age" className="block text-xs font-semibold text-ink-2 mb-1">Usia Min</label>
                <input
                  id="rule-min-age"
                  type="number"
                  min={5}
                  max={15}
                  required
                  value={form.minAge}
                  onChange={(e) => setForm({ ...form, minAge: Number(e.target.value) })}
                  className="sigap-input"
                />
              </div>
              <div>
                <label htmlFor="rule-max-age" className="block text-xs font-semibold text-ink-2 mb-1">Usia Maks</label>
                <input
                  id="rule-max-age"
                  type="number"
                  min={5}
                  max={15}
                  required
                  value={form.maxAge}
                  onChange={(e) => setForm({ ...form, maxAge: Number(e.target.value) })}
                  className="sigap-input"
                />
              </div>
              <div>
                <label htmlFor="rule-min-grade" className="block text-xs font-semibold text-ink-2 mb-1">Kelas Min</label>
                <input
                  id="rule-min-grade"
                  type="number"
                  min={1}
                  max={6}
                  required
                  value={form.minGrade}
                  onChange={(e) => setForm({ ...form, minGrade: Number(e.target.value) })}
                  className="sigap-input"
                />
              </div>
              <div>
                <label htmlFor="rule-max-grade" className="block text-xs font-semibold text-ink-2 mb-1">Kelas Maks</label>
                <input
                  id="rule-max-grade"
                  type="number"
                  min={1}
                  max={6}
                  required
                  value={form.maxGrade}
                  onChange={(e) => setForm({ ...form, maxGrade: Number(e.target.value) })}
                  className="sigap-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="rule-kkm" className="block text-xs font-semibold text-ink-2 mb-1">Program KKM</label>
                <select
                  id="rule-kkm"
                  value={form.kkmTarget}
                  onChange={(e) => setForm({ ...form, kkmTarget: e.target.value as KkmTarget })}
                  className="sigap-input"
                >
                  <option value="SEMUA">Literasi Harian (Semua)</option>
                  <option value="DI_BAWAH_KKM">Penguatan (Nilai &lt; KKM)</option>
                  <option value="DI_ATAS_KKM">Pengayaan Prestasi (Nilai ≥ KKM)</option>
                </select>
              </div>
              <div>
                <label htmlFor="rule-dur" className="block text-xs font-semibold text-ink-2 mb-1">Durasi (Menit)</label>
                <input
                  id="rule-dur"
                  type="number"
                  min={5}
                  max={120}
                  required
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                  className="sigap-input"
                />
              </div>
              <div>
                <label htmlFor="rule-prio" className="block text-xs font-semibold text-ink-2 mb-1">Prioritas</label>
                <input
                  id="rule-prio"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                  className="sigap-input"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-rule">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="sigap-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              {submitting ? "Menyimpan…" : "Simpan Materi"}
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* Modal Verifikasi Guru */}
      <AnimatedModal open={Boolean(verifyTarget)} onClose={() => setVerifyTarget(null)} maxWidthClass="max-w-md">
        {verifyTarget && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
              <div>
                <h3 className="font-display text-lg font-bold text-ink">Verifikasi Materi Literasi</h3>
                <p className="text-xs text-muted">{verifyTarget.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyTarget(null)}
                aria-label="Tutup dialog"
                className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleVerifyRule} className="p-6 space-y-4">
              <div>
                <label htmlFor="verify-status" className="block text-sm font-semibold text-ink mb-1">Status Verifikasi</label>
                <select
                  id="verify-status"
                  value={verifyStatus}
                  onChange={(e) => setVerifyStatus(e.target.value as RuleVerificationStatus)}
                  className="sigap-input"
                >
                  <option value="TERVERIFIKASI">Terverifikasi (Layak Direkomendasikan)</option>
                  <option value="PERLU_REVISI">Perlu Revisi oleh Admin</option>
                </select>
              </div>
              <div>
                <label htmlFor="verify-note" className="block text-sm font-semibold text-ink mb-1">Catatan Wali Kelas</label>
                <textarea
                  id="verify-note"
                  rows={3}
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  className="sigap-input py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setVerifyTarget(null)}
                  className="sigap-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="sigap-btn-primary">
                  Simpan Verifikasi
                </button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>
    </div>
  );
}
