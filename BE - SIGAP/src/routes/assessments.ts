import { Router } from "express";
import { z } from "zod";
import { AssessmentType } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

const createAssessmentSchema = z.object({
  studentId: z.coerce.number().int().positive("Siswa wajib dipilih."),
  subjectId: z.coerce.number().int().positive("Mata pelajaran wajib dipilih."),
  assessmentType: z.nativeEnum(AssessmentType).default(AssessmentType.TUGAS),
  title: z.string().trim().min(2, "Judul tugas/ujian wajib diisi.").max(180),
  score: z.coerce.number().int().min(0, "Nilai antara 0–100.").max(100, "Nilai antara 0–100."),
  kkm: z.coerce.number().int().min(1).max(100).optional(),
  assessmentDate: z.string().min(1, "Tanggal penilaian wajib diisi."),
  teacherNote: z
    .string()
    .trim()
    .min(5, "Catatan guru untuk orang tua minimal 5 karakter agar jelas apa yang perlu ditingkatkan."),
});

const patchAssessmentSchema = z.object({
  assessmentType: z.nativeEnum(AssessmentType).optional(),
  title: z.string().trim().min(2).max(180).optional(),
  score: z.coerce.number().int().min(0).max(100).optional(),
  kkm: z.coerce.number().int().min(1).max(100).optional(),
  assessmentDate: z.string().optional(),
  teacherNote: z.string().trim().min(5).optional(),
});

router.get("/", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;
  const studentIdParam = req.query.studentId ? Number(req.query.studentId) : NaN;
  const subjectIdParam = req.query.subjectId ? Number(req.query.subjectId) : NaN;

  let whereClause: Record<string, unknown> = { schoolId: user.schoolId };

  if (user.role === "ORANG_TUA") {
    whereClause = { schoolId: user.schoolId, student: { parentId: user.id } };
  } else if (user.role === "GURU") {
    whereClause = {
      schoolId: user.schoolId,
      classroom: { homeroomTeacherId: user.id },
    };
  }

  if (Number.isInteger(studentIdParam) && studentIdParam > 0) {
    whereClause.studentId = studentIdParam;
  }
  if (Number.isInteger(subjectIdParam) && subjectIdParam > 0) {
    whereClause.subjectId = subjectIdParam;
  }

  const assessments = await prisma.studentAssessment.findMany({
    where: whereClause,
    orderBy: [{ assessmentDate: "desc" }, { createdAt: "desc" }],
    include: {
      student: {
        select: {
          id: true,
          nisn: true,
          name: true,
          classroom: { select: { id: true, name: true, gradeLevel: true } },
        },
      },
      subject: { select: { id: true, name: true, kkm: true } },
      teacher: { select: { id: true, name: true } },
    },
  });

  const enriched = assessments.map((a) => ({
    ...a,
    isBelowKkm: a.score < a.kkm,
    kkmStatus: a.score < a.kkm ? "DI_BAWAH_KKM" : "DI_ATAS_KKM",
  }));

  res.json({ assessments: enriched });
});

router.post("/", requireAuth(["GURU", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const parsed = createAssessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data nilai tidak valid." });
      return;
    }

    const student = await prisma.student.findFirst({
      where: { id: parsed.data.studentId, schoolId: user.schoolId, isActive: true },
      include: { classroom: true },
    });
    if (!student) {
      res.status(404).json({ error: "Data siswa tidak ditemukan." });
      return;
    }

    if (user.role === "GURU" && student.classroom.homeroomTeacherId !== user.id) {
      res.status(403).json({
        error: "Anda hanya dapat menginput nilai dan catatan untuk siswa di kelas ampuan Anda.",
      });
      return;
    }

    const subject = await prisma.classroomSubject.findFirst({
      where: { id: parsed.data.subjectId, classroomId: student.classroomId, schoolId: user.schoolId },
    });
    if (!subject) {
      res.status(400).json({
        error: "Mata pelajaran tidak ditemukan pada kelas siswa tersebut.",
      });
      return;
    }

    const effectiveKkm = parsed.data.kkm ?? subject.kkm;
    const assessment = await prisma.studentAssessment.create({
      data: {
        schoolId: user.schoolId,
        studentId: student.id,
        classroomId: student.classroomId,
        subjectId: subject.id,
        teacherId: user.id,
        assessmentType: parsed.data.assessmentType,
        title: parsed.data.title,
        score: parsed.data.score,
        kkm: effectiveKkm,
        assessmentDate: new Date(parsed.data.assessmentDate),
        teacherNote: parsed.data.teacherNote,
      },
      include: {
        student: {
          select: { id: true, name: true, classroom: { select: { id: true, name: true, gradeLevel: true } } },
        },
        subject: { select: { id: true, name: true, kkm: true } },
        teacher: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({
      assessment: {
        ...assessment,
        isBelowKkm: assessment.score < assessment.kkm,
        kkmStatus: assessment.score < assessment.kkm ? "DI_BAWAH_KKM" : "DI_ATAS_KKM",
      },
    });
  } catch (error) {
    console.error("Create assessment error:", error);
    res.status(500).json({ error: "Gagal menyimpan nilai dan catatan guru." });
  }
});

router.patch("/:id", requireAuth(["GURU", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "ID penilaian tidak valid." });
    return;
  }

  const existing = await prisma.studentAssessment.findFirst({
    where: { id, schoolId: user.schoolId },
    include: { classroom: true },
  });
  if (!existing) {
    res.status(404).json({ error: "Data nilai tidak ditemukan." });
    return;
  }
  if (user.role === "GURU" && existing.classroom.homeroomTeacherId !== user.id) {
    res.status(403).json({ error: "Anda tidak berhak mengubah nilai di luar kelas ampuan Anda." });
    return;
  }

  const parsed = patchAssessmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data pembaruan tidak valid." });
    return;
  }

  const updated = await prisma.studentAssessment.update({
    where: { id },
    data: {
      ...(parsed.data.assessmentType ? { assessmentType: parsed.data.assessmentType } : {}),
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      ...(parsed.data.score !== undefined ? { score: parsed.data.score } : {}),
      ...(parsed.data.kkm !== undefined ? { kkm: parsed.data.kkm } : {}),
      ...(parsed.data.assessmentDate ? { assessmentDate: new Date(parsed.data.assessmentDate) } : {}),
      ...(parsed.data.teacherNote ? { teacherNote: parsed.data.teacherNote } : {}),
    },
    include: {
      student: { select: { id: true, name: true, classroom: { select: { id: true, name: true } } } },
      subject: { select: { id: true, name: true, kkm: true } },
      teacher: { select: { id: true, name: true } },
    },
  });

  res.json({
    assessment: {
      ...updated,
      isBelowKkm: updated.score < updated.kkm,
      kkmStatus: updated.score < updated.kkm ? "DI_BAWAH_KKM" : "DI_ATAS_KKM",
    },
  });
});

router.delete("/:id", requireAuth(["GURU", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "ID penilaian tidak valid." });
    return;
  }

  const existing = await prisma.studentAssessment.findFirst({
    where: { id, schoolId: user.schoolId },
    include: { classroom: true },
  });
  if (!existing) {
    res.status(404).json({ error: "Data nilai tidak ditemukan." });
    return;
  }
  if (user.role === "GURU" && existing.classroom.homeroomTeacherId !== user.id) {
    res.status(403).json({ error: "Anda hanya dapat menghapus nilai di kelas ampuan Anda." });
    return;
  }

  await prisma.studentAssessment.delete({ where: { id } });
  res.json({ success: true });
});

export default router;
