import type {
  AssessmentType,
  ChildResponse,
  CompletionStatus,
  InfoCategory,
  JournalVerificationStatus,
  KkmTarget,
  RuleVerificationStatus,
} from "@/lib/types";

export function formatDateID(date: Date | string | null | undefined, withTime = false): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";

  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  };

  return new Intl.DateTimeFormat("id-ID", options).format(d);
}

export function formatDateInput(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export const INFO_CATEGORY_LABELS: Record<InfoCategory, { label: string; badgeClass: string }> = {
  PENGUMUMAN_SEKOLAH: {
    label: "Pengumuman Sekolah",
    badgeClass: "bg-accent-soft text-accent border-accent-border",
  },
  KALENDER_AKADEMIK: {
    label: "Kalender Akademik",
    badgeClass: "bg-warn-soft text-warn border-warn-border",
  },
  AGENDA_KELAS: {
    label: "Agenda Kelas",
    badgeClass: "bg-success-soft text-success border-success-border",
  },
};

export const RULE_STATUS_LABELS: Record<RuleVerificationStatus, { label: string; badgeClass: string }> = {
  TERVERIFIKASI: {
    label: "Terverifikasi",
    badgeClass: "bg-success-soft text-success border-success-border",
  },
  MENUNGGU_VERIFIKASI: {
    label: "Menunggu Verifikasi",
    badgeClass: "bg-warn-soft text-warn border-warn-border",
  },
  PERLU_REVISI: {
    label: "Perlu Revisi",
    badgeClass: "bg-error-soft text-error border-error-border",
  },
};

export const KKM_TARGET_LABELS: Record<KkmTarget, { label: string; shortLabel: string; badgeClass: string }> = {
  SEMUA: {
    label: "Literasi Harian (Semua Capaian)",
    shortLabel: "Literasi Harian",
    badgeClass: "bg-paper-3 text-ink-2 border-rule",
  },
  DI_BAWAH_KKM: {
    label: "Program Penguatan (Di Bawah KKM)",
    shortLabel: "Penguatan KKM",
    badgeClass: "bg-error-soft text-error border-error-border",
  },
  DI_ATAS_KKM: {
    label: "Program Pengayaan (Di Atas KKM)",
    shortLabel: "Pengayaan Prestasi",
    badgeClass: "bg-success-soft text-success border-success-border",
  },
};

export const ASSESSMENT_TYPE_LABELS: Record<AssessmentType, string> = {
  TUGAS: "Tugas Kelas",
  ULANGAN_HARIAN: "Ulangan Harian",
  PTS: "Penilaian Tengah Semester (PTS)",
  PAS: "Penilaian Akhir Semester (PAS)",
  PRAKTIK: "Praktik / Proyek",
};

export const JOURNAL_STATUS_LABELS: Record<JournalVerificationStatus, { label: string; badgeClass: string }> = {
  TERVERIFIKASI: {
    label: "Terverifikasi Guru",
    badgeClass: "bg-success-soft text-success border-success-border",
  },
  MENUNGGU: {
    label: "Menunggu Verifikasi",
    badgeClass: "bg-warn-soft text-warn border-warn-border",
  },
  PERLU_CATATAN: {
    label: "Ada Catatan Guru",
    badgeClass: "bg-error-soft text-error border-error-border",
  },
};

export const CHILD_RESPONSE_LABELS: Record<ChildResponse, string> = {
  SANGAT_ANTUSIAS: "Sangat Antusias",
  ANTUSIAS: "Antusias",
  CUKUP: "Cukup Baik",
  PERLU_BIMBINGAN: "Perlu Bimbingan Lebih",
};

export const COMPLETION_STATUS_LABELS: Record<CompletionStatus, string> = {
  SELESAI: "Selesai",
  PROGRES: "Dalam Progres",
};
