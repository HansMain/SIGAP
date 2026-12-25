export type Role = "ADMIN_SEKOLAH" | "GURU" | "ORANG_TUA" | "KEPALA_SEKOLAH";

export type Semester = "GANJIL" | "GENAP";

export type Gender = "L" | "P";

export type InfoCategory = "PENGUMUMAN_SEKOLAH" | "KALENDER_AKADEMIK" | "AGENDA_KELAS";

export type RuleLogic = "AND" | "OR";

export type KkmTarget = "SEMUA" | "DI_BAWAH_KKM" | "DI_ATAS_KKM";

export type RuleVerificationStatus = "MENUNGGU_VERIFIKASI" | "TERVERIFIKASI" | "PERLU_REVISI";

export type AssessmentType = "TUGAS" | "ULANGAN_HARIAN" | "PTS" | "PAS" | "PRAKTIK";

export type CompletionStatus = "SELESAI" | "PROGRES";

export type ChildResponse = "SANGAT_ANTUSIAS" | "ANTUSIAS" | "CUKUP" | "PERLU_BIMBINGAN";

export type JournalVerificationStatus = "MENUNGGU" | "TERVERIFIKASI" | "PERLU_CATATAN";

export interface AuthenticatedUser {
  id: number;
  schoolId: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  nip: string | null;
  school: {
    id: number;
    code: string;
    name: string;
    npsn: string | null;
    address: string | null;
    defaultKkm: number;
  };
}

export interface LiteratureBookSuggestion {
  id: string;
  title: string;
  authors: string;
  description: string;
  coverUrl: string | null;
  previewUrl: string | null;
  source: "Google Books" | "Open Library" | "Kurasi SIGAP";
  ageRange: string;
  gradeRange: string;
  kkmTarget: KkmTarget;
  literacyFocus: string;
  subjectTopic: string;
  durationMinutes: number;
  guidanceSteps: string;
}
