import { Router } from "express";
import { z } from "zod";
import { KkmTarget, RuleLogic, RuleVerificationStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";
import { fetchLiteratureSuggestions } from "../engine/literature-api";

const router = Router();

const autoGenerateSchema = z.object({
  age: z.coerce.number().int().min(6).max(13),
  grade: z.coerce.number().int().min(1).max(6),
  kkmTarget: z.nativeEnum(KkmTarget).default(KkmTarget.SEMUA),
  subject: z.string().trim().max(100).optional(),
  count: z.coerce.number().int().min(1).max(4).default(2),
});

/**
 * GET /api/literature/suggest
 * Mengambil rekomendasi literatur & buku anak otomatis dari API publik gratis (Google Books & Open Library)
 */
router.get("/suggest", requireAuth(), async (req: AuthRequest, res) => {
  const age = Math.min(13, Math.max(6, Number(req.query.age || 8)));
  const grade = Math.min(6, Math.max(1, Number(req.query.grade || 2)));
  const kkmParam = (req.query.kkmTarget as KkmTarget) || KkmTarget.SEMUA;
  const kkmTarget = Object.values(KkmTarget).includes(kkmParam) ? kkmParam : KkmTarget.SEMUA;
  const subject = typeof req.query.subject === "string" ? req.query.subject : undefined;
  const limit = Math.min(10, Math.max(1, Number(req.query.limit || 6)));

  const suggestions = await fetchLiteratureSuggestions({
    age,
    grade,
    kkmTarget,
    subject,
    limit,
  });

  res.json({
    parameters: { age, grade, kkmTarget, subject: subject || null },
    suggestions,
  });
});

/**
 * POST /api/literature/auto-generate
 * Generate & simpan materi literasi ke katalog sekolah secara otomatis dari API Literatur (tidak perlu input manual satu-persatu!)
 */
router.post(
  "/auto-generate",
  requireAuth(["ADMIN_SEKOLAH", "GURU"]),
  async (req: AuthRequest, res) => {
    try {
      const user = req.user!;
      const parsed = autoGenerateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Parameter generate tidak valid." });
        return;
      }

      const { age, grade, kkmTarget, subject, count } = parsed.data;
      const suggestions = await fetchLiteratureSuggestions({
        age,
        grade,
        kkmTarget,
        subject,
        limit: count + 2,
      });

      const existingCount = await prisma.literacyRule.count({ where: { schoolId: user.schoolId } });
      const createdRules = [];
      let seq = existingCount + 1;

      const minAge = Math.max(6, age - 1);
      const maxAge = Math.min(13, age + 1);
      const minGrade = grade;
      const maxGrade = Math.min(6, grade + (grade < 6 ? 1 : 0));

      for (const item of suggestions.slice(0, count)) {
        // Cari kode unik yang belum terpakai
        let code = `M${String(seq).padStart(2, "0")}`;
        while (
          await prisma.literacyRule.findUnique({
            where: { schoolId_code: { schoolId: user.schoolId, code } },
          })
        ) {
          seq++;
          code = `M${String(seq).padStart(2, "0")}`;
        }

        const rule = await prisma.literacyRule.create({
          data: {
            schoolId: user.schoolId,
            code,
            title: item.title.slice(0, 175),
            description: item.description,
            guidanceSteps: item.guidanceSteps,
            literacyFocus: item.literacyFocus,
            subjectTopic: subject || item.subjectTopic,
            sourceBookTitle: item.title.slice(0, 195),
            sourceBookAuthor: item.authors.slice(0, 145),
            sourceBookUrl: item.previewUrl,
            sourceBookCover: item.coverUrl,
            durationMinutes: item.durationMinutes,
            minAge,
            maxAge,
            minGrade,
            maxGrade,
            kkmTarget,
            matchLogic: RuleLogic.AND,
            priority: kkmTarget === "DI_BAWAH_KKM" ? 1 : 2,
            verificationStatus:
              user.role === "GURU"
                ? RuleVerificationStatus.TERVERIFIKASI
                : RuleVerificationStatus.TERVERIFIKASI,
            verifiedById: user.id,
            verifiedAt: new Date(),
            verificationNote: `Dibuat otomatis melalui integrasi API Literatur (${item.source}).`,
            createdById: user.id,
            isActive: true,
          },
          include: {
            createdBy: { select: { id: true, name: true } },
            verifiedBy: { select: { id: true, name: true } },
          },
        });
        createdRules.push(rule);
        seq++;
      }

      res.status(201).json({
        generatedCount: createdRules.length,
        rules: createdRules,
      });
    } catch (error) {
      console.error("Auto-generate literature error:", error);
      res.status(500).json({ error: "Gagal meng-generate materi literatur otomatis." });
    }
  }
);

export default router;
