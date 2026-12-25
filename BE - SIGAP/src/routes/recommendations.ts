import { Router } from "express";
import type { KkmTarget } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";
import {
  analyzeStudentKkmContext,
  calculateAge,
  evaluateLiteracyRecommendations,
} from "../engine/rule-engine";
import { fetchLiteratureSuggestions } from "../engine/literature-api";

const router = Router();

router.get(
  "/",
  requireAuth(["ORANG_TUA", "ADMIN_SEKOLAH", "GURU"]),
  async (req: AuthRequest, res) => {
    const user = req.user!;
    const startedAt = performance.now();

    const rules = await prisma.literacyRule.findMany({
      where: { schoolId: user.schoolId, isActive: true },
      orderBy: [{ priority: "asc" }, { code: "asc" }],
    });

    // Mode pratinjau untuk Admin / Guru (usia + kelas + kondisi KKM)
    const simAgeParam = req.query.age as string | undefined;
    const simGradeParam = req.query.grade as string | undefined;
    const simKkmParam = (req.query.kkmTarget as KkmTarget | undefined) || "SEMUA";
    const simSubject = typeof req.query.subject === "string" ? req.query.subject : undefined;

    if ((user.role === "ADMIN_SEKOLAH" || user.role === "GURU") && simAgeParam && simGradeParam) {
      const simAge = Number(simAgeParam);
      const simGrade = Number(simGradeParam);
      if (!Number.isInteger(simAge) || !Number.isInteger(simGrade)) {
        res.status(400).json({ error: "Parameter usia dan kelas tidak valid." });
        return;
      }

      const mockPerf =
        simKkmParam === "DI_BAWAH_KKM"
          ? {
              hasAssessments: true,
              averageScore: 65,
              belowKkmSubjects: [{ subjectName: simSubject || "Mata Pelajaran Utama", latestScore: 65, kkm: 75 }],
              aboveKkmSubjects: [],
              dominantKkmStatus: "DI_BAWAH_KKM" as KkmTarget,
            }
          : simKkmParam === "DI_ATAS_KKM"
          ? {
              hasAssessments: true,
              averageScore: 90,
              belowKkmSubjects: [],
              aboveKkmSubjects: [{ subjectName: simSubject || "Mata Pelajaran Utama", latestScore: 90, kkm: 75 }],
              dominantKkmStatus: "DI_ATAS_KKM" as KkmTarget,
            }
          : undefined;

      const [recommendations, apiBooks] = await Promise.all([
        Promise.resolve(evaluateLiteracyRecommendations(rules, simAge, simGrade, mockPerf)),
        fetchLiteratureSuggestions({
          age: simAge,
          grade: simGrade,
          kkmTarget: simKkmParam,
          subject: simSubject,
          limit: 6,
        }),
      ]);

      res.json({
        mode: "preview",
        parameters: { age: simAge, gradeLevel: simGrade, kkmTarget: simKkmParam },
        recommendations,
        apiBooks,
        executionMs: Number((performance.now() - startedAt).toFixed(2)),
      });
      return;
    }

    if (user.role !== "ORANG_TUA") {
      res.status(400).json({ error: "Sertakan parameter age & grade atau login sebagai Orang Tua." });
      return;
    }

    const children = await prisma.student.findMany({
      where: { schoolId: user.schoolId, parentId: user.id, isActive: true },
      orderBy: [{ classroom: { gradeLevel: "asc" } }, { name: "asc" }],
      include: {
        classroom: {
          select: {
            id: true,
            name: true,
            gradeLevel: true,
            kkmDefault: true,
            homeroomTeacher: { select: { id: true, name: true } },
          },
        },
        assessments: {
          orderBy: { assessmentDate: "desc" },
          include: { subject: { select: { name: true, kkm: true } } },
        },
        journals: {
          where: { activityDate: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30) } },
          select: { id: true, ruleId: true, activityDate: true, completionStatus: true },
        },
      },
    });

    const studentIdRaw = req.query.studentId as string | undefined;
    const requestedStudentId = studentIdRaw ? Number(studentIdRaw) : NaN;
    const selectedChild =
      (Number.isInteger(requestedStudentId) && requestedStudentId > 0
        ? children.find((c) => c.id === requestedStudentId)
        : undefined) ??
      children[0] ??
      null;

    if (!selectedChild) {
      res.json({
        children: [],
        selectedChild: null,
        performance: null,
        recommendations: [],
        apiBooks: [],
        executionMs: Number((performance.now() - startedAt).toFixed(2)),
      });
      return;
    }

    const age = calculateAge(selectedChild.birthDate);
    const gradeLevel = selectedChild.classroom.gradeLevel;
    const performanceCtx = analyzeStudentKkmContext(selectedChild.assessments);

    const completedRuleIds = new Set(
      selectedChild.journals
        .filter((j) => j.ruleId !== null && j.completionStatus === "SELESAI")
        .map((j) => j.ruleId as number)
    );

    const focusSubject =
      performanceCtx.belowKkmSubjects[0]?.subjectName ||
      performanceCtx.aboveKkmSubjects[0]?.subjectName ||
      undefined;

    const [recommendations, apiBooks] = await Promise.all([
      Promise.resolve(
        evaluateLiteracyRecommendations(rules, age, gradeLevel, performanceCtx).map((rec) => ({
          ...rec,
          completedRecently: completedRuleIds.has(rec.rule.id),
        }))
      ),
      fetchLiteratureSuggestions({
        age,
        grade: gradeLevel,
        kkmTarget: performanceCtx.dominantKkmStatus,
        subject: focusSubject,
        limit: 6,
      }),
    ]);

    res.json({
      children: children.map((c) => ({
        id: c.id,
        nisn: c.nisn,
        name: c.name,
        age: calculateAge(c.birthDate),
        birthDate: c.birthDate,
        classroom: c.classroom,
        recentJournalCount: c.journals.length,
        assessmentCount: c.assessments.length,
      })),
      selectedChild: {
        id: selectedChild.id,
        nisn: selectedChild.nisn,
        name: selectedChild.name,
        age,
        birthDate: selectedChild.birthDate,
        classroom: selectedChild.classroom,
      },
      performance: performanceCtx,
      recommendations,
      apiBooks,
      executionMs: Number((performance.now() - startedAt).toFixed(2)),
    });
  }
);

export default router;
