import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

router.get(
  "/",
  requireAuth(["KEPALA_SEKOLAH", "GURU", "ADMIN_SEKOLAH"]),
  async (req: AuthRequest, res) => {
    const user = req.user!;
    const schoolId = user.schoolId;

    const [classrooms, students, journals, rules, activeYear] = await Promise.all([
      prisma.classroom.findMany({
        where: { schoolId },
        orderBy: [{ gradeLevel: "asc" }, { name: "asc" }],
        include: {
          homeroomTeacher: { select: { id: true, name: true } },
          students: { where: { isActive: true }, select: { id: true, parentId: true } },
        },
      }),
      prisma.student.findMany({
        where: { schoolId, isActive: true },
        select: { id: true, parentId: true, classroomId: true },
      }),
      prisma.literacyJournal.findMany({
        where: { schoolId },
        include: {
          student: { select: { id: true, classroomId: true, parentId: true } },
          rule: { select: { literacyFocus: true } },
        },
        orderBy: { activityDate: "asc" },
      }),
      prisma.literacyRule.findMany({
        where: { schoolId, isActive: true },
        select: { id: true, verificationStatus: true },
      }),
      prisma.academicYear.findFirst({
        where: { schoolId, isActive: true },
        select: { name: true, semester: true },
      }),
    ]);

    const totalStudents = students.length;
    const totalUniqueParents = new Set(students.map((s) => s.parentId)).size;
    const participatingParents = new Set(journals.map((j) => j.parentId)).size;
    const participationRate =
      totalUniqueParents > 0 ? Math.round((participatingParents / totalUniqueParents) * 100) : 0;

    const totalJournals = journals.length;
    const verifiedJournals = journals.filter((j) => j.verificationStatus === "TERVERIFIKASI").length;
    const pendingJournals = journals.filter((j) => j.verificationStatus === "MENUNGGU").length;
    const verificationRate =
      totalJournals > 0 ? Math.round((verifiedJournals / totalJournals) * 100) : 0;

    const avgDuration =
      totalJournals > 0
        ? Math.round(journals.reduce((acc, j) => acc + j.durationMinutes, 0) / totalJournals)
        : 0;

    const verifiedRulesCount = rules.filter((r) => r.verificationStatus === "TERVERIFIKASI").length;

    const classStats = classrooms.map((cls) => {
      const classStudentIds = new Set(cls.students.map((s) => s.id));
      const classJournals = journals.filter((j) => classStudentIds.has(j.studentId));
      const activeStudentIds = new Set(classJournals.map((j) => j.studentId));
      const totalClsStudents = cls.students.length;
      const clsParticipation =
        totalClsStudents > 0 ? Math.round((activeStudentIds.size / totalClsStudents) * 100) : 0;
      const clsVerified = classJournals.filter((j) => j.verificationStatus === "TERVERIFIKASI").length;
      const clsPending = classJournals.filter((j) => j.verificationStatus === "MENUNGGU").length;

      return {
        classroomId: cls.id,
        className: cls.name,
        gradeLevel: cls.gradeLevel,
        homeroomTeacher: cls.homeroomTeacher?.name ?? "Belum ditentukan",
        isMyClass: user.role === "GURU" && cls.homeroomTeacher?.id === user.id,
        totalStudents: totalClsStudents,
        activeStudents: activeStudentIds.size,
        participationRate: clsParticipation,
        totalJournals: classJournals.length,
        verifiedJournals: clsVerified,
        pendingJournals: clsPending,
      };
    });

    const now = new Date();
    const weeklyTrend: { label: string; totalJurnal: number; terverifikasi: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const weekEnd = new Date(now);
      weekEnd.setHours(23, 59, 59, 999);
      weekEnd.setDate(now.getDate() - i * 7);

      const weekStart = new Date(weekEnd);
      weekStart.setHours(0, 0, 0, 0);
      weekStart.setDate(weekEnd.getDate() - 6);

      const inWeek = journals.filter((j) => {
        const d = new Date(j.activityDate);
        return d >= weekStart && d <= weekEnd;
      });

      const label = `${weekStart.getDate()}/${weekStart.getMonth() + 1}–${weekEnd.getDate()}/${weekEnd.getMonth() + 1}`;
      weeklyTrend.push({
        label,
        totalJurnal: inWeek.length,
        terverifikasi: inWeek.filter((j) => j.verificationStatus === "TERVERIFIKASI").length,
      });
    }

    const focusCounts = new Map<string, number>();
    for (const j of journals) {
      const key = j.rule?.literacyFocus ?? "Aktivitas Literasi Mandiri";
      focusCounts.set(key, (focusCounts.get(key) ?? 0) + 1);
    }
    const focusBreakdown = Array.from(focusCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const responseOrder = ["SANGAT_ANTUSIAS", "ANTUSIAS", "CUKUP", "PERLU_BIMBINGAN"] as const;
    const responseLabels: Record<(typeof responseOrder)[number], string> = {
      SANGAT_ANTUSIAS: "Sangat Antusias",
      ANTUSIAS: "Antusias",
      CUKUP: "Cukup Baik",
      PERLU_BIMBINGAN: "Perlu Bimbingan",
    };
    const responseBreakdown = responseOrder.map((key) => ({
      key,
      label: responseLabels[key],
      count: journals.filter((j) => j.childResponse === key).length,
    }));

    res.json({
      school: user.school,
      activeYear: activeYear ? `${activeYear.name} (${activeYear.semester})` : "Belum diatur",
      summary: {
        totalStudents,
        totalClassrooms: classrooms.length,
        totalUniqueParents,
        participatingParents,
        participationRate,
        totalJournals,
        verifiedJournals,
        pendingJournals,
        verificationRate,
        avgDurationMinutes: avgDuration,
        activeVerifiedRules: verifiedRulesCount,
      },
      classStats,
      weeklyTrend,
      focusBreakdown,
      responseBreakdown,
    });
  }
);

export default router;
