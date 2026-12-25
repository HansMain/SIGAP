import { Router } from "express";
import { z } from "zod";
import { Gender, Role, Semester } from "@prisma/client";
import { prisma } from "../config/prisma";
import { hashPassword, requireAuth, type AuthRequest } from "../middleware/auth";
import { calculateAge } from "../engine/rule-engine";

const router = Router();

// ==================== BUNDLE DATA INDUK (1 ROUND-TRIP UNTUK iOS) ====================
router.get("/bundle", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const [students, classrooms, users, academicYears, school] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId: user.schoolId },
      orderBy: [{ classroom: { gradeLevel: "asc" } }, { name: "asc" }],
      include: {
        classroom: {
          select: {
            id: true,
            name: true,
            gradeLevel: true,
            homeroomTeacher: { select: { id: true, name: true } },
          },
        },
        parent: { select: { id: true, name: true, email: true, phone: true } },
        _count: { select: { journals: true } },
      },
    }),
    prisma.classroom.findMany({
      where: { schoolId: user.schoolId },
      orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
      include: {
        academicYear: { select: { id: true, name: true, semester: true, isActive: true } },
        homeroomTeacher: { select: { id: true, name: true, email: true, nip: true } },
        _count: { select: { students: true, subjects: true } },
      },
    }),
    prisma.user.findMany({
      where: { schoolId: user.schoolId },
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        nip: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { children: true, homeroomClasses: true } },
      },
    }),
    prisma.academicYear.findMany({
      where: { schoolId: user.schoolId },
      orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      include: { _count: { select: { classrooms: true } } },
    }),
    prisma.school.findUnique({ where: { id: user.schoolId } }),
  ]);

  res.json({
    students: students.map((s) => ({ ...s, age: calculateAge(s.birthDate) })),
    classrooms,
    users,
    academicYears,
    school,
    user,
  });
});

// ==================== PROFIL SEKOLAH (SRS-NFR05) ====================
const schoolUpdateSchema = z.object({
  name: z.string().trim().min(3, "Nama sekolah minimal 3 karakter.").max(150),
  npsn: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email("Format email sekolah tidak valid.").optional().or(z.literal("")).nullable(),
  defaultKkm: z.coerce.number().int().min(1).max(100).optional(),
});

router.get("/school", requireAuth(), async (req: AuthRequest, res) => {
  const school = await prisma.school.findUnique({ where: { id: req.user!.schoolId } });
  res.json({ school });
});

router.patch("/school", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const parsed = schoolUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data sekolah tidak valid." });
      return;
    }
    const updated = await prisma.school.update({
      where: { id: req.user!.schoolId },
      data: {
        name: parsed.data.name,
        npsn: parsed.data.npsn || null,
        address: parsed.data.address || null,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        ...(parsed.data.defaultKkm !== undefined ? { defaultKkm: parsed.data.defaultKkm } : {}),
      },
    });
    res.json({ school: updated });
  } catch (error) {
    console.error("Update school error:", error);
    res.status(500).json({ error: "Gagal memperbarui profil sekolah." });
  }
});

// ==================== TAHUN AJARAN ====================
const yearCreateSchema = z.object({
  name: z.string().trim().min(4, "Format tahun ajaran misal 2026/2027.").max(30),
  semester: z.nativeEnum(Semester),
  startDate: z.string().min(1, "Tanggal mulai wajib diisi."),
  endDate: z.string().min(1, "Tanggal selesai wajib diisi."),
  isActive: z.boolean().optional(),
});

const yearPatchSchema = z.object({
  name: z.string().trim().min(4).max(30).optional(),
  semester: z.nativeEnum(Semester).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isActive: z.boolean().optional(),
});

router.get(
  "/academic-years",
  requireAuth(["ADMIN_SEKOLAH", "GURU", "KEPALA_SEKOLAH"]),
  async (req: AuthRequest, res) => {
    const academicYears = await prisma.academicYear.findMany({
      where: { schoolId: req.user!.schoolId },
      orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      include: { _count: { select: { classrooms: true } } },
    });
    res.json({ academicYears });
  }
);

router.post("/academic-years", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const parsed = yearCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data tahun ajaran tidak valid." });
      return;
    }
    const startDate = new Date(parsed.data.startDate);
    const endDate = new Date(parsed.data.endDate);
    if (endDate <= startDate) {
      res.status(400).json({ error: "Tanggal selesai harus lebih besar dari tanggal mulai." });
      return;
    }
    if (parsed.data.isActive) {
      await prisma.academicYear.updateMany({
        where: { schoolId: req.user!.schoolId },
        data: { isActive: false },
      });
    }
    const created = await prisma.academicYear.create({
      data: {
        schoolId: req.user!.schoolId,
        name: parsed.data.name,
        semester: parsed.data.semester,
        startDate,
        endDate,
        isActive: parsed.data.isActive ?? false,
      },
    });
    res.status(201).json({ academicYear: created });
  } catch (error) {
    console.error("Create academic year error:", error);
    res.status(400).json({ error: "Tahun ajaran dan semester tersebut mungkin sudah terdaftar." });
  }
});

router.patch("/academic-years/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const yearId = Number(req.params.id);
  if (!Number.isInteger(yearId)) {
    res.status(400).json({ error: "ID tahun ajaran tidak valid." });
    return;
  }
  const parsed = yearPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Input tidak valid." });
    return;
  }
  const existing = await prisma.academicYear.findFirst({
    where: { id: yearId, schoolId: req.user!.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Tahun ajaran tidak ditemukan." });
    return;
  }
  if (parsed.data.isActive) {
    await prisma.academicYear.updateMany({
      where: { schoolId: req.user!.schoolId, id: { not: yearId } },
      data: { isActive: false },
    });
  }
  const updated = await prisma.academicYear.update({
    where: { id: yearId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.semester ? { semester: parsed.data.semester } : {}),
      ...(parsed.data.startDate ? { startDate: new Date(parsed.data.startDate) } : {}),
      ...(parsed.data.endDate ? { endDate: new Date(parsed.data.endDate) } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    },
  });
  res.json({ academicYear: updated });
});

router.delete("/academic-years/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const yearId = Number(req.params.id);
  if (!Number.isInteger(yearId)) {
    res.status(400).json({ error: "ID tidak valid." });
    return;
  }
  const existing = await prisma.academicYear.findFirst({
    where: { id: yearId, schoolId: req.user!.schoolId },
    include: { _count: { select: { classrooms: true } } },
  });
  if (!existing) {
    res.status(404).json({ error: "Tahun ajaran tidak ditemukan." });
    return;
  }
  if (existing._count.classrooms > 0) {
    res.status(400).json({ error: "Tahun ajaran tidak dapat dihapus karena masih memiliki data kelas." });
    return;
  }
  await prisma.academicYear.delete({ where: { id: yearId } });
  res.json({ success: true });
});

router.post(
  "/academic-years/:id/clone-classes",
  requireAuth(["ADMIN_SEKOLAH"]),
  async (req: AuthRequest, res) => {
    const targetYearId = Number(req.params.id);
    const sourceYearId = Number(req.body?.sourceYearId);
    if (!Number.isInteger(targetYearId) || !Number.isInteger(sourceYearId) || targetYearId === sourceYearId) {
      res.status(400).json({ error: "Tahun ajaran sumber dan tujuan tidak valid." });
      return;
    }

    const [sourceYear, targetYear] = await Promise.all([
      prisma.academicYear.findFirst({ where: { id: sourceYearId, schoolId: req.user!.schoolId } }),
      prisma.academicYear.findFirst({ where: { id: targetYearId, schoolId: req.user!.schoolId } }),
    ]);
    if (!sourceYear || !targetYear) {
      res.status(404).json({ error: "Tahun ajaran tidak ditemukan." });
      return;
    }

    const sourceClasses = await prisma.classroom.findMany({
      where: { academicYearId: sourceYearId, schoolId: req.user!.schoolId },
      include: { subjects: true },
    });

    let createdCount = 0;
    for (const cls of sourceClasses) {
      const exists = await prisma.classroom.findFirst({
        where: { academicYearId: targetYearId, schoolId: req.user!.schoolId, name: cls.name },
      });
      if (exists) continue;
      const newCls = await prisma.classroom.create({
        data: {
          schoolId: req.user!.schoolId,
          academicYearId: targetYearId,
          name: cls.name,
          gradeLevel: cls.gradeLevel,
          kkmDefault: cls.kkmDefault,
          homeroomTeacherId: cls.homeroomTeacherId,
        },
      });
      if (cls.subjects.length > 0) {
        await prisma.classroomSubject.createMany({
          data: cls.subjects.map((sub) => ({
            schoolId: req.user!.schoolId,
            classroomId: newCls.id,
            name: sub.name,
            kkm: sub.kkm,
            description: sub.description,
            createdById: req.user!.id,
          })),
        });
      }
      createdCount++;
    }

    res.status(201).json({ clonedClassrooms: createdCount });
  }
);

// ==================== KELAS ====================
const createClassroomSchema = z.object({
  name: z.string().trim().min(2, "Nama kelas wajib diisi (misal: Kelas 1A).").max(50),
  gradeLevel: z.coerce.number().int().min(1).max(6),
  academicYearId: z.coerce.number().int().positive("Tahun ajaran wajib dipilih."),
  kkmDefault: z.coerce.number().int().min(1).max(100).optional(),
  homeroomTeacherId: z.coerce.number().int().positive().nullable().optional(),
});

const patchClassroomSchema = z.object({
  name: z.string().trim().min(2).max(50).optional(),
  gradeLevel: z.coerce.number().int().min(1).max(6).optional(),
  academicYearId: z.coerce.number().int().positive().optional(),
  kkmDefault: z.coerce.number().int().min(1).max(100).optional(),
  homeroomTeacherId: z.coerce.number().int().positive().nullable().optional(),
});

router.get("/classrooms", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;
  const whereClause =
    user.role === "GURU"
      ? { schoolId: user.schoolId, homeroomTeacherId: user.id }
      : { schoolId: user.schoolId };

  const classrooms = await prisma.classroom.findMany({
    where: whereClause,
    orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
    include: {
      academicYear: { select: { id: true, name: true, semester: true, isActive: true } },
      homeroomTeacher: { select: { id: true, name: true, email: true, nip: true } },
      _count: { select: { students: true, subjects: true } },
    },
  });
  res.json({ classrooms });
});

router.post("/classrooms", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const parsed = createClassroomSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data kelas tidak valid." });
      return;
    }
    const ay = await prisma.academicYear.findFirst({
      where: { id: parsed.data.academicYearId, schoolId: req.user!.schoolId },
    });
    if (!ay) {
      res.status(404).json({ error: "Tahun ajaran tidak ditemukan." });
      return;
    }
    if (parsed.data.homeroomTeacherId) {
      const teacher = await prisma.user.findFirst({
        where: { id: parsed.data.homeroomTeacherId, schoolId: req.user!.schoolId, role: "GURU" },
      });
      if (!teacher) {
        res.status(400).json({ error: "Wali kelas harus merupakan akun dengan peran Guru." });
        return;
      }
    }
    const classroom = await prisma.classroom.create({
      data: {
        schoolId: req.user!.schoolId,
        academicYearId: parsed.data.academicYearId,
        name: parsed.data.name,
        gradeLevel: parsed.data.gradeLevel,
        kkmDefault: parsed.data.kkmDefault ?? req.user!.school.defaultKkm ?? 75,
        homeroomTeacherId: parsed.data.homeroomTeacherId ?? null,
      },
      include: {
        academicYear: { select: { id: true, name: true, semester: true } },
        homeroomTeacher: { select: { id: true, name: true, email: true } },
        _count: { select: { students: true, subjects: true } },
      },
    });
    res.status(201).json({ classroom });
  } catch (error) {
    console.error("Create classroom error:", error);
    res.status(500).json({ error: "Gagal menambahkan kelas." });
  }
});

router.patch("/classrooms/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const classroomId = Number(req.params.id);
  if (!Number.isInteger(classroomId)) {
    res.status(400).json({ error: "ID kelas tidak valid." });
    return;
  }
  const parsed = patchClassroomSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data pembaruan kelas tidak valid." });
    return;
  }
  const existing = await prisma.classroom.findFirst({
    where: { id: classroomId, schoolId: req.user!.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Kelas tidak ditemukan." });
    return;
  }
  const updated = await prisma.classroom.update({
    where: { id: classroomId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.gradeLevel !== undefined ? { gradeLevel: parsed.data.gradeLevel } : {}),
      ...(parsed.data.academicYearId !== undefined ? { academicYearId: parsed.data.academicYearId } : {}),
      ...(parsed.data.kkmDefault !== undefined ? { kkmDefault: parsed.data.kkmDefault } : {}),
      ...(parsed.data.homeroomTeacherId !== undefined
        ? { homeroomTeacherId: parsed.data.homeroomTeacherId }
        : {}),
    },
    include: {
      academicYear: { select: { id: true, name: true, semester: true } },
      homeroomTeacher: { select: { id: true, name: true, email: true } },
      _count: { select: { students: true, subjects: true } },
    },
  });
  res.json({ classroom: updated });
});

router.delete("/classrooms/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const classroomId = Number(req.params.id);
  if (!Number.isInteger(classroomId)) {
    res.status(400).json({ error: "ID kelas tidak valid." });
    return;
  }
  const existing = await prisma.classroom.findFirst({
    where: { id: classroomId, schoolId: req.user!.schoolId },
    include: { _count: { select: { students: true } } },
  });
  if (!existing) {
    res.status(404).json({ error: "Kelas tidak ditemukan." });
    return;
  }
  if (existing._count.students > 0) {
    res.status(400).json({ error: "Kelas tidak dapat dihapus karena masih memiliki siswa terdaftar." });
    return;
  }
  await prisma.classroom.delete({ where: { id: classroomId } });
  res.json({ success: true });
});

// ==================== AKUN PENGGUNA ====================
const createUserSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(120),
  email: z.string().trim().email("Format email tidak valid.").max(150),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(100),
  role: z.nativeEnum(Role),
  phone: z.string().trim().max(30).optional().nullable(),
  nip: z.string().trim().max(40).optional().nullable(),
});

const patchUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.nativeEnum(Role).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  nip: z.string().trim().max(40).optional().nullable(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
});

router.get("/users", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const roleParam = req.query.role as Role | undefined;
  const users = await prisma.user.findMany({
    where: {
      schoolId: req.user!.schoolId,
      ...(roleParam && Object.values(Role).includes(roleParam) ? { role: roleParam } : {}),
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      nip: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      _count: { select: { children: true, homeroomClasses: true } },
    },
  });
  res.json({ users });
});

router.post("/users", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data akun tidak valid." });
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: "Email tersebut sudah terdaftar pada sistem." });
      return;
    }
    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        schoolId: req.user!.schoolId,
        name: parsed.data.name,
        email,
        passwordHash,
        role: parsed.data.role,
        phone: parsed.data.phone || null,
        nip: parsed.data.nip || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        nip: true,
        isActive: true,
        createdAt: true,
      },
    });
    res.status(201).json({ user: created });
  } catch (error) {
    console.error("Create user error:", error);
    res.status(500).json({ error: "Gagal membuat akun pengguna." });
  }
});

router.patch("/users/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId)) {
    res.status(400).json({ error: "ID pengguna tidak valid." });
    return;
  }
  const parsed = patchUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data pembaruan akun tidak valid." });
    return;
  }
  const existing = await prisma.user.findFirst({
    where: { id: userId, schoolId: req.user!.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Pengguna tidak ditemukan." });
    return;
  }
  if (userId === req.user!.id && parsed.data.isActive === false) {
    res.status(400).json({ error: "Anda tidak dapat menonaktifkan akun Anda sendiri." });
    return;
  }
  const passwordHash = parsed.data.password ? await hashPassword(parsed.data.password) : undefined;
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
      ...(parsed.data.nip !== undefined ? { nip: parsed.data.nip || null } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      ...(passwordHash ? { passwordHash } : {}),
    },
    select: { id: true, name: true, email: true, role: true, phone: true, nip: true, isActive: true },
  });
  res.json({ user: updated });
});

router.delete("/users/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId)) {
    res.status(400).json({ error: "ID pengguna tidak valid." });
    return;
  }
  if (userId === req.user!.id) {
    res.status(400).json({ error: "Anda tidak dapat menghapus akun Anda sendiri." });
    return;
  }
  const existing = await prisma.user.findFirst({
    where: { id: userId, schoolId: req.user!.schoolId },
    include: { _count: { select: { children: true, parentJournals: true, createdRules: true } } },
  });
  if (!existing) {
    res.status(404).json({ error: "Pengguna tidak ditemukan." });
    return;
  }
  if (existing._count.children > 0 || existing._count.parentJournals > 0 || existing._count.createdRules > 0) {
    res.status(400).json({
      error: "Akun masih terhubung dengan data siswa/jurnal/aturan. Nonaktifkan akun saja untuk menjaga riwayat data.",
    });
    return;
  }
  await prisma.user.delete({ where: { id: userId } });
  res.json({ success: true });
});

// ==================== SISWA ====================
const createStudentSchema = z.object({
  nisn: z.string().trim().min(5, "NISN minimal 5 digit.").max(30),
  name: z.string().trim().min(2, "Nama siswa wajib diisi.").max(120),
  birthDate: z.string().min(1, "Tanggal lahir wajib diisi."),
  gender: z.nativeEnum(Gender),
  classroomId: z.coerce.number().int().positive("Kelas wajib dipilih."),
  parentId: z.coerce.number().int().positive("Akun orang tua wajib dipilih."),
});

const patchStudentSchema = z.object({
  nisn: z.string().trim().min(5).max(30).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  birthDate: z.string().optional(),
  gender: z.nativeEnum(Gender).optional(),
  classroomId: z.coerce.number().int().positive().optional(),
  parentId: z.coerce.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

router.get("/students", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;
  let whereClause: Record<string, unknown> = { schoolId: user.schoolId };

  if (user.role === "ORANG_TUA") {
    whereClause = { schoolId: user.schoolId, parentId: user.id };
  } else if (user.role === "GURU") {
    whereClause = { schoolId: user.schoolId, classroom: { homeroomTeacherId: user.id } };
  }

  const students = await prisma.student.findMany({
    where: whereClause,
    orderBy: [{ classroom: { gradeLevel: "asc" } }, { name: "asc" }],
    include: {
      classroom: {
        select: {
          id: true,
          name: true,
          gradeLevel: true,
          homeroomTeacher: { select: { id: true, name: true } },
        },
      },
      parent: { select: { id: true, name: true, email: true, phone: true } },
      _count: { select: { journals: true } },
    },
  });

  res.json({ students: students.map((s) => ({ ...s, age: calculateAge(s.birthDate) })) });
});

router.post("/students", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const parsed = createStudentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data siswa tidak valid." });
      return;
    }
    const dup = await prisma.student.findUnique({ where: { nisn: parsed.data.nisn } });
    if (dup) {
      res.status(409).json({ error: "NISN tersebut sudah terdaftar." });
      return;
    }
    const parent = await prisma.user.findFirst({
      where: { id: parsed.data.parentId, schoolId: req.user!.schoolId, role: "ORANG_TUA" },
    });
    if (!parent) {
      res.status(400).json({ error: "Akun orang tua tidak valid." });
      return;
    }
    const classroom = await prisma.classroom.findFirst({
      where: { id: parsed.data.classroomId, schoolId: req.user!.schoolId },
    });
    if (!classroom) {
      res.status(404).json({ error: "Kelas tidak ditemukan." });
      return;
    }
    const student = await prisma.student.create({
      data: {
        schoolId: req.user!.schoolId,
        nisn: parsed.data.nisn,
        name: parsed.data.name,
        birthDate: new Date(parsed.data.birthDate),
        gender: parsed.data.gender,
        classroomId: parsed.data.classroomId,
        parentId: parsed.data.parentId,
      },
      include: {
        classroom: { select: { id: true, name: true, gradeLevel: true } },
        parent: { select: { id: true, name: true, email: true } },
      },
    });
    res.status(201).json({ student: { ...student, age: calculateAge(student.birthDate) } });
  } catch (error) {
    console.error("Create student error:", error);
    res.status(500).json({ error: "Gagal menambahkan data siswa." });
  }
});

router.patch("/students/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const studentId = Number(req.params.id);
  if (!Number.isInteger(studentId)) {
    res.status(400).json({ error: "ID siswa tidak valid." });
    return;
  }
  const parsed = patchStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data pembaruan siswa tidak valid." });
    return;
  }
  const existing = await prisma.student.findFirst({
    where: { id: studentId, schoolId: req.user!.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Siswa tidak ditemukan." });
    return;
  }
  const updated = await prisma.student.update({
    where: { id: studentId },
    data: {
      ...(parsed.data.nisn ? { nisn: parsed.data.nisn } : {}),
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.birthDate ? { birthDate: new Date(parsed.data.birthDate) } : {}),
      ...(parsed.data.gender ? { gender: parsed.data.gender } : {}),
      ...(parsed.data.classroomId ? { classroomId: parsed.data.classroomId } : {}),
      ...(parsed.data.parentId ? { parentId: parsed.data.parentId } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    },
    include: {
      classroom: { select: { id: true, name: true, gradeLevel: true } },
      parent: { select: { id: true, name: true, email: true } },
    },
  });
  res.json({ student: { ...updated, age: calculateAge(updated.birthDate) } });
});

router.delete("/students/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const studentId = Number(req.params.id);
  if (!Number.isInteger(studentId)) {
    res.status(400).json({ error: "ID siswa tidak valid." });
    return;
  }
  const existing = await prisma.student.findFirst({
    where: { id: studentId, schoolId: req.user!.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Siswa tidak ditemukan." });
    return;
  }
  await prisma.student.delete({ where: { id: studentId } });
  res.json({ success: true });
});

export default router;
