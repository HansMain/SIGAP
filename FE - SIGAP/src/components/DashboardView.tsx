"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Sparkles,
  ClipboardCheck,
  BookOpenCheck,
  MessageSquareQuote,
  Award,
  AlertTriangle,
  Megaphone,
  Calendar,
} from "lucide-react";
import type {
  AssessmentType,
  InfoCategory,
  JournalVerificationStatus,
  KkmTarget,
} from "@/lib/types";
import { formatDateID, INFO_CATEGORY_LABELS, JOURNAL_STATUS_LABELS, KKM_TARGET_LABELS } from "@/lib/format";
import { InteractiveCarousel } from "@/components/MotionPrimitives";

export interface AdminDashboardPayload {
  role: "ADMIN_SEKOLAH";
  studentCount: number;
  classroomCount: number;
  userCount: number;
  activeRulesCount: number;
  pendingRulesCount: number;
  totalJournals: number;
  totalAssessments: number;
  activeYear: string;
  recentAnnouncements: {
    id: number;
    category: InfoCategory;
    title: string;
    content: string;
    createdAt: string;
    classroom: { name: string } | null;
  }[];
}

export interface TeacherDashboardPayload {
  role: "GURU";
  myClassrooms: {
    id: number;
    name: string;
    gradeLevel: number;
    subjectCount: number;
    students: {
      id: number;
      nisn: string;
      name: string;
      age: number;
      parentName: string;
      journalCount: number;
      assessmentCount: number;
    }[];
  }[];
  pendingJournals: {
    id: number;
    activityTitle: string;
    activityDate: string;
    durationMinutes: number;
    student: { name: string; classroom: { name: string } };
    parent: { name: string };
  }[];
  verifiedJournals: number;
  pendingRules: number;
  recentAssessments: {
    id: number;
    title: string;
    score: number;
    kkm: number;
    isBelowKkm: boolean;
    student: { name: string };
    subject: { name: string };
  }[];
}

export interface ParentDashboardPayload {
  role: "ORANG_TUA";
  children: {
    id: number;
    nisn: string;
    name: string;
    age: number;
    classroom: { id: number; name: string; gradeLevel: number; homeroomTeacherName: string };
    averageScore: number | null;
    belowKkmCount: number;
    recommendationCount: number;
    journalCount: number;
  }[];
  primaryChild: {
    id: number;
    name: string;
    age: number;
    classroom: { name: string; gradeLevel: number };
  } | null;
  topRecommendations: {
    rule: {
      id: number;
      title: string;
      description: string;
      literacyFocus: string;
      kkmTarget: KkmTarget;
      durationMinutes: number;
    };
    reasonLabel: string;
  }[];
  recentAssessments: {
    id: number;
    studentName: string;
    className: string;
    subjectName: string;
    assessmentType: AssessmentType;
    title: string;
    score: number;
    kkm: number;
    isBelowKkm: boolean;
    assessmentDate: string;
    teacherNote: string;
    teacherName: string;
  }[];
  recentAnnouncements: {
    id: number;
    category: InfoCategory;
    title: string;
    content: string;
    eventDate: string | null;
  }[];
  recentJournals: {
    id: number;
    studentName: string;
    className: string;
    activityTitle: string;
    activityDate: string;
    durationMinutes: number;
    verificationStatus: JournalVerificationStatus;
    teacherFeedback: string | null;
    appreciationBadge: string | null;
  }[];
}

type DashboardPayload = AdminDashboardPayload | TeacherDashboardPayload | ParentDashboardPayload;

export default function DashboardView({
  userName,
  schoolName,
  data,
}: {
  userName: string;
  schoolName: string;
  data: DashboardPayload;
}) {
  // ==================== ADMIN SEKOLAH: EDITORIAL WORKSPACE LEDGER ====================
  if (data.role === "ADMIN_SEKOLAH") {
    const setupSteps = [
      {
        label: "Lengkapi Identitas Sekolah",
        done: schoolName !== "Portal Sekolah SIGAP",
        href: "/admin/master-data",
        hint: schoolName,
      },
      {
        label: "Tetapkan Tahun Ajaran Aktif",
        done: data.activeYear !== "Belum diatur",
        href: "/admin/master-data",
        hint: data.activeYear,
      },
      {
        label: "Buat Akun Guru & Orang Tua",
        done: data.userCount > 1,
        href: "/admin/master-data",
        hint: `${data.userCount} akun terdaftar`,
      },
      {
        label: "Susun Kelas & Data Siswa",
        done: data.classroomCount > 0 && data.studentCount > 0,
        href: "/admin/master-data",
        hint: `${data.classroomCount} kelas, ${data.studentCount} siswa`,
      },
    ];
    const completedSteps = setupSteps.filter((s) => s.done).length;
    const setupPct = Math.round((completedSteps / setupSteps.length) * 100);

    const ledgerMetrics = [
      {
        label: "Siswa Aktif",
        value: data.studentCount,
        sub: `${data.classroomCount} rombongan kelas`,
        href: "/admin/master-data",
      },
      {
        label: "Akun Pengguna",
        value: data.userCount,
        sub: "Admin, Guru, Orang Tua, Kepsek",
        href: "/admin/master-data",
      },
      {
        label: "Materi Literasi",
        value: data.activeRulesCount,
        sub: "Katalog dan API literatur aktif",
        href: "/rules",
      },
      {
        label: "Nilai & Jurnal",
        value: data.totalAssessments + data.totalJournals,
        sub: `${data.totalAssessments} nilai, ${data.totalJournals} jurnal`,
        href: "/monitoring",
      },
    ];

    return (
      <div className="space-y-8">
        {/* Open Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-rule">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Selamat datang, {userName}
            </h2>
            <p className="text-sm text-muted mt-1">
              Tahun ajaran aktif: <span className="font-semibold text-accent">{data.activeYear}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link href="/admin/master-data" className="sigap-btn-primary">
              Kelola Data Induk
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/rules" className="sigap-btn-secondary">
              Generate Katalog Literasi
            </Link>
          </div>
        </div>

        {/* Hairline Horizontal Stat Strip (Directly on Paper, Zero Box Tiles) */}
        <section aria-label="Ringkasan operasional" className="grid grid-cols-2 lg:grid-cols-4 border-b border-rule pb-6 gap-y-6">
          {ledgerMetrics.map((m, idx) => (
            <Link
              key={m.label}
              href={m.href}
              className={`group block pr-4 ${
                idx > 0 ? "lg:pl-6 lg:border-l lg:border-rule" : ""
              } ${idx % 2 === 1 ? "pl-4 border-l border-rule lg:pl-6" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink-2 group-hover:text-accent transition-colors whitespace-nowrap">
                  {m.label}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted group-hover:text-accent transition-colors shrink-0" aria-hidden="true" />
              </div>
              <div className="font-display text-3xl sm:text-4xl font-bold text-ink num mt-1.5 leading-none">
                {m.value}
              </div>
              <p className="text-xs text-muted mt-2 truncate">{m.sub}</p>
            </Link>
          ))}
        </section>

        {/* Asymmetric 12-Col Workspace Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Sculpted Espresso Setup Ledger */}
          <section className="lg:col-span-7 rounded-card bg-dark text-dark-ink p-6 sm:p-7 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-dark-rule">
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold text-dark-ink">
                  Kesiapan Portal: {schoolName}
                </h3>
                <p className="text-sm text-dark-muted mt-1">
                  {setupPct === 100
                    ? "Seluruh data inti sekolah siap digunakan guru, orang tua, dan pimpinan."
                    : "Selesaikan urutan langkah awal berikut agar semua fitur portal aktif."}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-display text-3xl font-bold text-dark-ink num leading-none">
                  {setupPct}%
                </div>
                <span className="text-xs text-dark-muted">selesai</span>
              </div>
            </div>

            {/* Clean Hairline Progress Track */}
            <div className="h-1.5 w-full rounded-pill bg-dark-2 overflow-hidden" aria-hidden="true">
              <div
                style={{ width: `${setupPct}%` }}
                className="h-full rounded-pill bg-accent transition-transform duration-300"
              />
            </div>

            {/* Ordered Checklist Rows */}
            <ol className="divide-y divide-dark-rule">
              {setupSteps.map((step) => (
                <li key={step.label}>
                  <Link
                    href={step.href}
                    className="group py-3.5 flex items-center justify-between gap-4 hover:bg-dark-2/60 -mx-2 px-2 rounded-control transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {step.done ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-success-border shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <Circle className="h-4.5 w-4.5 text-dark-muted shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-dark-ink group-hover:text-accent-soft transition-colors">
                          {step.label}
                        </p>
                        <p className="text-xs text-dark-muted truncate mt-0.5">{step.hint}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-dark-muted group-hover:text-dark-ink shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          {/* Right 5 Cols: Editorial Announcements Column */}
          <section className="lg:col-span-5 lg:border-l lg:border-rule lg:pl-8 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-rule">
              <h3 className="font-display text-lg font-bold text-ink">
                Pengumuman Terbaru
              </h3>
              <Link href="/info" className="text-sm font-semibold text-accent hover:underline whitespace-nowrap">
                Kelola info
              </Link>
            </div>

            {data.recentAnnouncements.length === 0 ? (
              <div className="py-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Megaphone className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Belum ada pengumuman sekolah dipublikasikan
                    </p>
                    <p className="text-sm text-muted mt-1">
                      Publikasikan informasi resmi atau kalender akademik agar orang tua langsung menerimanya.
                    </p>
                  </div>
                </div>
                <Link href="/info" className="sigap-btn-secondary">
                  Buat Pengumuman
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-rule">
                {data.recentAnnouncements.slice(0, 4).map((ann) => {
                  const cat = INFO_CATEGORY_LABELS[ann.category];
                  return (
                    <article key={ann.id} className="py-4 first:pt-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${cat.badgeClass}`}>
                          {cat.label}
                        </span>
                        <time className="text-xs text-muted">{formatDateID(ann.createdAt)}</time>
                      </div>
                      <h4 className="font-display text-base font-bold text-ink line-clamp-2">
                        {ann.title}
                      </h4>
                      <p className="text-sm text-ink-2 line-clamp-2">{ann.content}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // ==================== GURU / WALI KELAS: EDITORIAL WORKSPACE ====================
  if (data.role === "GURU") {
    const totalMyStudents = data.myClassrooms.reduce((sum, c) => sum + c.students.length, 0);
    const totalMySubjects = data.myClassrooms.reduce((sum, c) => sum + c.subjectCount, 0);

    const teacherMetrics = [
      { label: "Siswa Aktif", value: totalMyStudents, sub: "Total peserta didik di kelas ampuan" },
      { label: "Mapel & KKM", value: totalMySubjects, sub: "Mata pelajaran yang telah dikonfigurasi" },
      { label: "Jurnal Menunggu", value: data.pendingJournals.length, sub: "Menunggu verifikasi dan apresiasi" },
      { label: "Jurnal Terverifikasi", value: data.verifiedJournals, sub: "Telah diberi umpan balik guru" },
    ];

    return (
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-rule">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Halo, {userName}
            </h2>
            <p className="text-sm text-muted mt-1">
              Wali kelas:{" "}
              <span className="font-semibold text-accent">
                {data.myClassrooms.map((c) => c.name).join(", ") || "Belum ditugaskan"}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link href="/assessments" className="sigap-btn-primary">
              Input Nilai & Catatan
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/journals" className="sigap-btn-secondary">
              Verifikasi Jurnal ({data.pendingJournals.length})
            </Link>
          </div>
        </div>

        {/* Hairline Horizontal Stat Strip */}
        <section aria-label="Ringkasan kelas ampuan" className="grid grid-cols-2 lg:grid-cols-4 border-b border-rule pb-6 gap-y-6">
          {teacherMetrics.map((m, idx) => (
            <div
              key={m.label}
              className={`pr-4 ${idx > 0 ? "lg:pl-6 lg:border-l lg:border-rule" : ""} ${
                idx % 2 === 1 ? "pl-4 border-l border-rule lg:pl-6" : ""
              }`}
            >
              <span className="text-sm font-semibold text-ink-2 whitespace-nowrap">{m.label}</span>
              <div className="font-display text-3xl sm:text-4xl font-bold text-ink num mt-1.5 leading-none">
                {m.value}
              </div>
              <p className="text-xs text-muted mt-2">{m.sub}</p>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Pending Journals Queue */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-rule">
              <h3 className="font-display text-lg font-bold text-ink">
                Jurnal Menunggu Umpan Balik
              </h3>
              <Link href="/journals" className="text-sm font-semibold text-accent hover:underline whitespace-nowrap">
                Kelola semua
              </Link>
            </div>

            {data.pendingJournals.length === 0 ? (
              <div className="rounded-card bg-paper-2 border border-rule py-10 px-6 text-center space-y-2">
                <CheckCircle2 className="h-7 w-7 text-success mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-ink">
                  Semua jurnal siswa di kelas Anda telah diverifikasi.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-rule bg-paper-2 border border-rule rounded-card">
                {data.pendingJournals.map((j) => (
                  <div
                    key={j.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        {j.student.name}: {j.activityTitle}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        Wali murid: {j.parent.name}, {formatDateID(j.activityDate)}
                      </p>
                    </div>
                    <Link href="/journals" className="sigap-btn-primary shrink-0">
                      Beri Apresiasi
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right Column: Dark Espresso Quick Class Ledger */}
          <section className="lg:col-span-5 rounded-card bg-dark text-dark-ink p-6 space-y-5">
            <div className="pb-3 border-b border-dark-rule">
              <h3 className="font-display text-lg font-bold text-dark-ink">
                Daftar Kelas Ampuan
              </h3>
              <p className="text-xs text-dark-muted mt-1">
                Atur mata pelajaran dan standar KKM khusus setiap kelas.
              </p>
            </div>

            {data.myClassrooms.length === 0 ? (
              <p className="text-sm text-dark-muted">
                Belum ada kelas yang ditugaskan. Hubungi Admin Sekolah untuk penetapan wali kelas.
              </p>
            ) : (
              <div className="divide-y divide-dark-rule">
                {data.myClassrooms.map((cls) => (
                  <div key={cls.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-dark-ink">{cls.name}</p>
                      <p className="text-xs text-dark-muted">
                        Kelas {cls.gradeLevel} SD, {cls.subjectCount} mapel
                      </p>
                    </div>
                    <span className="font-display text-xl font-bold text-dark-ink num">
                      {cls.students.length} siswa
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Link href="/assessments" className="sigap-btn-primary w-full">
              Atur Mata Pelajaran & KKM
            </Link>
          </section>
        </div>
      </div>
    );
  }

  // ==================== ORANG TUA SISWA: FAMILY LITERACY FOLIO ====================
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-rule">
        <div className="min-w-0">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Halo, Bapak/Ibu {userName}
          </h2>
          <p className="text-sm text-muted mt-1">{schoolName}</p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link href="/recommendations" className="sigap-btn-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Rekomendasi Bacaan
          </Link>
          <Link href="/assessments" className="sigap-btn-secondary">
            <ClipboardCheck className="h-4 w-4 text-accent" aria-hidden="true" />
            Nilai & Catatan Guru
          </Link>
        </div>
      </div>

      {/* Children Strip */}
      {data.children.length > 0 && (
        <section aria-label="Profil anak" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.children.map((child) => (
            <div
              key={child.id}
              className="rounded-card bg-paper-2 border border-rule p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent-soft text-accent border border-accent-border">
                    {child.classroom.name}, Usia {child.age} tahun
                  </span>
                  <h3 className="font-display text-xl font-bold text-ink mt-2">{child.name}</h3>
                  <p className="text-sm text-muted mt-0.5">
                    Wali kelas: {child.classroom.homeroomTeacherName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-3xl font-bold text-accent num leading-none">
                    {child.averageScore ?? "-"}
                  </div>
                  <div className="text-xs text-muted mt-1">Rata-rata</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-4 border-t border-rule">
                <Link
                  href={`/assessments?studentId=${child.id}`}
                  className="sigap-btn-secondary border-accent-border text-accent"
                >
                  Nilai & Catatan
                </Link>
                <Link
                  href={`/recommendations?studentId=${child.id}`}
                  className="sigap-btn-secondary"
                >
                  Saran Bacaan
                </Link>
                <Link
                  href={`/journals?studentId=${child.id}`}
                  className="sigap-btn-secondary"
                >
                  Jurnal ({child.journalCount})
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Teacher Notes on Assessments */}
      {data.recentAssessments.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-rule">
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <MessageSquareQuote className="h-5 w-5 text-accent" aria-hidden="true" />
              Catatan Terbaru Guru pada Nilai Tugas & Ujian
            </h3>
            <Link href="/assessments" className="text-sm font-semibold text-accent hover:underline whitespace-nowrap">
              Lihat semua nilai
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {data.recentAssessments.map((a) => (
              <article key={a.id} className="rounded-card bg-paper-2 border border-rule p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">
                      {a.studentName}, {a.subjectName}
                    </p>
                    <p className="text-xs text-muted mt-0.5">{a.title}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-control text-xs font-bold border num shrink-0 ${
                      a.isBelowKkm
                        ? "bg-error-soft text-error border-error-border"
                        : "bg-success-soft text-success border-success-border"
                    }`}
                  >
                    {a.score} / KKM {a.kkm}
                  </span>
                </div>
                <blockquote className="rounded-control bg-paper px-3.5 py-2.5 text-sm text-ink-2 leading-relaxed">
                  <span className="font-semibold text-accent block text-xs mb-1">
                    Catatan {a.teacherName}
                  </span>
                  {a.teacherNote}
                </blockquote>
                {a.isBelowKkm && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-error">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Saran bacaan penguatan tersedia di menu Rekomendasi.
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Announcements Rail */}
      {data.recentAnnouncements.length > 0 && (
        <section className="pt-2 border-t border-rule">
          <InteractiveCarousel
            title="Informasi & Agenda Sekolah"
            items={data.recentAnnouncements}
            renderItem={(ann) => {
              const cat = INFO_CATEGORY_LABELS[ann.category];
              return (
                <article className="h-full rounded-card bg-paper-2 border border-rule p-5 flex flex-col justify-between gap-3">
                  <div>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${cat.badgeClass}`}>
                      {cat.label}
                    </span>
                    <h4 className="font-display text-base font-bold text-ink mt-2.5 line-clamp-2">
                      {ann.title}
                    </h4>
                    <p className="text-sm text-ink-2 mt-1 line-clamp-3">{ann.content}</p>
                  </div>
                  {ann.eventDate && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateID(ann.eventDate)}
                    </span>
                  )}
                </article>
              );
            }}
          />
        </section>
      )}

      {/* Bottom Split: Recommendations & Journals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6 border-t border-rule">
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-ink">Saran Aktivitas Pilihan</h3>
            <Link href="/recommendations" className="text-sm font-semibold text-accent hover:underline whitespace-nowrap">
              Lihat semua
            </Link>
          </div>
          {data.topRecommendations.length === 0 ? (
            <p className="text-sm text-muted">
              Buka halaman Rekomendasi untuk menelusuri saran buku literasi otomatis untuk anak Anda.
            </p>
          ) : (
            <div className="divide-y divide-rule border-t border-b border-rule">
              {data.topRecommendations.map((rec) => (
                <div key={rec.rule.id} className="py-4 space-y-1">
                  <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${KKM_TARGET_LABELS[rec.rule.kkmTarget].badgeClass}`}>
                    {KKM_TARGET_LABELS[rec.rule.kkmTarget].shortLabel}
                  </span>
                  <p className="text-sm font-bold text-ink pt-1">{rec.rule.title}</p>
                  <p className="text-xs text-muted">{rec.reasonLabel}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 lg:border-l lg:border-rule lg:pl-8">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5 text-accent" aria-hidden="true" />
              Jurnal & Apresiasi Terbaru
            </h3>
            <Link href="/journals" className="text-sm font-semibold text-accent hover:underline whitespace-nowrap">
              Buka jurnal
            </Link>
          </div>
          {data.recentJournals.length === 0 ? (
            <p className="text-sm text-muted">Belum ada jurnal pendampingan tercatat.</p>
          ) : (
            <div className="divide-y divide-rule border-t border-b border-rule">
              {data.recentJournals.map((j) => (
                <div key={j.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink-2">{j.studentName}</span>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${JOURNAL_STATUS_LABELS[j.verificationStatus].badgeClass}`}>
                      {JOURNAL_STATUS_LABELS[j.verificationStatus].label}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink">{j.activityTitle}</p>
                  {j.teacherFeedback && (
                    <p className="text-xs text-success flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {j.appreciationBadge ? `${j.appreciationBadge}: ` : ""}
                      {j.teacherFeedback}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
