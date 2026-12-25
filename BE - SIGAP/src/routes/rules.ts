import { Router } from "express";
import { z } from "zod";
import { KkmTarget, RuleLogic, RuleVerificationStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

const createRuleSchema = z
  .object({
    code: z.string().trim().min(2, "Kode materi wajib diisi (misal: M01).").max(20),
    title: z.string().trim().min(3, "Judul kegiatan minimal 3 karakter.").max(180),
    description: z.string().trim().min(10, "Deskripsi kegiatan minimal 10 karakter."),
    guidanceSteps: z.string().trim().min(10, "Panduan langkah pendampingan wajib diisi."),
    literacyFocus: z.string().trim().min(2, "Fokus literasi wajib diisi.").max(100),
    subjectTopic: z.string().trim().max(100).nullable().optional(),
    sourceBookTitle: z.string().trim().max(200).nullable().optional(),
    sourceBookAuthor: z.string().trim().max(150).nullable().optional(),
    sourceBookUrl: z.string().trim().max(500).nullable().optional(),
    sourceBookCover: z.string().trim().max(500).nullable().optional(),
    durationMinutes: z.coerce.number().int().min(5).max(120),
    minAge: z.coerce.number().int().min(5).max(15),
    maxAge: z.coerce.number().int().min(5).max(15),
    minGrade: z.coerce.number().int().min(1).max(6),
    maxGrade: z.coerce.number().int().min(1).max(6),
    kkmTarget: z.nativeEnum(KkmTarget).default(KkmTarget.SEMUA),
    matchLogic: z.nativeEnum(RuleLogic).default(RuleLogic.AND),
    priority: z.coerce.number().int().min(1).max(10).default(1),
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.minAge <= d.maxAge, {
    message: "Usia minimum tidak boleh lebih besar dari usia maksimum.",
  })
  .refine((d) => d.minGrade <= d.maxGrade, {
    message: "Kelas minimum tidak boleh lebih besar dari kelas maksimum.",
  });

const adminPatchSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().min(10).optional(),
  guidanceSteps: z.string().trim().min(10).optional(),
  literacyFocus: z.string().trim().min(2).max(100).optional(),
  subjectTopic: z.string().trim().max(100).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(5).max(120).optional(),
  minAge: z.coerce.number().int().min(5).max(15).optional(),
  maxAge: z.coerce.number().int().min(5).max(15).optional(),
  minGrade: z.coerce.number().int().min(1).max(6).optional(),
  maxGrade: z.coerce.number().int().min(1).max(6).optional(),
  kkmTarget: z.nativeEnum(KkmTarget).optional(),
  matchLogic: z.nativeEnum(RuleLogic).optional(),
  priority: z.coerce.number().int().min(1).max(10).optional(),
  isActive: z.boolean().optional(),
  verificationStatus: z.nativeEnum(RuleVerificationStatus).optional(),
  verificationNote: z.string().trim().max(500).nullable().optional(),
});

const teacherVerifySchema = z.object({
  verificationStatus: z.nativeEnum(RuleVerificationStatus),
  verificationNote: z.string().trim().max(500).nullable().optional(),
});

router.get(
  "/",
  requireAuth(["ADMIN_SEKOLAH", "GURU", "KEPALA_SEKOLAH"]),
  async (req: AuthRequest, res) => {
    const user = req.user!;
    let teacherGrades: number[] = [];
    if (user.role === "GURU") {
      const classes = await prisma.classroom.findMany({
        where: { schoolId: user.schoolId, homeroomTeacherId: user.id },
        select: { gradeLevel: true },
      });
      teacherGrades = [...new Set(classes.map((c) => c.gradeLevel))];
    }

    const rules = await prisma.literacyRule.findMany({
      where: { schoolId: user.schoolId },
      orderBy: [{ minGrade: "asc" }, { priority: "asc" }, { code: "asc" }],
      include: {
        createdBy: { select: { id: true, name: true } },
        verifiedBy: { select: { id: true, name: true } },
        _count: { select: { journals: true } },
      },
    });

    res.json({
      rules: rules.map((r) => ({
        ...r,
        isRelevantToMyClass:
          user.role === "GURU"
            ? teacherGrades.some((g) => g >= r.minGrade && g <= r.maxGrade)
            : true,
      })),
      teacherGrades,
    });
  }
);

router.post("/", requireAuth(["ADMIN_SEKOLAH", "GURU"]), async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const parsed = createRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data materi literasi tidak valid." });
      return;
    }
    const code = parsed.data.code.toUpperCase();
    const dup = await prisma.literacyRule.findUnique({
      where: { schoolId_code: { schoolId: user.schoolId, code } },
    });
    if (dup) {
      res.status(409).json({ error: `Kode materi ${code} sudah digunakan.` });
      return;
    }
    const rule = await prisma.literacyRule.create({
      data: {
        schoolId: user.schoolId,
        code,
        title: parsed.data.title,
        description: parsed.data.description,
        guidanceSteps: parsed.data.guidanceSteps,
        literacyFocus: parsed.data.literacyFocus,
        subjectTopic: parsed.data.subjectTopic || null,
        sourceBookTitle: parsed.data.sourceBookTitle || null,
        sourceBookAuthor: parsed.data.sourceBookAuthor || null,
        sourceBookUrl: parsed.data.sourceBookUrl || null,
        sourceBookCover: parsed.data.sourceBookCover || null,
        durationMinutes: parsed.data.durationMinutes,
        minAge: parsed.data.minAge,
        maxAge: parsed.data.maxAge,
        minGrade: parsed.data.minGrade,
        maxGrade: parsed.data.maxGrade,
        kkmTarget: parsed.data.kkmTarget,
        matchLogic: parsed.data.matchLogic,
        priority: parsed.data.priority,
        isActive: parsed.data.isActive,
        verificationStatus: RuleVerificationStatus.TERVERIFIKASI,
        verifiedById: user.id,
        verifiedAt: new Date(),
        createdById: user.id,
      },
      include: {
        createdBy: { select: { id: true, name: true } },
        verifiedBy: { select: { id: true, name: true } },
      },
    });
    res.status(201).json({ rule });
  } catch (error) {
    console.error("Create rule error:", error);
    res.status(500).json({ error: "Gagal menambahkan materi literasi." });
  }
});

router.patch("/:id", requireAuth(["ADMIN_SEKOLAH", "GURU"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const ruleId = Number(req.params.id);
  if (!Number.isInteger(ruleId)) {
    res.status(400).json({ error: "ID materi tidak valid." });
    return;
  }
  const existing = await prisma.literacyRule.findFirst({
    where: { id: ruleId, schoolId: user.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Materi literasi tidak ditemukan." });
    return;
  }

  if (user.role === "GURU") {
    const teacherClasses = await prisma.classroom.findMany({
      where: { schoolId: user.schoolId, homeroomTeacherId: user.id },
      select: { gradeLevel: true },
    });
    const overlaps = teacherClasses.some(
      (c) => c.gradeLevel >= existing.minGrade && c.gradeLevel <= existing.maxGrade
    );
    if (!overlaps) {
      res.status(403).json({
        error: "Anda hanya dapat memverifikasi materi literasi yang sesuai dengan tingkat kelas ampuan Anda.",
      });
      return;
    }
    const parsed = teacherVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Status verifikasi tidak valid." });
      return;
    }
    const updated = await prisma.literacyRule.update({
      where: { id: ruleId },
      data: {
        verificationStatus: parsed.data.verificationStatus,
        verificationNote: parsed.data.verificationNote ?? null,
        verifiedById: user.id,
        verifiedAt: new Date(),
      },
      include: {
        createdBy: { select: { id: true, name: true } },
        verifiedBy: { select: { id: true, name: true } },
      },
    });
    res.json({ rule: updated });
    return;
  }

  const parsed = adminPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data pembaruan materi tidak valid." });
    return;
  }
  const nextMinAge = parsed.data.minAge ?? existing.minAge;
  const nextMaxAge = parsed.data.maxAge ?? existing.maxAge;
  const nextMinGrade = parsed.data.minGrade ?? existing.minGrade;
  const nextMaxGrade = parsed.data.maxGrade ?? existing.maxGrade;
  if (nextMinAge > nextMaxAge || nextMinGrade > nextMaxGrade) {
    res.status(400).json({ error: "Rentang usia atau kelas tidak valid." });
    return;
  }

  const updated = await prisma.literacyRule.update({
    where: { id: ruleId },
    data: {
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
      ...(parsed.data.guidanceSteps ? { guidanceSteps: parsed.data.guidanceSteps } : {}),
      ...(parsed.data.literacyFocus ? { literacyFocus: parsed.data.literacyFocus } : {}),
      ...(parsed.data.subjectTopic !== undefined ? { subjectTopic: parsed.data.subjectTopic || null } : {}),
      ...(parsed.data.durationMinutes !== undefined ? { durationMinutes: parsed.data.durationMinutes } : {}),
      minAge: nextMinAge,
      maxAge: nextMaxAge,
      minGrade: nextMinGrade,
      maxGrade: nextMaxGrade,
      ...(parsed.data.kkmTarget ? { kkmTarget: parsed.data.kkmTarget } : {}),
      ...(parsed.data.matchLogic ? { matchLogic: parsed.data.matchLogic } : {}),
      ...(parsed.data.priority !== undefined ? { priority: parsed.data.priority } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      ...(parsed.data.verificationStatus
        ? {
            verificationStatus: parsed.data.verificationStatus,
            verifiedById: user.id,
            verifiedAt: new Date(),
          }
        : {}),
      ...(parsed.data.verificationNote !== undefined
        ? { verificationNote: parsed.data.verificationNote }
        : {}),
    },
    include: {
      createdBy: { select: { id: true, name: true } },
      verifiedBy: { select: { id: true, name: true } },
    },
  });
  res.json({ rule: updated });
});

router.delete("/:id", requireAuth(["ADMIN_SEKOLAH"]), async (req: AuthRequest, res) => {
  const ruleId = Number(req.params.id);
  if (!Number.isInteger(ruleId)) {
    res.status(400).json({ error: "ID materi tidak valid." });
    return;
  }
  const existing = await prisma.literacyRule.findFirst({
    where: { id: ruleId, schoolId: req.user!.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Materi tidak ditemukan." });
    return;
  }
  await prisma.literacyRule.delete({ where: { id: ruleId } });
  res.json({ success: true });
});

export default router;
