import type { Role } from "@/lib/types";

export interface NavItem {
  label: string;
  href: string;
  icon: "dashboard" | "master" | "info" | "rules" | "recommend" | "journal" | "monitoring" | "grades";
  description: string;
}

export const ROLE_META: Record<
  Role,
  {
    label: string;
    shortLabel: string;
    scope: string;
    badgeClass: string;
  }
> = {
  ADMIN_SEKOLAH: {
    label: "Admin Sekolah",
    shortLabel: "Admin",
    scope: "Penuh (Moderator)",
    badgeClass: "bg-accent-soft text-accent border-accent-border",
  },
  GURU: {
    label: "Guru / Wali Kelas",
    shortLabel: "Wali Kelas",
    scope: "Tingkat Kelas Ampuan",
    badgeClass: "bg-success-soft text-success border-success-border",
  },
  ORANG_TUA: {
    label: "Orang Tua Siswa",
    shortLabel: "Orang Tua",
    scope: "Profil Anak Terkait",
    badgeClass: "bg-paper-3 text-ink border-rule-2",
  },
  KEPALA_SEKOLAH: {
    label: "Kepala Sekolah",
    shortLabel: "Kepala Sekolah",
    scope: "Monitoring Eksekutif (View-Only)",
    badgeClass: "bg-warn-soft text-warn border-warn-border",
  },
};

export function getNavItemsForRole(role: Role): NavItem[] {
  switch (role) {
    case "ADMIN_SEKOLAH":
      return [
        {
          label: "Beranda",
          href: "/dashboard",
          icon: "dashboard",
          description: "Ringkasan operasional portal sekolah",
        },
        {
          label: "Data Induk",
          href: "/admin/master-data",
          icon: "master",
          description: "Tahun ajaran, kelas, siswa, akun & profil sekolah",
        },
        {
          label: "Info Sekolah",
          href: "/info",
          icon: "info",
          description: "Pengumuman resmi & kalender akademik",
        },
        {
          label: "Katalog Literasi",
          href: "/rules",
          icon: "rules",
          description: "Kelola materi bacaan & generator literatur otomatis",
        },
        {
          label: "Dasbor Monitoring",
          href: "/monitoring",
          icon: "monitoring",
          description: "Statistik keterlibatan orang tua per kelas",
        },
      ];
    case "GURU":
      return [
        {
          label: "Beranda",
          href: "/dashboard",
          icon: "dashboard",
          description: "Ringkasan kelas ampuan Anda",
        },
        {
          label: "Nilai & Mapel",
          href: "/assessments",
          icon: "grades",
          description: "Kelola mapel, KKM kelas, nilai tugas/ujian & catatan orang tua",
        },
        {
          label: "Jurnal & Apresiasi",
          href: "/journals",
          icon: "journal",
          description: "Pantau log jurnal siswa & beri umpan balik",
        },
        {
          label: "Info & Agenda",
          href: "/info",
          icon: "info",
          description: "Pengumuman sekolah & agenda kelas ampuan",
        },
        {
          label: "Katalog Literasi",
          href: "/rules",
          icon: "rules",
          description: "Verifikasi & generate materi literasi kelas",
        },
        {
          label: "Monitoring",
          href: "/monitoring",
          icon: "monitoring",
          description: "Visualisasi partisipasi & tren literasi kelas",
        },
      ];
    case "ORANG_TUA":
      return [
        {
          label: "Beranda",
          href: "/dashboard",
          icon: "dashboard",
          description: "Ringkasan pendampingan & perkembangan anak",
        },
        {
          label: "Nilai & Catatan",
          href: "/assessments",
          icon: "grades",
          description: "Nilai tugas/ujian kelas & catatan peningkatan dari guru",
        },
        {
          label: "Rekomendasi",
          href: "/recommendations",
          icon: "recommend",
          description: "Saran bacaan & aktivitas literasi sesuai usia, kelas & KKM",
        },
        {
          label: "Jurnal Literasi",
          href: "/journals",
          icon: "journal",
          description: "Catat progres literasi rumah & lihat apresiasi guru",
        },
        {
          label: "Info Sekolah",
          href: "/info",
          icon: "info",
          description: "Pengumuman resmi, kalender akademik & agenda kelas",
        },
      ];
    case "KEPALA_SEKOLAH":
      return [
        {
          label: "Dasbor Monitoring",
          href: "/monitoring",
          icon: "monitoring",
          description: "Ringkasan eksekutif keterlibatan & capaian literasi",
        },
        {
          label: "Info Sekolah",
          href: "/info",
          icon: "info",
          description: "Pengumuman resmi & kalender akademik (view-only)",
        },
      ];
  }
}

export function getDefaultHomeForRole(role: Role): string {
  if (role === "KEPALA_SEKOLAH") {
    return "/monitoring";
  }
  return "/dashboard";
}
