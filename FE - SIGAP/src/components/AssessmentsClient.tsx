"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  BookOpen,
  Plus,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  MessageSquareText,
  Sparkles,
  AlertTriangle,
  Award,
} from "lucide-react";
import type { AssessmentType, Role } from "@/lib/types";
import { ASSESSMENT_TYPE_LABELS, formatDateID, formatDateInput } from "@/lib/format";
import { AnimatedModal, PageSkeleton } from "@/components/MotionPrimitives";

interface ClassroomItem {
  id: number;
  name: string;
  gradeLevel: number;
  kkmDefault: number;
}

interface SubjectItem {
  id: number;
  classroomId: number;
  name: string;
  kkm: number;
  description: string | null;
  classroom: { id: number; name: string; gradeLevel: number };
  _count: { assessments: number };
}

interface StudentItem {
  id: number;
  nisn: string;
  name: string;
  age: number;
  classroom: { id: number; name: string; gradeLevel: number };
}

interface AssessmentItem {
  id: number;
  studentId: number;
  subjectId: number;
  assessmentType: AssessmentType;
  title: string;
  score: number;
  kkm: number;
  isBelowKkm: boolean;
  assessmentDate: string;
  teacherNote: string;
  student: { id: number; name: string; classroom: { id: number; name: string; gradeLevel: number } };
  subject: { id: number; name: string; kkm: number };
  teacher: { id: number; name: string };
}

export default function AssessmentsClient({ role }: { role: Role }) {
  const isTeacherOrAdmin = role === "GURU" || role === "ADMIN_SEKOLAH";
  const isParent = role === "ORANG_TUA";

  const [tab, setTab] = useState<"assessments" | "subjects">("assessments");
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);

  const [studentFilter, setStudentFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal Nilai & Catatan Guru
  const [gradeModal, setGradeModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<AssessmentItem | null>(null);
  const [gForm, setGForm] = useState({
    studentId: "",
    subjectId: "",
    assessmentType: "TUGAS" as AssessmentType,
    title: "",
    score: 80,
    kkm: 75,
    assessmentDate: formatDateInput(new Date()),
    teacherNote: "",
  });

  // Modal Mata Pelajaran & KKM
  const [subjectModal, setSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [subForm, setSubForm] = useState({
    classroomId: "",
    name: "",
    kkm: 75,
    description: "",
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = studentFilter ? `?studentId=${studentFilter}` : "";
      const [aRes, sRes, stRes, cRes] = await Promise.all([
        fetch(`/api/assessments${qs}`),
        fetch("/api/subjects"),
        fetch("/api/master/students"),
        isTeacherOrAdmin ? fetch("/api/master/classrooms") : Promise.resolve(null),
      ]);

      const aData = await aRes.json();
      const sData = await sRes.json();
      const stData = await stRes.json();

      if (!aRes.ok) {
        setError(aData.error || "Gagal memuat data nilai.");
        return;
      }

      setAssessments(aData.assessments || []);
      setSubjects(sData.subjects || []);
      setStudents(stData.students || []);

      if (cRes) {
        const cData = await cRes.json();
        setClassrooms(cData.classrooms || []);
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [studentFilter, isTeacherOrAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedStudentObj = students.find((s) => String(s.id) === gForm.studentId);
  const availableSubjectsForStudent = selectedStudentObj
    ? subjects.filter((sub) => sub.classroomId === selectedStudentObj.classroom.id)
    : subjects;

  function openNewGradeModal() {
    setEditingGrade(null);
    const firstStu = students[0];
    const stuSubs = firstStu
      ? subjects.filter((sub) => sub.classroomId === firstStu.classroom.id)
      : subjects;
    const firstSub = stuSubs[0];

    setGForm({
      studentId: firstStu ? String(firstStu.id) : "",
      subjectId: firstSub ? String(firstSub.id) : "",
      assessmentType: "TUGAS",
      title: "",
      score: 80,
      kkm: firstSub?.kkm ?? 75,
      assessmentDate: formatDateInput(new Date()),
      teacherNote: "",
    });
    setGradeModal(true);
  }

  function openEditGradeModal(a: AssessmentItem) {
    setEditingGrade(a);
    setGForm({
      studentId: String(a.studentId),
      subjectId: String(a.subjectId),
      assessmentType: a.assessmentType,
      title: a.title,
      score: a.score,
      kkm: a.kkm,
      assessmentDate: formatDateInput(a.assessmentDate),
      teacherNote: a.teacherNote,
    });
    setGradeModal(true);
  }

  function handleStudentChangeInModal(nextStudentId: string) {
    const stu = students.find((s) => String(s.id) === nextStudentId);
    const stuSubs = stu ? subjects.filter((sub) => sub.classroomId === stu.classroom.id) : [];
    const firstSub = stuSubs[0];
    setGForm((prev) => ({
      ...prev,
      studentId: nextStudentId,
      subjectId: firstSub ? String(firstSub.id) : "",
      kkm: firstSub?.kkm ?? prev.kkm,
    }));
  }

  function handleSubjectChangeInModal(nextSubjectId: string) {
    const sub = subjects.find((s) => String(s.id) === nextSubjectId);
    setGForm((prev) => ({
      ...prev,
      subjectId: nextSubjectId,
      kkm: sub?.kkm ?? prev.kkm,
    }));
  }

  async function handleSaveGrade(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const url = editingGrade ? `/api/assessments/${editingGrade.id}` : "/api/assessments";
      const method = editingGrade ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(gForm.studentId),
          subjectId: Number(gForm.subjectId),
          assessmentType: gForm.assessmentType,
          title: gForm.title,
          score: Number(gForm.score),
          kkm: Number(gForm.kkm),
          assessmentDate: gForm.assessmentDate,
          teacherNote: gForm.teacherNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan nilai.");
        return;
      }
      setGradeModal(false);
      showToast(
        editingGrade
          ? "Nilai dan catatan guru berhasil diperbarui."
          : "Nilai dan catatan khusus untuk orang tua berhasil dikirim ke portal."
      );
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteGrade(id: number) {
    if (!confirm("Hapus catatan nilai ini?")) return;
    const res = await fetch(`/api/assessments/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Data nilai berhasil dihapus.");
      loadData();
    }
  }

  function openNewSubjectModal() {
    setEditingSubject(null);
    const firstCls = classrooms[0];
    setSubForm({
      classroomId: firstCls ? String(firstCls.id) : "",
      name: "",
      kkm: firstCls?.kkmDefault ?? 75,
      description: "",
    });
    setSubjectModal(true);
  }

  function openEditSubjectModal(sub: SubjectItem) {
    setEditingSubject(sub);
    setSubForm({
      classroomId: String(sub.classroomId),
      name: sub.name,
      kkm: sub.kkm,
      description: sub.description || "",
    });
    setSubjectModal(true);
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const url = editingSubject ? `/api/subjects/${editingSubject.id}` : "/api/subjects";
      const method = editingSubject ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classroomId: Number(subForm.classroomId),
          name: subForm.name,
          kkm: Number(subForm.kkm),
          description: subForm.description || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan mata pelajaran.");
        return;
      }
      setSubjectModal(false);
      showToast(
        editingSubject
          ? `Mata pelajaran ${subForm.name} dan KKM diperbarui.`
          : `Mata pelajaran ${subForm.name} (KKM ${subForm.kkm}) ditambahkan ke kelas.`
      );
      loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteSubject(sub: SubjectItem) {
    if (!confirm(`Hapus mata pelajaran ${sub.name} dari ${sub.classroom.name}?`)) return;
    const res = await fetch(`/api/subjects/${sub.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus mata pelajaran.");
      return;
    }
    showToast("Mata pelajaran dihapus.");
    loadData();
  }

  const belowKkmCount = assessments.filter((a) => a.isBelowKkm).length;
  const aboveKkmCount = assessments.filter((a) => !a.isBelowKkm).length;
  const avgScore =
    assessments.length > 0
      ? Math.round(assessments.reduce((sum, a) => sum + a.score, 0) / assessments.length)
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-rule">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold text-ink">
            {isParent
              ? "Nilai Tugas/Ujian & Catatan Guru"
              : "Nilai Siswa, Catatan Orang Tua & Mata Pelajaran"}
          </h2>
          <p className="text-sm text-muted mt-1 max-w-[65ch]">
            {isParent
              ? "Pantau hasil tugas/ujian anak beserta catatan khusus guru tentang hal yang perlu ditingkatkan di rumah."
              : "Kelola mata pelajaran dan KKM kelas Anda, lalu input nilai tugas/ujian beserta catatan personal untuk orang tua."}
          </p>
        </div>

        {isTeacherOrAdmin && (
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={openNewSubjectModal}
              className="sigap-btn-secondary"
            >
              <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
              Tambah Mapel
            </button>
            <button
              type="button"
              onClick={openNewGradeModal}
              disabled={students.length === 0 || subjects.length === 0}
              className="sigap-btn-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Input Nilai
            </button>
          </div>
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

      {/* Reminder for Guru if no subjects yet */}
      {isTeacherOrAdmin && !loading && subjects.length === 0 && (
        <div className="rounded-card bg-warn-soft border border-warn-border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-ink">
            <strong>Langkah pertama:</strong> Tambahkan mata pelajaran dan standar KKM untuk kelas Anda terlebih dahulu agar dapat menginput nilai siswa.
          </div>
          <button
            type="button"
            onClick={openNewSubjectModal}
            className="sigap-btn-secondary border-warn-border text-ink shrink-0 whitespace-nowrap"
          >
            Tambah Mapel
          </button>
        </div>
      )}

      {/* Hairline Tab Strip for Teacher/Admin */}
      {isTeacherOrAdmin && (
        <div className="flex items-center gap-6 border-b border-rule overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab("assessments")}
            className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === "assessments"
                ? "border-accent text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Nilai & Catatan ({assessments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("subjects")}
            className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === "subjects"
                ? "border-accent text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Mapel & KKM Kelas ({subjects.length})
          </button>
        </div>
      )}

      {/* Summary KPIs (Horizontal Hairline Ledger) */}
      {tab === "assessments" && (
        <section aria-label="Ringkasan capaian KKM" className="grid grid-cols-1 sm:grid-cols-3 border-b border-rule pb-6 gap-y-5">
          <div className="sm:pr-6">
            <span className="text-sm font-semibold text-ink-2 whitespace-nowrap">Rata-rata Nilai</span>
            <p className="font-display text-3xl font-bold text-ink num mt-1 leading-none">
              {avgScore ?? "-"}
            </p>
            <p className="text-xs text-muted mt-1.5">Dari {assessments.length} penilaian tercatat</p>
          </div>

          <div className="sm:px-6 sm:border-l sm:border-rule">
            <span className="text-sm font-semibold text-ink-2 whitespace-nowrap">Tuntas (≥ KKM)</span>
            <p className="font-display text-3xl font-bold text-success num mt-1 leading-none">
              {aboveKkmCount}
            </p>
            <p className="text-xs text-muted mt-1.5">Rekomendasi diarahkan ke pengayaan prestasi</p>
          </div>

          <div className="sm:pl-6 sm:border-l sm:border-rule">
            <span className="text-sm font-semibold text-ink-2 whitespace-nowrap">Perlu Penguatan (&lt; KKM)</span>
            <p className="font-display text-3xl font-bold text-error num mt-1 leading-none">
              {belowKkmCount}
            </p>
            <p className="text-xs text-muted mt-1.5">Rekomendasi otomatis diarahkan ke bacaan dasar</p>
          </div>
        </section>
      )}

      {/* Student Filter */}
      {tab === "assessments" && students.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="assessment-student-filter" className="text-sm font-semibold text-ink-2">
            Filter siswa:
          </label>
          <select
            id="assessment-student-filter"
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="sigap-input sm:w-72"
          >
            <option value="">Semua Siswa ({students.length})</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.classroom.name})
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <PageSkeleton
          variant={tab === "subjects" ? "table" : "cards"}
          label="Memuat data penilaian dan mata pelajaran"
        />
      ) : tab === "assessments" ? (
        assessments.length === 0 ? (
          <div className="rounded-card bg-paper-2 border border-rule py-12 px-6 text-center space-y-3">
            <ClipboardCheck className="h-8 w-8 text-muted mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-ink">Belum ada nilai tugas atau ujian yang tercatat.</p>
            <p className="text-xs text-muted max-w-md mx-auto">
              {studentFilter
                ? "Belum ada data nilai untuk siswa yang dipilih."
                : isParent
                ? "Setiap kali wali kelas merilis nilai tugas/ujian, skor dan catatan peningkatan akan otomatis muncul di sini."
                : "Input nilai tugas atau ujian pertama agar orang tua langsung menerima skor beserta arahan pendampingan di rumah."}
            </p>
            <div className="pt-1 flex justify-center gap-2">
              {studentFilter && (
                <button
                  type="button"
                  onClick={() => setStudentFilter("")}
                  className="sigap-btn-secondary"
                >
                  Tampilkan Semua Siswa
                </button>
              )}
              {isTeacherOrAdmin && students.length > 0 && subjects.length > 0 && (
                <button
                  type="button"
                  onClick={openNewGradeModal}
                  className="sigap-btn-primary"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Input Nilai
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {assessments.map((a) => (
              <article
                key={a.id}
                className="rounded-card bg-paper-2 border border-rule p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-pill bg-dark text-dark-ink">
                          {a.student.name}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent border border-accent-border">
                          {a.subject.name}
                        </span>
                        <span className="text-xs text-muted bg-paper-3 px-2.5 py-0.5 rounded-pill">
                          {ASSESSMENT_TYPE_LABELS[a.assessmentType]}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-ink leading-snug">
                        {a.title}
                      </h3>
                      <p className="text-xs text-muted mt-1">
                        {a.student.classroom.name}, {formatDateID(a.assessmentDate)}, Guru: {a.teacher.name}
                      </p>
                    </div>

                    {/* Score Display */}
                    <div
                      className={`shrink-0 rounded-control px-3.5 py-2 text-center border ${
                        a.isBelowKkm
                          ? "bg-error-soft border-error-border text-error"
                          : "bg-success-soft border-success-border text-success"
                      }`}
                    >
                      <div className="font-display text-2xl font-bold leading-none num">{a.score}</div>
                      <div className="text-xs font-semibold mt-1 num">KKM {a.kkm}</div>
                    </div>
                  </div>

                  {/* Status Line */}
                  <div
                    className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                      a.isBelowKkm ? "text-error" : "text-success"
                    }`}
                  >
                    {a.isBelowKkm ? (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Di bawah KKM: disarankan bacaan penguatan dasar
                      </>
                    ) : (
                      <>
                        <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Tuntas (di atas KKM): siap untuk bacaan pengayaan prestasi
                      </>
                    )}
                  </div>

                  {/* Catatan Khusus Guru untuk Orang Tua (Tinted well, zero one-sided bar) */}
                  <div className="rounded-control bg-paper px-4 py-3 space-y-1">
                    <p className="text-xs font-bold text-accent flex items-center gap-1.5">
                      <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                      Catatan guru untuk orang tua
                    </p>
                    <p className="text-sm text-ink-2 leading-relaxed whitespace-pre-line">
                      {a.teacherNote}
                    </p>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="pt-3 border-t border-rule flex items-center justify-end gap-2">
                  {isParent ? (
                    <Link
                      href={`/recommendations?studentId=${a.studentId}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Lihat Rekomendasi Bacaan
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditGradeModal(a)}
                        className="sigap-btn-secondary min-h-[34px] px-3 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGrade(a.id)}
                        className="sigap-btn-secondary min-h-[34px] px-3 text-xs text-error border-error-border"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        /* TAB MATA PELAJARAN & KKM PER KELAS */
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Daftar Mata Pelajaran & KKM per Kelas
              </h3>
              <p className="text-sm text-muted">
                Setiap wali kelas dapat menyesuaikan daftar mata pelajaran dan standar KKM masing-masing kelas.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewSubjectModal}
              className="sigap-btn-primary shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Mapel
            </button>
          </div>
          {subjects.length === 0 ? (
            <div className="rounded-card bg-paper-2 border border-rule p-10 text-center text-sm text-muted">
              Belum ada mata pelajaran yang ditambahkan.
            </div>
          ) : (
            <div className="overflow-x-auto bg-paper-2 border border-rule rounded-card">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="border-b border-rule text-xs font-semibold text-muted">
                    <th className="px-5 py-3.5 whitespace-nowrap">Mata pelajaran</th>
                    <th className="px-5 py-3.5 whitespace-nowrap">Kelas</th>
                    <th className="px-5 py-3.5 text-center whitespace-nowrap">Standar KKM</th>
                    <th className="px-5 py-3.5 text-center whitespace-nowrap">Jumlah nilai</th>
                    <th className="px-5 py-3.5 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule text-sm">
                  {subjects.map((sub) => (
                    <tr key={sub.id} className="hover:bg-paper/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-ink">{sub.name}</div>
                        {sub.description && (
                          <div className="text-xs text-muted mt-0.5">{sub.description}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-ink-2">{sub.classroom.name}</td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-pill text-xs font-bold bg-accent-soft text-accent border border-accent-border num">
                          KKM {sub.kkm}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center font-semibold text-ink-2 num">
                        {sub._count.assessments}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditSubjectModal(sub)}
                            aria-label={`Edit ${sub.name}`}
                            className="h-9 w-9 rounded-control text-ink-2 hover:bg-paper-3 hover:text-accent flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSubject(sub)}
                            aria-label={`Hapus ${sub.name}`}
                            className="h-9 w-9 rounded-control text-error hover:bg-error-soft flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* MODAL INPUT / EDIT NILAI & CATATAN GURU */}
      <AnimatedModal open={gradeModal} onClose={() => setGradeModal(false)} maxWidthClass="max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            {editingGrade ? "Edit Nilai & Catatan Guru" : "Input Nilai Tugas/Ujian & Catatan"}
          </h3>
          <button
            type="button"
            onClick={() => setGradeModal(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSaveGrade} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="grade-student" className="block text-sm font-semibold text-ink mb-1">Siswa</label>
              <select
                id="grade-student"
                required
                disabled={Boolean(editingGrade)}
                value={gForm.studentId}
                onChange={(e) => handleStudentChangeInModal(e.target.value)}
                className="sigap-input"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.classroom.name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="grade-subject" className="block text-sm font-semibold text-ink mb-1">Mata Pelajaran</label>
              <select
                id="grade-subject"
                required
                disabled={Boolean(editingGrade)}
                value={gForm.subjectId}
                onChange={(e) => handleSubjectChangeInModal(e.target.value)}
                className="sigap-input"
              >
                {availableSubjectsForStudent.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} (KKM {sub.kkm})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="grade-type" className="block text-sm font-semibold text-ink mb-1">Jenis Penilaian</label>
              <select
                id="grade-type"
                value={gForm.assessmentType}
                onChange={(e) => setGForm({ ...gForm, assessmentType: e.target.value as AssessmentType })}
                className="sigap-input"
              >
                <option value="TUGAS">Tugas Kelas</option>
                <option value="ULANGAN_HARIAN">Ulangan Harian</option>
                <option value="PTS">Penilaian Tengah Semester (PTS)</option>
                <option value="PAS">Penilaian Akhir Semester (PAS)</option>
                <option value="PRAKTIK">Praktik / Proyek</option>
              </select>
            </div>
            <div>
              <label htmlFor="grade-date" className="block text-sm font-semibold text-ink mb-1">Tanggal Penilaian</label>
              <input
                id="grade-date"
                type="date"
                required
                value={gForm.assessmentDate}
                onChange={(e) => setGForm({ ...gForm, assessmentDate: e.target.value })}
                className="sigap-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="grade-title" className="block text-sm font-semibold text-ink mb-1">Judul Tugas / Ujian</label>
            <input
              id="grade-title"
              type="text"
              required
              minLength={2}
              value={gForm.title}
              onChange={(e) => setGForm({ ...gForm, title: e.target.value })}
              placeholder="Contoh: Ulangan Harian Bab 2: Pecahan Sederhana"
              className="sigap-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="grade-score" className="block text-sm font-semibold text-ink mb-1">Nilai Siswa (0 s.d. 100)</label>
              <input
                id="grade-score"
                type="number"
                min={0}
                max={100}
                required
                value={gForm.score}
                onChange={(e) => setGForm({ ...gForm, score: Number(e.target.value) })}
                className="sigap-input font-bold num"
              />
            </div>
            <div>
              <label htmlFor="grade-kkm" className="block text-sm font-semibold text-ink mb-1">KKM Penilaian</label>
              <input
                id="grade-kkm"
                type="number"
                min={1}
                max={100}
                required
                value={gForm.kkm}
                onChange={(e) => setGForm({ ...gForm, kkm: Number(e.target.value) })}
                className="sigap-input num"
              />
            </div>
          </div>

          <div
            className={`text-xs px-3.5 py-2.5 rounded-control border font-medium ${
              gForm.score < gForm.kkm
                ? "bg-error-soft text-error border-error-border"
                : "bg-success-soft text-success border-success-border"
            }`}
          >
            {gForm.score < gForm.kkm
              ? "Nilai di bawah KKM: sistem otomatis memprioritaskan saran bacaan penguatan dasar di portal orang tua."
              : "Nilai mencapai atau melebihi KKM: sistem menyajikan bacaan pengayaan untuk meningkatkan prestasi anak."}
          </div>

          <div>
            <label htmlFor="grade-note" className="block text-sm font-semibold text-ink mb-1">
              Catatan Khusus Guru untuk Orang Tua
            </label>
            <textarea
              id="grade-note"
              rows={4}
              required
              minLength={5}
              value={gForm.teacherNote}
              onChange={(e) => setGForm({ ...gForm, teacherNote: e.target.value })}
              placeholder="Tuliskan poin spesifik yang perlu didampingi atau ditingkatkan orang tua di rumah…"
              className="sigap-input py-2.5"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-rule">
            <button
              type="button"
              onClick={() => setGradeModal(false)}
              className="sigap-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              {submitting ? "Menyimpan…" : "Simpan Nilai & Catatan"}
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* MODAL TAMBAH / EDIT MATA PELAJARAN & KKM */}
      <AnimatedModal open={subjectModal} onClose={() => setSubjectModal(false)} maxWidthClass="max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            {editingSubject ? "Edit Mata Pelajaran & KKM" : "Tambah Mata Pelajaran Kelas"}
          </h3>
          <button
            type="button"
            onClick={() => setSubjectModal(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSaveSubject} className="p-6 space-y-4">
          {!editingSubject && (
            <div>
              <label htmlFor="sub-class" className="block text-sm font-semibold text-ink mb-1">Kelas</label>
              <select
                id="sub-class"
                required
                value={subForm.classroomId}
                onChange={(e) => setSubForm({ ...subForm, classroomId: e.target.value })}
                className="sigap-input"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="sub-name" className="block text-sm font-semibold text-ink mb-1">Nama Mata Pelajaran</label>
            <input
              id="sub-name"
              type="text"
              required
              minLength={2}
              value={subForm.name}
              onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
              placeholder="Contoh: Bahasa Indonesia, Matematika, IPAS"
              className="sigap-input"
            />
          </div>

          <div>
            <label htmlFor="sub-kkm" className="block text-sm font-semibold text-ink mb-1">
              Standar KKM Mata Pelajaran (1 s.d. 100)
            </label>
            <input
              id="sub-kkm"
              type="number"
              min={1}
              max={100}
              required
              value={subForm.kkm}
              onChange={(e) => setSubForm({ ...subForm, kkm: Number(e.target.value) })}
              className="sigap-input font-bold num"
            />
          </div>

          <div>
            <label htmlFor="sub-desc" className="block text-sm font-semibold text-ink mb-1">
              Keterangan Singkat (Opsional)
            </label>
            <textarea
              id="sub-desc"
              rows={2}
              value={subForm.description}
              onChange={(e) => setSubForm({ ...subForm, description: e.target.value })}
              placeholder="Fokus materi semester berjalan…"
              className="sigap-input py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-rule">
            <button
              type="button"
              onClick={() => setSubjectModal(false)}
              className="sigap-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              {submitting ? "Menyimpan…" : "Simpan Mapel"}
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
