"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Megaphone,
  Calendar,
  Pin,
  Plus,
  Trash2,
  X,
  Search,
  AlertCircle,
  CheckCircle2,
  Eye,
} from "lucide-react";
import type { InfoCategory, Role } from "@/lib/types";
import { formatDateID, INFO_CATEGORY_LABELS } from "@/lib/format";
import { AnimatedModal, PageSkeleton } from "@/components/MotionPrimitives";

interface ClassroomOption {
  id: number;
  name: string;
  gradeLevel: number;
}

interface AnnouncementItem {
  id: number;
  category: InfoCategory;
  title: string;
  content: string;
  eventDate: string | null;
  isPinned: boolean;
  createdAt: string;
  author: { id: number; name: string; role: Role };
  classroom: { id: number; name: string; gradeLevel: number } | null;
}

export default function InfoClient({
  role,
  currentUserId,
}: {
  role: Role;
  currentUserId: number;
}) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomOption[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<InfoCategory>(
    role === "GURU" ? "AGENDA_KELAS" : "PENGUMUMAN_SEKOLAH"
  );
  const [classroomId, setClassroomId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canCreate = role === "ADMIN_SEKOLAH" || role === "GURU";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [annRes, clsRes] = await Promise.all([
        fetch("/api/announcements"),
        canCreate ? fetch("/api/master/classrooms") : Promise.resolve(null),
      ]);
      const annData = await annRes.json();
      if (!annRes.ok) {
        setError(annData.error || "Gagal memuat informasi sekolah.");
        return;
      }
      setItems(annData.announcements || []);

      if (clsRes) {
        const clsData = await clsRes.json();
        const clsList: ClassroomOption[] = clsData.classrooms || [];
        setClassrooms(clsList);
        if (clsList.length > 0 && !classroomId) {
          setClassroomId(String(clsList[0].id));
        }
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [canCreate, classroomId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: role === "GURU" ? "AGENDA_KELAS" : category,
          classroomId:
            role === "GURU" || category === "AGENDA_KELAS"
              ? classroomId
                ? Number(classroomId)
                : null
              : null,
          title,
          content,
          eventDate: eventDate || null,
          isPinned: role === "ADMIN_SEKOLAH" ? isPinned : false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memublikasikan informasi.");
        return;
      }
      setModalOpen(false);
      setTitle("");
      setContent("");
      setEventDate("");
      setIsPinned(false);
      setToast("Informasi berhasil dipublikasikan ke portal.");
      setTimeout(() => setToast(null), 4000);
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus publikasi informasi ini?")) return;
    const res = await fetch(`/api/announcements/${id}`, { method: "DELETE" });
    if (res.ok) {
      setToast("Informasi berhasil dihapus.");
      setTimeout(() => setToast(null), 4000);
      loadData();
    }
  }

  const filtered = items.filter((item) => {
    if (categoryFilter !== "ALL" && item.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        (item.classroom?.name.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-rule">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-ink">
            {role === "GURU" ? "Informasi Sekolah & Agenda Kelas" : "Informasi Resmi & Kalender Sekolah"}
          </h2>
          <p className="text-sm text-muted mt-1 max-w-[65ch]">
            {role === "ADMIN_SEKOLAH"
              ? "Publikasikan pengumuman resmi sekolah, kalender akademik, dan informasi penting bagi orang tua."
              : role === "GURU"
              ? "Publikasikan agenda kegiatan kelas ampuan Anda dan pantau pengumuman resmi sekolah."
              : role === "KEPALA_SEKOLAH"
              ? "Tampilan baca saja (view-only) seluruh pengumuman resmi, kalender akademik, dan agenda kelas."
              : "Pengumuman resmi sekolah, kalender akademik, dan agenda kegiatan kelas anak Anda."}
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="sigap-btn-primary shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {role === "GURU" ? "Buat Agenda Kelas" : "Publikasi Info Baru"}
          </button>
        )}

        {role === "KEPALA_SEKOLAH" && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-pill bg-warn-soft text-warn border border-warn-border self-start shrink-0">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Mode View-Only
          </span>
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

      {/* Hairline Tab Strip & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-rule pb-3">
        <div className="flex items-center gap-5 overflow-x-auto pb-1">
          {[
            { key: "ALL", label: "Semua" },
            { key: "PENGUMUMAN_SEKOLAH", label: "Pengumuman Sekolah" },
            { key: "KALENDER_AKADEMIK", label: "Kalender Akademik" },
            { key: "AGENDA_KELAS", label: "Agenda Kelas" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategoryFilter(tab.key)}
              className={`pb-2 -mb-[13px] text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                categoryFilter === tab.key
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72 shrink-0">
          <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau isi informasi…"
            aria-label="Cari informasi sekolah"
            className="sigap-input pl-9"
          />
        </div>
      </div>

      {/* Announcements Editorial Feed */}
      {loading ? (
        <PageSkeleton variant="feed" label="Memuat informasi sekolah" />
      ) : filtered.length === 0 ? (
        <div className="rounded-card bg-paper-2 border border-rule py-12 px-6 text-center space-y-3">
          <Megaphone className="h-8 w-8 text-muted mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">Belum ada informasi pada kategori ini.</p>
          <p className="text-xs text-muted max-w-md mx-auto">
            {categoryFilter !== "ALL" || search.trim()
              ? "Tidak ditemukan publikasi yang cocok dengan filter atau kata kunci pencarian saat ini."
              : canCreate
              ? "Publikasikan pengumuman resmi atau kalender akademik agar guru dan orang tua langsung menerimanya."
              : "Pengumuman dan agenda dari sekolah akan tampil di sini."}
          </p>
          <div className="pt-1 flex justify-center gap-2">
            {(categoryFilter !== "ALL" || search.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("ALL");
                  setSearch("");
                }}
                className="sigap-btn-secondary"
              >
                Reset Filter
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="sigap-btn-primary"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {role === "GURU" ? "Buat Agenda Kelas" : "Publikasi Info Baru"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-rule border-b border-rule">
          {filtered.map((ann) => {
            const cat = INFO_CATEGORY_LABELS[ann.category];
            const canDelete =
              role === "ADMIN_SEKOLAH" || (role === "GURU" && ann.author.id === currentUserId);
            return (
              <article
                key={ann.id}
                className={`py-6 first:pt-2 ${
                  ann.isPinned ? "rounded-card bg-accent-soft/45 px-5 my-2" : ""
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  {ann.isPinned && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent bg-accent-soft border border-accent-border px-2.5 py-0.5 rounded-pill">
                      <Pin className="h-3 w-3" aria-hidden="true" />
                      Disematkan
                    </span>
                  )}
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${cat.badgeClass}`}>
                    {cat.label}
                  </span>
                  {ann.classroom && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-paper-3 text-ink-2">
                      {ann.classroom.name}
                    </span>
                  )}
                  {ann.eventDate && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent bg-paper-2 border border-rule px-2.5 py-0.5 rounded-pill">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Jadwal: {formatDateID(ann.eventDate)}
                    </span>
                  )}
                  <time className="text-xs text-muted ml-auto">
                    Dipublikasikan {formatDateID(ann.createdAt)}
                  </time>
                </div>

                <h3 className="font-display text-lg font-bold text-ink">{ann.title}</h3>
                <p className="text-sm text-ink-2 mt-2 leading-relaxed whitespace-pre-line max-w-[72ch]">
                  {ann.content}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    Oleh: <strong className="text-ink-2">{ann.author.name}</strong>
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(ann.id)}
                      className="inline-flex items-center gap-1.5 text-error hover:underline font-semibold cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Publikasi Informasi */}
      <AnimatedModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        ariaLabel={role === "GURU" ? "Publikasikan Agenda Kelas" : "Publikasikan Informasi Sekolah"}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            {role === "GURU" ? "Publikasikan Agenda Kelas" : "Publikasikan Informasi Sekolah"}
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
        <form onSubmit={handleCreate} className="p-6 space-y-4">
              {role === "ADMIN_SEKOLAH" && (
                <div>
                  <label htmlFor="info-category" className="block text-sm font-semibold text-ink mb-1">
                    Kategori Publikasi
                  </label>
                  <select
                    id="info-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as InfoCategory)}
                    className="sigap-input"
                  >
                    <option value="PENGUMUMAN_SEKOLAH">Pengumuman Resmi Sekolah</option>
                    <option value="KALENDER_AKADEMIK">Kalender Akademik</option>
                    <option value="AGENDA_KELAS">Agenda Kegiatan Kelas</option>
                  </select>
                </div>
              )}

              {(role === "GURU" || category === "AGENDA_KELAS") && (
                <div>
                  <label htmlFor="info-class" className="block text-sm font-semibold text-ink mb-1">
                    Pilih Kelas Tujuan
                  </label>
                  <select
                    id="info-class"
                    required
                    value={classroomId}
                    onChange={(e) => setClassroomId(e.target.value)}
                    className="sigap-input"
                  >
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Tingkat {c.gradeLevel})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="info-title" className="block text-sm font-semibold text-ink mb-1">
                  Judul Informasi / Agenda
                </label>
                <input
                  id="info-title"
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Masukkan judul yang jelas dan ringkas"
                  className="sigap-input"
                />
              </div>

              <div>
                <label htmlFor="info-date" className="block text-sm font-semibold text-ink mb-1">
                  Tanggal Kegiatan / Jadwal (Opsional)
                </label>
                <input
                  id="info-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="sigap-input"
                />
              </div>

              <div>
                <label htmlFor="info-content" className="block text-sm font-semibold text-ink mb-1">
                  Isi Pengumuman / Detail Agenda
                </label>
                <textarea
                  id="info-content"
                  rows={5}
                  required
                  minLength={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tuliskan rincian informasi untuk orang tua dan siswa…"
                  className="sigap-input py-2.5"
                />
              </div>

              {role === "ADMIN_SEKOLAH" && (
                <label className="flex items-center gap-2 text-sm text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="h-4 w-4 rounded border-rule-2 accent-accent"
                  />
                  Sematkan di bagian paling atas portal (Pengumuman Penting)
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="sigap-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="sigap-btn-primary">
                  {submitting ? "Memublikasikan…" : "Publikasikan"}
                </button>
              </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
