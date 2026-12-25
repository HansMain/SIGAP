import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

const createSubjectSchema = z.object({
  classroomId: z.coerce.number().int().positive("Kelas wajib dipilih."),
  name: z.string().trim().min(2, "Nama mata pelajaran minimal 2 karakter.").max(100),
  kkm: z.coerce.number().int().min(1, "KKM antara 1–100.").max(100, "KKM antara 1–100."),
  description: z.string().trim().max(500).nullable().optional(),
});

const patchSubjectSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  kkm: z.coerce.number().int().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
});

router.get("/", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;
  const classroomIdParam = req.query.classroomId ? Number(req.query.classroomId) : NaN;

  let whereClause: Record<string, unknown> = { schoolId: user.schoolId };

  if (user.role === "GURU") {
    whereClause = {
      schoolId: user.schoolId,
      classroom: { homeroomTeacherId: user.id },
    };
  } else if (user.role === "ORANG_TUA") {
    const children = await prisma.student.findMany({
      where: { schoolId: user.schoolId, parentId: user.id, isActive: true },
      select: { classroomId: true },
    });
    whereClause = {
      schoolId: user.schoolId,
      classroomId: { in: children.map((c) => c.classroomId) },
    };
  }

  if (Number.isInteger(classroomIdParam) && classroomIdParam > 0) {
    whereClause.classroomId = classroomIdParam;
  }

  const subjects = await prisma.classroomSubject.findMany({
    where: whereClause,
    orderBy: [{ classroom: { gradeLevel: "asc" } }, { name: "asc" }],
    include: {
      classroom: { select: { id: true, name: true, gradeLevel: true, kkmDefault: true } },
      createdBy: { select: { id: true, name: true } },
      _count: { select: { assessments: true } },
    },
  });

  res.json({ subjects });
});

router.post("/", requireAuth(["GURU", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const parsed = createSubjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data mata pelajaran tidak valid." });
      return;
    }

    const classroom = await prisma.classroom.findFirst({
      where: {
        id: parsed.data.classroomId,
        schoolId: user.schoolId,
        ...(user.role === "GURU" ? { homeroomTeacherId: user.id } : {}),
      },
    });
    if (!classroom) {
      res.status(403).json({
        error: "Anda hanya dapat menambahkan mata pelajaran untuk kelas yang Anda ampu.",
      });
      return;
    }

    const subject = await prisma.classroomSubject.create({
      data: {
        schoolId: user.schoolId,
        classroomId: classroom.id,
        name: parsed.data.name,
        kkm: parsed.data.kkm,
        description: parsed.data.description || null,
        createdById: user.id,
      },
      include: {
        classroom: { select: { id: true, name: true, gradeLevel: true } },
        createdBy: { select: { id: true, name: true } },
        _count: { select: { assessments: true } },
      },
    });

    res.status(201).json({ subject });
  } catch (error) {
    console.error("Create subject error:", error);
    res.status(409).json({
      error: "Mata pelajaran dengan nama tersebut sudah ada pada kelas ini.",
    });
  }
});

router.patch("/:id", requireAuth(["GURU", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const subjectId = Number(req.params.id);
  if (!Number.isInteger(subjectId)) {
    res.status(400).json({ error: "ID mata pelajaran tidak valid." });
    return;
  }

  const existing = await prisma.classroomSubject.findFirst({
    where: { id: subjectId, schoolId: user.schoolId },
    include: { classroom: true },
  });
  if (!existing) {
    res.status(404).json({ error: "Mata pelajaran tidak ditemukan." });
    return;
  }
  if (user.role === "GURU" && existing.classroom.homeroomTeacherId !== user.id) {
    res.status(403).json({ error: "Anda hanya dapat mengubah mata pelajaran di kelas ampuan Anda." });
    return;
  }

  const parsed = patchSubjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data tidak valid." });
    return;
  }

  try {
    const updated = await prisma.classroomSubject.update({
      where: { id: subjectId },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.kkm !== undefined ? { kkm: parsed.data.kkm } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description || null }
          : {}),
      },
      include: {
        classroom: { select: { id: true, name: true, gradeLevel: true } },
        createdBy: { select: { id: true, name: true } },
        _count: { select: { assessments: true } },
      },
    });
    res.json({ subject: updated });
  } catch {
    res.status(409).json({ error: "Nama mata pelajaran sudah digunakan di kelas ini." });
  }
});

router.delete("/:id", requireAuth(["GURU", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const subjectId = Number(req.params.id);
  if (!Number.isInteger(subjectId)) {
    res.status(400).json({ error: "ID mata pelajaran tidak valid." });
    return;
  }

  const existing = await prisma.classroomSubject.findFirst({
    where: { id: subjectId, schoolId: user.schoolId },
    include: { classroom: true, _count: { select: { assessments: true } } },
  });
  if (!existing) {
    res.status(404).json({ error: "Mata pelajaran tidak ditemukan." });
    return;
  }
  if (user.role === "GURU" && existing.classroom.homeroomTeacherId !== user.id) {
    res.status(403).json({ error: "Anda hanya dapat menghapus mata pelajaran di kelas ampuan Anda." });
    return;
  }
  if (existing._count.assessments > 0) {
    res.status(400).json({
      error: "Mata pelajaran masih memiliki data nilai siswa. Hapus nilai terkait terlebih dahulu.",
    });
    return;
  }

  await prisma.classroomSubject.delete({ where: { id: subjectId } });
  res.json({ success: true });
});

export default router;
