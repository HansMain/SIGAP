import { Router } from "express";
import { z } from "zod";
import { ChildResponse, CompletionStatus, JournalVerificationStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";
import { calculateAge } from "../engine/rule-engine";

const router = Router();

const createJournalSchema = z.object({
  studentId: z.coerce.number().int().positive("Profil anak wajib dipilih."),
  ruleId: z.coerce.number().int().positive().nullable().optional(),
  activityTitle: z.string().trim().min(3, "Judul kegiatan minimal 3 karakter.").max(180),
  activityDate: z.string().min(1, "Tanggal kegiatan wajib diisi."),
  durationMinutes: z.coerce.number().int().min(5, "Durasi minimal 5 menit.").max(180),
  completionStatus: z.nativeEnum(CompletionStatus).default(CompletionStatus.SELESAI),
  parentNotes: z.string().trim().min(5, "Catatan pendampingan minimal 5 karakter."),
  childResponse: z.nativeEnum(ChildResponse).default(ChildResponse.ANTUSIAS),
});

const teacherReviewSchema = z.object({
  verificationStatus: z.nativeEnum(JournalVerificationStatus),
  teacherFeedback: z.string().trim().min(3, "Catatan umpan balik minimal 3 karakter.").max(1000),
  appreciationBadge: z.string().trim().max(60).nullable().optional(),
});

const parentUpdateSchema = z.object({
  activityTitle: z.string().trim().min(3).max(180).optional(),
  activityDate: z.string().optional(),
  durationMinutes: z.coerce.number().int().min(5).max(180).optional(),
  completionStatus: z.nativeEnum(CompletionStatus).optional(),
  parentNotes: z.string().trim().min(5).optional(),
  childResponse: z.nativeEnum(ChildResponse).optional(),
});

router.get("/", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;
  const studentIdParam = req.query.studentId ? Number(req.query.studentId) : NaN;
  const statusParam = req.query.status as JournalVerificationStatus | undefined;

  let whereClause: Record<string, unknown> = { schoolId: user.schoolId };
  if (user.role === "ORANG_TUA") {
    whereClause = { schoolId: user.schoolId, student: { parentId: user.id } };
  } else if (user.role === "GURU") {
    whereClause = { schoolId: user.schoolId, student: { classroom: { homeroomTeacherId: user.id } } };
  }

  if (Number.isInteger(studentIdParam) && studentIdParam > 0) {
    whereClause.studentId = studentIdParam;
  }
  if (statusParam && Object.values(JournalVerificationStatus).includes(statusParam)) {
    whereClause.verificationStatus = statusParam;
  }

  const journals = await prisma.literacyJournal.findMany({
    where: whereClause,
    orderBy: [{ activityDate: "desc" }, { createdAt: "desc" }],
    include: {
      student: {
        select: {
          id: true,
          nisn: true,
          name: true,
          birthDate: true,
          classroom: { select: { id: true, name: true, gradeLevel: true } },
        },
      },
      parent: { select: { id: true, name: true } },
      rule: { select: { id: true, code: true, title: true, literacyFocus: true } },
      verifiedBy: { select: { id: true, name: true } },
    },
  });

  res.json({
    journals: journals.map((j) => ({
      ...j,
      student: { ...j.student, age: calculateAge(j.student.birthDate) },
    })),
  });
});

router.post("/", requireAuth(["ORANG_TUA"]), async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const parsed = createJournalSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data jurnal tidak valid." });
      return;
    }

    const student = await prisma.student.findFirst({
      where: { id: parsed.data.studentId, schoolId: user.schoolId, parentId: user.id, isActive: true },
    });
    if (!student) {
      res.status(403).json({
        error: "Profil anak tidak ditemukan atau bukan tanggung jawab akun Anda.",
      });
      return;
    }

    if (parsed.data.ruleId) {
      const rule = await prisma.literacyRule.findFirst({
        where: { id: parsed.data.ruleId, schoolId: user.schoolId },
      });
      if (!rule) {
        res.status(404).json({ error: "Referensi kegiatan rekomendasi tidak ditemukan." });
        return;
      }
    }

    const journal = await prisma.literacyJournal.create({
      data: {
        schoolId: user.schoolId,
        studentId: student.id,
        parentId: user.id,
        ruleId: parsed.data.ruleId ?? null,
        activityTitle: parsed.data.activityTitle,
        activityDate: new Date(parsed.data.activityDate),
        durationMinutes: parsed.data.durationMinutes,
        completionStatus: parsed.data.completionStatus,
        parentNotes: parsed.data.parentNotes,
        childResponse: parsed.data.childResponse,
        verificationStatus: JournalVerificationStatus.MENUNGGU,
      },
      include: {
        student: {
          select: { id: true, name: true, classroom: { select: { id: true, name: true, gradeLevel: true } } },
        },
        rule: { select: { id: true, code: true, title: true, literacyFocus: true } },
      },
    });

    res.status(201).json({ journal });
  } catch (error) {
    console.error("Create journal error:", error);
    res.status(500).json({ error: "Gagal menyimpan jurnal pendampingan." });
  }
});

router.patch("/:id", requireAuth(["GURU", "ORANG_TUA"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const journalId = Number(req.params.id);
  if (!Number.isInteger(journalId)) {
    res.status(400).json({ error: "ID jurnal tidak valid." });
    return;
  }

  const existing = await prisma.literacyJournal.findFirst({
    where: { id: journalId, schoolId: user.schoolId },
    include: { student: { include: { classroom: true } } },
  });
  if (!existing) {
    res.status(404).json({ error: "Jurnal tidak ditemukan." });
    return;
  }

  if (user.role === "GURU") {
    if (existing.student.classroom.homeroomTeacherId !== user.id) {
      res.status(403).json({
        error: "Anda hanya dapat memverifikasi jurnal siswa pada kelas ampuan Anda.",
      });
      return;
    }
    const parsed = teacherReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data verifikasi tidak valid." });
      return;
    }
    const updated = await prisma.literacyJournal.update({
      where: { id: journalId },
      data: {
        verificationStatus: parsed.data.verificationStatus,
        teacherFeedback: parsed.data.teacherFeedback,
        appreciationBadge: parsed.data.appreciationBadge || null,
        verifiedById: user.id,
        verifiedAt: new Date(),
      },
      include: {
        student: {
          select: { id: true, name: true, classroom: { select: { id: true, name: true, gradeLevel: true } } },
        },
        verifiedBy: { select: { id: true, name: true } },
      },
    });
    res.json({ journal: updated });
    return;
  }

  if (existing.parentId !== user.id) {
    res.status(403).json({ error: "Bukan jurnal milik akun Anda." });
    return;
  }
  if (existing.verificationStatus === "TERVERIFIKASI") {
    res.status(400).json({ error: "Jurnal yang sudah diverifikasi wali kelas tidak dapat diubah." });
    return;
  }
  const parsed = parentUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data pembaruan jurnal tidak valid." });
    return;
  }
  const updated = await prisma.literacyJournal.update({
    where: { id: journalId },
    data: {
      ...(parsed.data.activityTitle ? { activityTitle: parsed.data.activityTitle } : {}),
      ...(parsed.data.activityDate ? { activityDate: new Date(parsed.data.activityDate) } : {}),
      ...(parsed.data.durationMinutes !== undefined ? { durationMinutes: parsed.data.durationMinutes } : {}),
      ...(parsed.data.completionStatus ? { completionStatus: parsed.data.completionStatus } : {}),
      ...(parsed.data.parentNotes ? { parentNotes: parsed.data.parentNotes } : {}),
      ...(parsed.data.childResponse ? { childResponse: parsed.data.childResponse } : {}),
    },
  });
  res.json({ journal: updated });
});

router.delete("/:id", requireAuth(["ORANG_TUA", "ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const journalId = Number(req.params.id);
  if (!Number.isInteger(journalId)) {
    res.status(400).json({ error: "ID jurnal tidak valid." });
    return;
  }
  const existing = await prisma.literacyJournal.findFirst({
    where: { id: journalId, schoolId: user.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Jurnal tidak ditemukan." });
    return;
  }
  if (user.role === "ORANG_TUA") {
    if (existing.parentId !== user.id) {
      res.status(403).json({ error: "Anda tidak berhak menghapus jurnal ini." });
      return;
    }
    if (existing.verificationStatus === "TERVERIFIKASI") {
      res.status(400).json({ error: "Jurnal yang sudah diverifikasi guru tidak dapat dihapus." });
      return;
    }
  }
  await prisma.literacyJournal.delete({ where: { id: journalId } });
  res.json({ success: true });
});

export default router;
