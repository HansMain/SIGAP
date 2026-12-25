"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  GraduationCap,
  CalendarRange,
  Building2,
  UserCog,
  Plus,
  Trash2,
  Edit3,
  Copy,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  KeyRound,
} from "lucide-react";
import type { Gender, Role, Semester } from "@/lib/types";
import { ROLE_META } from "@/lib/roles";
import { formatDateID, formatDateInput } from "@/lib/format";
import { AnimatedModal, PageSkeleton } from "@/components/MotionPrimitives";
import { notifySessionProfileUpdated } from "@/components/PortalShell";
import { isIOSClient } from "@/lib/device";

type TabKey = "school" | "years" | "users" | "classrooms" | "students" | "account";

interface AcademicYearRow {
  id: number;
  name: string;
  semester: Semester;
  startDate: string;
  endDate: string;
  isActive: boolean;
  _count: { classrooms: number };
}

interface ClassroomRow {
  id: number;
  name: string;
  gradeLevel: number;
  academicYear: { id: number; name: string; semester: Semester };
  homeroomTeacher: { id: number; name: string; email: string } | null;
  _count: { students: number; subjects?: number };
}

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  nip: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  _count: { children: number; homeroomClasses: number };
}

interface StudentRow {
  id: number;
  nisn: string;
  name: string;
  birthDate: string;
  age: number;
  gender: Gender;
  isActive: boolean;
  classroom: { id: number; name: string; gradeLevel: number };
  parent: { id: number; name: string; email: string; phone: string | null };
  _count: { journals: number };
}

interface SchoolProfile {
  id: number;
  code: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
}

export default function MasterDataClient() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("school");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [years, setYears] = useState<AcademicYearRow[]>([]);
  const [school, setSchool] = useState<SchoolProfile | null>(null);

  // Modals
  const [studentModal, setStudentModal] = useState(false);
  const [classModal, setClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassroomRow | null>(null);
  const [userModal, setUserModal] = useState(false);
  const [yearModal, setYearModal] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYearRow | null>(null);
  const [cloneModal, setCloneModal] = useState<AcademicYearRow | null>(null);
  const [cloneSourceYearId, setCloneSourceYearId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Forms
  const [sForm, setSForm] = useState({
    nisn: "",
    name: "",
    birthDate: "2019-05-01",
    gender: "L" as Gender,
    classroomId: "",
    parentId: "",
  });

  const [cForm, setCForm] = useState({
    name: "",
    gradeLevel: 1,
    academicYearId: "",
    homeroomTeacherId: "",
  });

  const [uForm, setUForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "GURU" as Role,
    phone: "",
    nip: "",
  });

  const [yForm, setYForm] = useState({
    name: "2026/2027",
    semester: "GANJIL" as Semester,
    startDate: "2026-07-13",
    endDate: "2026-12-18",
    isActive: true,
  });

  // Tanpa NPSN dan tanpa KKM Default Sekolah (KKM khusus per mata pelajaran)
  const [schoolForm, setSchoolForm] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
  });

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    currentPassword: "",
    newPassword: "",
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Khusus iOS: gunakan 1 request gabungan /api/master/bundle untuk memangkas round-trip
      if (isIOSClient()) {
        const res = await fetch("/api/master/bundle");
        const bundle = await res.json();
        if (!res.ok) {
          setError(bundle.error || "Gagal memuat data induk dari server.");
          return;
        }
        setStudents(bundle.students || []);
        setClassrooms(bundle.classrooms || []);
        setUsers(bundle.users || []);
        setYears(bundle.academicYears || []);
        if (bundle.school) {
          setSchool(bundle.school);
          setSchoolForm({
            name: bundle.school.name || "",
            address: bundle.school.address || "",
            phone: bundle.school.phone || "",
            email: bundle.school.email || "",
          });
        }
        if (bundle.user) {
          setProfileForm((prev) => ({
            ...prev,
            name: bundle.user.name || "",
            email: bundle.user.email || "",
            phone: bundle.user.phone || "",
          }));
        }
        return;
      }

      const [sRes, cRes, uRes, yRes, schRes, meRes] = await Promise.all([
        fetch("/api/master/students"),
        fetch("/api/master/classrooms"),
        fetch("/api/master/users"),
        fetch("/api/master/academic-years"),
        fetch("/api/master/school"),
        fetch("/api/auth/me"),
      ]);
      const [sData, cData, uData, yData, schData, meData] = await Promise.all([
        sRes.json(),
        cRes.json(),
        uRes.json(),
        yRes.json(),
        schRes.json(),
        meRes.json(),
      ]);

      setStudents(sData.students || []);
      setClassrooms(cData.classrooms || []);
      setUsers(uData.users || []);
      setYears(yData.academicYears || []);
      if (schData.school) {
        setSchool(schData.school);
        setSchoolForm({
          name: schData.school.name || "",
          address: schData.school.address || "",
          phone: schData.school.phone || "",
          email: schData.school.email || "",
        });
      }
      if (meData.user) {
        setProfileForm((prev) => ({
          ...prev,
          name: meData.user.name || "",
          email: meData.user.email || "",
          phone: meData.user.phone || "",
        }));
      }
    } catch {
      setError("Gagal memuat data induk dari server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const teachers = users.filter((u) => u.role === "GURU" && u.isActive);
  const parents = users.filter((u) => u.role === "ORANG_TUA" && u.isActive);

  async function handleSaveSchool(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/master/school", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schoolForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memperbarui profil sekolah.");
        return;
      }
      setSchool(data.school);
      notifySessionProfileUpdated({ schoolName: data.school.name });
      router.refresh();
      showToast("Identitas sekolah berhasil disimpan dan diperbarui secara otomatis.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileForm.name,
          email: profileForm.email,
          phone: profileForm.phone || null,
          ...(profileForm.newPassword
            ? {
                currentPassword: profileForm.currentPassword,
                newPassword: profileForm.newPassword,
              }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memperbarui akun admin.");
        return;
      }
      setProfileForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
      notifySessionProfileUpdated({
        userName: data.user.name,
        userEmail: data.user.email,
      });
      router.refresh();
      showToast("Profil akun berhasil diperbarui secara otomatis.");
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  function openNewYearModal() {
    setEditingYear(null);
    setYForm({
      name: "2026/2027",
      semester: "GANJIL",
      startDate: "2026-07-13",
      endDate: "2026-12-18",
      isActive: years.length === 0,
    });
    setYearModal(true);
  }

  function openEditYearModal(y: AcademicYearRow) {
    setEditingYear(y);
    setYForm({
      name: y.name,
      semester: y.semester,
      startDate: formatDateInput(y.startDate),
      endDate: formatDateInput(y.endDate),
      isActive: y.isActive,
    });
    setYearModal(true);
  }

  async function handleSaveYear(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const url = editingYear
        ? `/api/master/academic-years/${editingYear.id}`
        : "/api/master/academic-years";
      const method = editingYear ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(yForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan tahun ajaran.");
        return;
      }
      setYearModal(false);
      router.refresh();
      showToast(
        editingYear ? "Pengaturan tahun ajaran berhasil diperbarui." : "Tahun ajaran baru ditambahkan."
      );
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleActivateYear(id: number) {
    const res = await fetch(`/api/master/academic-years/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true }),
    });
    if (res.ok) {
      router.refresh();
      showToast("Tahun ajaran aktif berhasil diganti.");
      loadAll();
    }
  }

  async function handleDeleteYear(y: AcademicYearRow) {
    if (!confirm(`Hapus tahun ajaran ${y.name} (${y.semester})?`)) return;
    const res = await fetch(`/api/master/academic-years/${y.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus tahun ajaran.");
      return;
    }
    router.refresh();
    showToast("Tahun ajaran dihapus.");
    loadAll();
  }

  async function handleCloneClasses(e: React.FormEvent) {
    e.preventDefault();
    if (!cloneModal || !cloneSourceYearId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/master/academic-years/${cloneModal.id}/clone-classes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceYearId: Number(cloneSourceYearId) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyalin struktur kelas.");
        return;
      }
      setCloneModal(null);
      showToast(`Berhasil menyalin ${data.clonedClassrooms} kelas dan mata pelajaran ke tahun ajaran baru.`);
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  function openNewClassModal() {
    setEditingClass(null);
    const activeYr = years.find((y) => y.isActive) || years[0];
    setCForm({
      name: "",
      gradeLevel: 1,
      academicYearId: activeYr ? String(activeYr.id) : "",
      homeroomTeacherId: "",
    });
    setClassModal(true);
  }

  function openEditClassModal(c: ClassroomRow) {
    setEditingClass(c);
    setCForm({
      name: c.name,
      gradeLevel: c.gradeLevel,
      academicYearId: String(c.academicYear.id),
      homeroomTeacherId: c.homeroomTeacher ? String(c.homeroomTeacher.id) : "",
    });
    setClassModal(true);
  }

  async function handleSaveClassroom(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const url = editingClass ? `/api/master/classrooms/${editingClass.id}` : "/api/master/classrooms";
      const method = editingClass ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cForm.name,
          gradeLevel: Number(cForm.gradeLevel),
          academicYearId: Number(cForm.academicYearId || years[0]?.id),
          homeroomTeacherId: cForm.homeroomTeacherId ? Number(cForm.homeroomTeacherId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan kelas.");
        return;
      }
      setClassModal(false);
      showToast(editingClass ? "Data kelas diperbarui." : "Kelas baru ditambahkan.");
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateStudent(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/master/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sForm,
          classroomId: Number(sForm.classroomId || classrooms[0]?.id),
          parentId: Number(sForm.parentId || parents[0]?.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambahkan siswa.");
        return;
      }
      setStudentModal(false);
      setSForm({ nisn: "", name: "", birthDate: "2019-05-01", gender: "L", classroomId: "", parentId: "" });
      showToast("Data siswa berhasil ditambahkan.");
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/master/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(uForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat akun pengguna.");
        return;
      }
      setUserModal(false);
      setUForm({ name: "", email: "", password: "", role: "GURU", phone: "", nip: "" });
      showToast("Akun pengguna baru berhasil dibuat.");
      loadAll();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleUser(u: UserRow) {
    const res = await fetch(`/api/master/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal mengubah status akun.");
      return;
    }
    showToast(`Status akun ${u.name} diperbarui.`);
    loadAll();
  }

  async function handleDeleteStudent(id: number, name: string) {
    if (!confirm(`Hapus profil siswa ${name}?`)) return;
    const res = await fetch(`/api/master/students/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Siswa dihapus.");
      loadAll();
    }
  }

  async function handleDeleteClassroom(id: number, name: string) {
    if (!confirm(`Hapus kelas ${name}?`)) return;
    const res = await fetch(`/api/master/classrooms/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus kelas.");
      return;
    }
    showToast("Kelas dihapus.");
    loadAll();
  }

  const q = search.toLowerCase().trim();
  const filteredStudents = students.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.nisn.includes(q) ||
      s.classroom.name.toLowerCase().includes(q) ||
      s.parent.name.toLowerCase().includes(q)
  );
  const filteredUsers = users.filter(
    (u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
  );

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: "school", label: "Profil Sekolah", icon: <Building2 className="h-4 w-4" aria-hidden="true" /> },
    { key: "years", label: "Tahun Ajaran", icon: <CalendarRange className="h-4 w-4" aria-hidden="true" />, count: years.length },
    { key: "users", label: "Akun Pengguna", icon: <UserCog className="h-4 w-4" aria-hidden="true" />, count: users.length },
    { key: "classrooms", label: "Kelas", icon: <Users className="h-4 w-4" aria-hidden="true" />, count: classrooms.length },
    { key: "students", label: "Siswa", icon: <GraduationCap className="h-4 w-4" aria-hidden="true" />, count: students.length },
    { key: "account", label: "Akun Saya", icon: <KeyRound className="h-4 w-4" aria-hidden="true" /> },
  ];

  return (
    <div className="space-y-6">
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

      {/* Horizontal Scrollable Editorial Hairline Tab Strip */}
      <div className="w-full overflow-x-auto border-b border-rule" style={{ scrollbarWidth: "none" }}>
        <div className="inline-flex items-center gap-6 min-w-max" role="tablist" aria-label="Menu Data Induk">
          {tabs.map((t) => {
            const isActive = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setTab(t.key);
                  setSearch("");
                }}
                className={`inline-flex items-center gap-2 pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? "border-accent text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-pill num ${
                      isActive ? "bg-accent text-accent-ink" : "bg-paper-3 text-ink-2"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <PageSkeleton variant="table" label="Memuat data induk sekolah" />
      ) : (
        <>
          {/* TAB PROFIL SEKOLAH (TANPA NPSN & TANPA KKM SEKOLAH) */}
          {tab === "school" && school && (
            <section className="rounded-card bg-paper-2 border border-rule p-6 sm:p-8 max-w-2xl space-y-6">
              <div className="pb-4 border-b border-rule">
                <h2 className="font-display text-xl font-bold text-ink">Profil Sekolah</h2>
                <p className="text-sm text-muted mt-1">
                  Atur nama sekolah, kontak, dan alamat. Pengaturan KKM dikelola khusus per mata pelajaran oleh masing-masing wali kelas.
                </p>
              </div>
              <form onSubmit={handleSaveSchool} className="space-y-4">
                <div>
                  <label htmlFor="sch-name" className="block text-sm font-semibold text-ink mb-1.5">
                    Nama Sekolah
                  </label>
                  <input
                    id="sch-name"
                    type="text"
                    required
                    value={schoolForm.name}
                    onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                    placeholder="Masukkan nama sekolah Anda"
                    className="sigap-input"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="sch-phone" className="block text-sm font-semibold text-ink mb-1.5">
                      Nomor Telepon
                    </label>
                    <input
                      id="sch-phone"
                      type="text"
                      value={schoolForm.phone}
                      onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                      placeholder="(021) 555-0100"
                      className="sigap-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="sch-email" className="block text-sm font-semibold text-ink mb-1.5">
                      Email Resmi Sekolah
                    </label>
                    <input
                      id="sch-email"
                      type="email"
                      value={schoolForm.email}
                      onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
                      placeholder="info@sekolah.sch.id"
                      className="sigap-input"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="sch-address" className="block text-sm font-semibold text-ink mb-1.5">
                    Alamat Sekolah
                  </label>
                  <textarea
                    id="sch-address"
                    rows={3}
                    value={schoolForm.address}
                    onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                    placeholder="Alamat lengkap sekolah…"
                    className="sigap-input py-2.5"
                  />
                </div>
                <div className="pt-2">
                  <button type="submit" disabled={submitting} className="sigap-btn-primary">
                    {submitting ? "Menyimpan…" : "Simpan Profil Sekolah"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* TAB TAHUN AJARAN */}
          {tab === "years" && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Tahun Ajaran & Pergantian Semester
                  </h2>
                  <p className="text-sm text-muted">
                    Edit periode tahun ajaran, aktifkan semester baru, atau salin struktur kelas dan mapel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewYearModal}
                  className="sigap-btn-primary shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Tahun Ajaran
                </button>
              </div>
              {years.length === 0 ? (
                <div className="rounded-card bg-paper-2 border border-rule p-10 text-center text-sm text-muted">
                  Belum ada tahun ajaran. Klik Tambah Tahun Ajaran untuk memulai.
                </div>
              ) : (
                <div className="divide-y divide-rule bg-paper-2 border border-rule rounded-card">
                  {years.map((y) => (
                    <div
                      key={y.id}
                      className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-paper/60 transition-colors"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-ink">
                            {y.name}, Semester {y.semester}
                          </span>
                          {y.isActive && (
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-success-soft text-success border border-success-border">
                              Aktif Berjalan
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-1">
                          Periode: {formatDateID(y.startDate)} s.d. {formatDateID(y.endDate)} ({y._count.classrooms} rombongan kelas)
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {!y.isActive && (
                          <button
                            type="button"
                            onClick={() => handleActivateYear(y.id)}
                            className="sigap-btn-secondary min-h-[34px] px-3 text-xs text-success border-success-border"
                          >
                            Aktifkan
                          </button>
                        )}
                        {years.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCloneModal(y);
                              const other = years.find((o) => o.id !== y.id);
                              setCloneSourceYearId(other ? String(other.id) : "");
                            }}
                            className="sigap-btn-secondary min-h-[34px] px-3 text-xs"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Salin Kelas
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditYearModal(y)}
                          className="sigap-btn-secondary min-h-[34px] px-3 text-xs text-accent border-accent-border"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteYear(y)}
                          aria-label={`Hapus tahun ajaran ${y.name}`}
                          className="h-9 w-9 rounded-control text-error hover:bg-error-soft flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB AKUN PENGGUNA */}
          {tab === "users" && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau email pengguna…"
                    aria-label="Cari akun pengguna"
                    className="sigap-input pl-9"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setUserModal(true)}
                  className="sigap-btn-primary shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Buat Akun Baru
                </button>
              </div>
              <div className="overflow-x-auto bg-paper-2 border border-rule rounded-card">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-rule text-xs font-semibold text-muted">
                      <th className="px-5 py-3.5 whitespace-nowrap">Nama & email</th>
                      <th className="px-5 py-3.5 whitespace-nowrap">Peran</th>
                      <th className="px-5 py-3.5 whitespace-nowrap">Kontak / NIP</th>
                      <th className="px-5 py-3.5 text-center whitespace-nowrap">Status</th>
                      <th className="px-5 py-3.5 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule text-sm">
                    {filteredUsers.map((u) => {
                      const rm = ROLE_META[u.role];
                      return (
                        <tr key={u.id} className="hover:bg-paper/60 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-ink">{u.name}</div>
                            <div className="text-xs text-muted">{u.email}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${rm.badgeClass}`}>
                              {rm.label}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-ink-2">
                            <div>{u.phone || "-"}</div>
                            {u.nip && <div className="text-muted">NIP: {u.nip}</div>}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-pill border ${
                                u.isActive
                                  ? "bg-success-soft text-success border-success-border"
                                  : "bg-paper-3 text-muted border-rule"
                              }`}
                            >
                              {u.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleUser(u)}
                              className="sigap-btn-secondary min-h-[34px] px-3 text-xs"
                            >
                              {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB KELAS (TANPA KKM DEFAULT KELAS) */}
          {tab === "classrooms" && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">Daftar Rombongan Kelas</h2>
                  <p className="text-sm text-muted">
                    Mata pelajaran dan KKM masing-masing mapel diatur langsung oleh Wali Kelas pada menu Nilai & Mapel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewClassModal}
                  disabled={years.length === 0}
                  className="sigap-btn-primary shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Kelas
                </button>
              </div>
              {classrooms.length === 0 ? (
                <div className="rounded-card bg-paper-2 border border-rule p-10 text-center text-sm text-muted">
                  {years.length === 0
                    ? "Tambahkan Tahun Ajaran terlebih dahulu sebelum membuat kelas."
                    : "Belum ada kelas terdaftar."}
                </div>
              ) : (
                <div className="overflow-x-auto bg-paper-2 border border-rule rounded-card">
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="border-b border-rule text-xs font-semibold text-muted">
                        <th className="px-5 py-3.5 whitespace-nowrap">Kelas</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Tahun ajaran</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Wali kelas</th>
                        <th className="px-5 py-3.5 text-center whitespace-nowrap">Siswa</th>
                        <th className="px-5 py-3.5 text-right whitespace-nowrap">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule text-sm">
                      {classrooms.map((c) => (
                        <tr key={c.id} className="hover:bg-paper/60 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-ink">{c.name}</div>
                            <div className="text-xs text-muted">Tingkat {c.gradeLevel} SD</div>
                          </td>
                          <td className="px-5 py-3.5 text-ink-2">
                            {c.academicYear.name} ({c.academicYear.semester})
                          </td>
                          <td className="px-5 py-3.5 text-ink">
                            {c.homeroomTeacher?.name ?? (
                              <span className="text-warn text-xs font-semibold">Belum ditentukan</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold num">{c._count.students}</td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditClassModal(c)}
                                aria-label={`Edit ${c.name}`}
                                className="h-9 w-9 rounded-control text-ink-2 hover:bg-paper-3 hover:text-accent flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteClassroom(c.id, c.name)}
                                aria-label={`Hapus ${c.name}`}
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

          {/* TAB SISWA */}
          {tab === "students" && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama siswa, NISN, kelas, atau orang tua…"
                    aria-label="Cari data siswa"
                    className="sigap-input pl-9"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setStudentModal(true)}
                  disabled={classrooms.length === 0 || parents.length === 0}
                  className="sigap-btn-primary shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Siswa
                </button>
              </div>
              {filteredStudents.length === 0 ? (
                <div className="rounded-card bg-paper-2 border border-rule p-10 text-center text-sm text-muted">
                  {classrooms.length === 0 || parents.length === 0
                    ? "Pastikan sudah membuat minimal 1 Kelas dan 1 Akun Orang Tua terlebih dahulu."
                    : "Belum ada data siswa."}
                </div>
              ) : (
                <div className="overflow-x-auto bg-paper-2 border border-rule rounded-card">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-rule text-xs font-semibold text-muted">
                        <th className="px-5 py-3.5 whitespace-nowrap">NISN & nama siswa</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Usia & tgl lahir</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Kelas</th>
                        <th className="px-5 py-3.5 whitespace-nowrap">Orang tua / wali</th>
                        <th className="px-5 py-3.5 text-center whitespace-nowrap">Jurnal</th>
                        <th className="px-5 py-3.5 text-right whitespace-nowrap">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule text-sm">
                      {filteredStudents.map((s) => (
                        <tr key={s.id} className="hover:bg-paper/60 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-ink">{s.name}</div>
                            <div className="text-xs text-muted">
                              NISN {s.nisn}, {s.gender === "L" ? "Laki-laki" : "Perempuan"}
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="font-semibold text-accent num">{s.age} tahun</span>
                            <div className="text-xs text-muted">{formatDateID(s.birthDate)}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-paper-3 text-ink">
                              {s.classroom.name}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-ink">{s.parent.name}</div>
                            <div className="text-xs text-muted">{s.parent.email}</div>
                          </td>
                          <td className="px-5 py-3.5 text-center font-semibold text-ink-2 num">
                            {s._count.journals}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s.id, s.name)}
                              aria-label={`Hapus siswa ${s.name}`}
                              className="h-9 w-9 rounded-control text-error hover:bg-error-soft inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* TAB AKUN SAYA (AUTO-SYNC NAMA & EMAIL INSTAN) */}
          {tab === "account" && (
            <section className="rounded-card bg-paper-2 border border-rule p-6 sm:p-8 max-w-xl space-y-6">
              <div className="pb-4 border-b border-rule">
                <h2 className="font-display text-xl font-bold text-ink">
                  Pengaturan Akun Administrator
                </h2>
                <p className="text-sm text-muted mt-1">
                  Perubahan nama dan email akan langsung diperbarui otomatis di seluruh tampilan portal.
                </p>
              </div>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label htmlFor="acc-name" className="block text-sm font-semibold text-ink mb-1.5">
                    Nama Lengkap
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="sigap-input"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="acc-email" className="block text-sm font-semibold text-ink mb-1.5">
                      Email Login
                    </label>
                    <input
                      id="acc-email"
                      type="email"
                      required
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="sigap-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="acc-phone" className="block text-sm font-semibold text-ink mb-1.5">
                      No. HP
                    </label>
                    <input
                      id="acc-phone"
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="sigap-input"
                    />
                  </div>
                </div>
                <div className="pt-4 border-t border-rule space-y-3">
                  <p className="text-sm font-bold text-ink">Ganti Kata Sandi (Opsional)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="acc-cur-pw" className="block text-xs font-semibold text-ink-2 mb-1.5">
                        Kata Sandi Saat Ini
                      </label>
                      <input
                        id="acc-cur-pw"
                        type="password"
                        value={profileForm.currentPassword}
                        onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                        className="sigap-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="acc-new-pw" className="block text-xs font-semibold text-ink-2 mb-1.5">
                        Kata Sandi Baru
                      </label>
                      <input
                        id="acc-new-pw"
                        type="password"
                        minLength={6}
                        value={profileForm.newPassword}
                        onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                        className="sigap-input"
                      />
                    </div>
                  </div>
                </div>
                <div className="pt-2">
                  <button type="submit" disabled={submitting} className="sigap-btn-primary">
                    {submitting ? "Menyimpan…" : "Simpan Perubahan Akun"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </>
      )}

      {/* MODAL TAMBAH / EDIT TAHUN AJARAN */}
      <AnimatedModal open={yearModal} onClose={() => setYearModal(false)} maxWidthClass="max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            {editingYear ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran Baru"}
          </h3>
          <button
            type="button"
            onClick={() => setYearModal(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSaveYear} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="yr-name" className="block text-sm font-semibold text-ink mb-1">Tahun Ajaran</label>
              <input
                id="yr-name"
                type="text"
                required
                value={yForm.name}
                onChange={(e) => setYForm({ ...yForm, name: e.target.value })}
                placeholder="2026/2027"
                className="sigap-input"
              />
            </div>
            <div>
              <label htmlFor="yr-sem" className="block text-sm font-semibold text-ink mb-1">Semester</label>
              <select
                id="yr-sem"
                value={yForm.semester}
                onChange={(e) => setYForm({ ...yForm, semester: e.target.value as Semester })}
                className="sigap-input"
              >
                <option value="GANJIL">Ganjil</option>
                <option value="GENAP">Genap</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="yr-start" className="block text-sm font-semibold text-ink mb-1">Tanggal Mulai</label>
              <input
                id="yr-start"
                type="date"
                required
                value={yForm.startDate}
                onChange={(e) => setYForm({ ...yForm, startDate: e.target.value })}
                className="sigap-input"
              />
            </div>
            <div>
              <label htmlFor="yr-end" className="block text-sm font-semibold text-ink mb-1">Tanggal Selesai</label>
              <input
                id="yr-end"
                type="date"
                required
                value={yForm.endDate}
                onChange={(e) => setYForm({ ...yForm, endDate: e.target.value })}
                className="sigap-input"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-2 cursor-pointer">
            <input
              type="checkbox"
              checked={yForm.isActive}
              onChange={(e) => setYForm({ ...yForm, isActive: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
            Jadikan tahun ajaran aktif berjalan
          </label>
          <div className="flex justify-end gap-2 pt-2 border-t border-rule">
            <button type="button" onClick={() => setYearModal(false)} className="sigap-btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              Simpan
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* MODAL SALIN KELAS */}
      <AnimatedModal open={Boolean(cloneModal)} onClose={() => setCloneModal(null)} maxWidthClass="max-w-md">
        {cloneModal && (
          <>
            <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
              <h3 className="font-display text-lg font-bold text-ink">Salin Struktur Kelas & Mapel</h3>
              <button
                type="button"
                onClick={() => setCloneModal(null)}
                aria-label="Tutup dialog"
                className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCloneClasses} className="p-6 space-y-4">
              <p className="text-sm text-ink-2">
                Salin daftar kelas, wali kelas, dan mata pelajaran ke tahun ajaran tujuan:{" "}
                <strong className="text-ink">{cloneModal.name} ({cloneModal.semester})</strong>.
              </p>
              <div>
                <label htmlFor="clone-src" className="block text-sm font-semibold text-ink mb-1">
                  Salin dari Tahun Ajaran Sumber
                </label>
                <select
                  id="clone-src"
                  required
                  value={cloneSourceYearId}
                  onChange={(e) => setCloneSourceYearId(e.target.value)}
                  className="sigap-input"
                >
                  {years
                    .filter((y) => y.id !== cloneModal.id)
                    .map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name} ({y.semester}), {y._count.classrooms} kelas
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                <button type="button" onClick={() => setCloneModal(null)} className="sigap-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="sigap-btn-primary">
                  {submitting ? "Menyalin…" : "Salin Sekarang"}
                </button>
              </div>
            </form>
          </>
        )}
      </AnimatedModal>

      {/* MODAL TAMBAH / EDIT KELAS (TANPA INPUT KKM KELAS) */}
      <AnimatedModal open={classModal} onClose={() => setClassModal(false)} maxWidthClass="max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">
            {editingClass ? "Edit Rombongan Kelas" : "Tambah Rombongan Kelas"}
          </h3>
          <button
            type="button"
            onClick={() => setClassModal(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSaveClassroom} className="p-6 space-y-4">
          <div>
            <label htmlFor="cls-name" className="block text-sm font-semibold text-ink mb-1">Nama Kelas</label>
            <input
              id="cls-name"
              type="text"
              required
              value={cForm.name}
              onChange={(e) => setCForm({ ...cForm, name: e.target.value })}
              placeholder="Contoh: Kelas 1A"
              className="sigap-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cls-grade" className="block text-sm font-semibold text-ink mb-1">Tingkat SD (1 s.d. 6)</label>
              <select
                id="cls-grade"
                value={cForm.gradeLevel}
                onChange={(e) => setCForm({ ...cForm, gradeLevel: Number(e.target.value) })}
                className="sigap-input"
              >
                {[1, 2, 3, 4, 5, 6].map((g) => (
                  <option key={g} value={g}>
                    Kelas {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cls-year" className="block text-sm font-semibold text-ink mb-1">Tahun Ajaran</label>
              <select
                id="cls-year"
                value={cForm.academicYearId || years[0]?.id || ""}
                onChange={(e) => setCForm({ ...cForm, academicYearId: e.target.value })}
                className="sigap-input"
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name} ({y.semester})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="cls-teacher" className="block text-sm font-semibold text-ink mb-1">Wali Kelas</label>
            <select
              id="cls-teacher"
              value={cForm.homeroomTeacherId}
              onChange={(e) => setCForm({ ...cForm, homeroomTeacherId: e.target.value })}
              className="sigap-input"
            >
              <option value="">Pilih Wali Kelas (Opsional)</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-rule">
            <button type="button" onClick={() => setClassModal(false)} className="sigap-btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              Simpan Kelas
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* MODAL BUAT AKUN PENGGUNA */}
      <AnimatedModal open={userModal} onClose={() => setUserModal(false)} maxWidthClass="max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">Buat Akun Pengguna Baru</h3>
          <button
            type="button"
            onClick={() => setUserModal(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleCreateUser} className="p-6 space-y-4">
          <div>
            <label htmlFor="u-role" className="block text-sm font-semibold text-ink mb-1">Peran Pengguna</label>
            <select
              id="u-role"
              value={uForm.role}
              onChange={(e) => setUForm({ ...uForm, role: e.target.value as Role })}
              className="sigap-input"
            >
              <option value="GURU">Guru / Wali Kelas</option>
              <option value="ORANG_TUA">Orang Tua Siswa</option>
              <option value="KEPALA_SEKOLAH">Kepala Sekolah</option>
              <option value="ADMIN_SEKOLAH">Admin Sekolah</option>
            </select>
          </div>
          <div>
            <label htmlFor="u-name" className="block text-sm font-semibold text-ink mb-1">Nama Lengkap</label>
            <input
              id="u-name"
              type="text"
              required
              value={uForm.name}
              onChange={(e) => setUForm({ ...uForm, name: e.target.value })}
              className="sigap-input"
            />
          </div>
          <div>
            <label htmlFor="u-email" className="block text-sm font-semibold text-ink mb-1">Alamat Email</label>
            <input
              id="u-email"
              type="email"
              required
              value={uForm.email}
              onChange={(e) => setUForm({ ...uForm, email: e.target.value })}
              className="sigap-input"
            />
          </div>
          <div>
            <label htmlFor="u-pass" className="block text-sm font-semibold text-ink mb-1">
              Kata Sandi Awal (min. 6 karakter)
            </label>
            <input
              id="u-pass"
              type="password"
              required
              minLength={6}
              value={uForm.password}
              onChange={(e) => setUForm({ ...uForm, password: e.target.value })}
              className="sigap-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="u-phone" className="block text-sm font-semibold text-ink mb-1">No. HP</label>
              <input
                id="u-phone"
                type="text"
                value={uForm.phone}
                onChange={(e) => setUForm({ ...uForm, phone: e.target.value })}
                className="sigap-input"
              />
            </div>
            <div>
              <label htmlFor="u-nip" className="block text-sm font-semibold text-ink mb-1">NIP (Opsional)</label>
              <input
                id="u-nip"
                type="text"
                value={uForm.nip}
                onChange={(e) => setUForm({ ...uForm, nip: e.target.value })}
                className="sigap-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-rule">
            <button type="button" onClick={() => setUserModal(false)} className="sigap-btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              Buat Akun
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* MODAL TAMBAH SISWA */}
      <AnimatedModal open={studentModal} onClose={() => setStudentModal(false)} maxWidthClass="max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule">
          <h3 className="font-display text-lg font-bold text-ink">Tambah Profil Siswa</h3>
          <button
            type="button"
            onClick={() => setStudentModal(false)}
            aria-label="Tutup dialog"
            className="h-9 w-9 rounded-control text-muted hover:text-ink hover:bg-paper-3 flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleCreateStudent} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="stu-nisn" className="block text-sm font-semibold text-ink mb-1">NISN</label>
              <input
                id="stu-nisn"
                type="text"
                required
                value={sForm.nisn}
                onChange={(e) => setSForm({ ...sForm, nisn: e.target.value })}
                className="sigap-input"
              />
            </div>
            <div>
              <label htmlFor="stu-gender" className="block text-sm font-semibold text-ink mb-1">Jenis Kelamin</label>
              <select
                id="stu-gender"
                value={sForm.gender}
                onChange={(e) => setSForm({ ...sForm, gender: e.target.value as Gender })}
                className="sigap-input"
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="stu-name" className="block text-sm font-semibold text-ink mb-1">Nama Lengkap Siswa</label>
            <input
              id="stu-name"
              type="text"
              required
              value={sForm.name}
              onChange={(e) => setSForm({ ...sForm, name: e.target.value })}
              className="sigap-input"
            />
          </div>
          <div>
            <label htmlFor="stu-birth" className="block text-sm font-semibold text-ink mb-1">Tanggal Lahir</label>
            <input
              id="stu-birth"
              type="date"
              required
              value={sForm.birthDate}
              onChange={(e) => setSForm({ ...sForm, birthDate: e.target.value })}
              className="sigap-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="stu-class" className="block text-sm font-semibold text-ink mb-1">Kelas</label>
              <select
                id="stu-class"
                required
                value={sForm.classroomId || classrooms[0]?.id || ""}
                onChange={(e) => setSForm({ ...sForm, classroomId: e.target.value })}
                className="sigap-input"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Tingkat {c.gradeLevel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stu-parent" className="block text-sm font-semibold text-ink mb-1">Akun Orang Tua</label>
              <select
                id="stu-parent"
                required
                value={sForm.parentId || parents[0]?.id || ""}
                onChange={(e) => setSForm({ ...sForm, parentId: e.target.value })}
                className="sigap-input"
              >
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-rule">
            <button type="button" onClick={() => setStudentModal(false)} className="sigap-btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={submitting} className="sigap-btn-primary">
              Simpan Siswa
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
