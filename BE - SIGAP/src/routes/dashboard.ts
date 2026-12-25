import { Router } from "express";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";
import {
  analyzeStudentKkmContext,
  calculateAge,
  evaluateLiteracyRecommendations,
} from "../engine/rule-engine";

const router = Router();

router.get("/", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;

  try {
    if (user.role === "ADMIN_SEKOLAH") {
      const [
        studentCount,
        classroomCount,
        userCount,
        activeRulesCount,
        pendingRulesCount,
        totalJournals,
        totalAssessments,
        activeYear,
        recentAnnouncements,
      ] = await Promise.all([
        prisma.student.count({ where: { schoolId: user.schoolId, isActive: true } }),
        prisma.classroom.count({ where: { schoolId: user.schoolId } }),
        prisma.user.count({ where: { schoolId: user.schoolId, isActive: true } }),
        prisma.literacyRule.count({
          where: { schoolId: user.schoolId, isActive: true, verificationStatus: "TERVERIFIKASI" },
        }),
        prisma.literacyRule.count({
          where: { schoolId: user.schoolId, verificationStatus: "MENUNGGU_VERIFIKASI" },
        }),
        prisma.literacyJournal.count({ where: { schoolId: user.schoolId } }),
        prisma.studentAssessment.count({ where: { schoolId: user.schoolId } }),
        prisma.academicYear.findFirst({ where: { schoolId: user.schoolId, isActive: true } }),
        prisma.announcement.findMany({
          where: { schoolId: user.schoolId, isPublished: true },
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          take: 6,
          include: { classroom: { select: { name: true } } },
        }),
      ]);

      res.json({
        role: user.role,
        studentCount,
        classroomCount,
        userCount,
        activeRulesCount,
        pendingRulesCount,
        totalJournals,
        totalAssessments,
        activeYear: activeYear ? `${activeYear.name} (${activeYear.semester})` : "Belum diatur",
        recentAnnouncements,
      });
      return;
    }

    if (user.role === "GURU") {
      const myClassrooms = await prisma.classroom.findMany({
        where: { schoolId: user.schoolId, homeroomTeacherId: user.id },
        include: {
          academicYear: { select: { name: true, semester: true } },
          subjects: { select: { id: true, name: true, kkm: true } },
          students: {
            where: { isActive: true },
            include: {
              parent: { select: { name: true, phone: true } },
              _count: { select: { journals: true, assessments: true } },
            },
            orderBy: { name: "asc" },
          },
        },
      });

      const myClassIds = myClassrooms.map((c) => c.id);
      const myGrades = [...new Set(myClassrooms.map((c) => c.gradeLevel))];

      const [pendingJournals, verifiedJournals, pendingRules, recentAssessments] = await Promise.all([
        prisma.literacyJournal.findMany({
          where: {
            schoolId: user.schoolId,
            student: { classroomId: { in: myClassIds } },
            verificationStatus: "MENUNGGU",
          },
          include: {
            student: { select: { name: true, classroom: { select: { name: true } } } },
            parent: { select: { name: true } },
          },
          orderBy: { activityDate: "desc" },
          take: 5,
        }),
        prisma.literacyJournal.count({
          where: {
            schoolId: user.schoolId,
            student: { classroomId: { in: myClassIds } },
            verificationStatus: "TERVERIFIKASI",
          },
        }),
        myGrades.length > 0
          ? prisma.literacyRule.count({
              where: {
                schoolId: user.schoolId,
                verificationStatus: "MENUNGGU_VERIFIKASI",
                OR: myGrades.map((g) => ({ minGrade: { lte: g }, maxGrade: { gte: g } })),
              },
            })
          : Promise.resolve(0),
        prisma.studentAssessment.findMany({
          where: { schoolId: user.schoolId, classroomId: { in: myClassIds } },
          orderBy: { assessmentDate: "desc" },
          take: 5,
          include: {
            student: { select: { name: true } },
            subject: { select: { name: true } },
          },
        }),
      ]);

      res.json({
        role: user.role,
        myClassrooms: myClassrooms.map((c) => ({
          id: c.id,
          name: c.name,
          gradeLevel: c.gradeLevel,
          kkmDefault: c.kkmDefault,
          subjectCount: c.subjects.length,
          students: c.students.map((st) => ({
            id: st.id,
            nisn: st.nisn,
            name: st.name,
            age: calculateAge(st.birthDate),
            parentName: st.parent.name,
            journalCount: st._count.journals,
            assessmentCount: st._count.assessments,
          })),
        })),
        pendingJournals,
        verifiedJournals,
        pendingRules,
        recentAssessments: recentAssessments.map((a) => ({
          ...a,
          isBelowKkm: a.score < a.kkm,
        })),
      });
      return;
    }

    if (user.role === "ORANG_TUA") {
      const children = await prisma.student.findMany({
        where: { schoolId: user.schoolId, parentId: user.id, isActive: true },
        orderBy: [{ classroom: { gradeLevel: "asc" } }, { name: "asc" }],
        include: {
          classroom: {
            include: { homeroomTeacher: { select: { name: true } } },
          },
          assessments: {
            orderBy: { assessmentDate: "desc" },
            take: 8,
            include: {
              subject: { select: { name: true, kkm: true } },
              teacher: { select: { name: true } },
            },
          },
          journals: {
            orderBy: { activityDate: "desc" },
            take: 5,
            include: { verifiedBy: { select: { name: true } } },
          },
        },
      });

      const childClassIds = children.map((c) => c.classroomId);
      const [activeRules, recentAnnouncements] = await Promise.all([
        prisma.literacyRule.findMany({
          where: { schoolId: user.schoolId, isActive: true, verificationStatus: "TERVERIFIKASI" },
        }),
        prisma.announcement.findMany({
          where: {
            schoolId: user.schoolId,
            isPublished: true,
            OR: [{ classroomId: null }, { classroomId: { in: childClassIds } }],
          },
          orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
          take: 6,
          include: { classroom: { select: { name: true } } },
        }),
      ]);

      const enrichedChildren = children.map((child) => {
        const age = calculateAge(child.birthDate);
        const perf = analyzeStudentKkmContext(child.assessments);
        const recCount = evaluateLiteracyRecommendations(
          activeRules,
          age,
          child.classroom.gradeLevel,
          perf
        ).length;
        return {
          id: child.id,
          nisn: child.nisn,
          name: child.name,
          age,
          classroom: {
            id: child.classroom.id,
            name: child.classroom.name,
            gradeLevel: child.classroom.gradeLevel,
            homeroomTeacherName: child.classroom.homeroomTeacher?.name ?? "Belum ditentukan",
          },
          averageScore: perf.averageScore,
          belowKkmCount: perf.belowKkmSubjects.length,
          recommendationCount: recCount,
          journalCount: child.journals.length,
        };
      });

      const primaryChild = enrichedChildren[0] ?? null;
      const primaryPerf = children[0] ? analyzeStudentKkmContext(children[0].assessments) : undefined;
      const topRecommendations = primaryChild
        ? evaluateLiteracyRecommendations(
            activeRules,
            primaryChild.age,
            primaryChild.classroom.gradeLevel,
            primaryPerf
          ).slice(0, 3)
        : [];

      const recentAssessments = children
        .flatMap((c) =>
          c.assessments.map((a) => ({
            id: a.id,
            studentName: c.name,
            className: c.classroom.name,
            subjectName: a.subject.name,
            assessmentType: a.assessmentType,
            title: a.title,
            score: a.score,
            kkm: a.kkm,
            isBelowKkm: a.score < a.kkm,
            assessmentDate: a.assessmentDate,
            teacherNote: a.teacherNote,
            teacherName: a.teacher.name,
          }))
        )
        .sort((a, b) => new Date(b.assessmentDate).getTime() - new Date(a.assessmentDate).getTime())
        .slice(0, 5);

      const recentJournals = children
        .flatMap((c) =>
          c.journals.map((j) => ({
            ...j,
            studentName: c.name,
            className: c.classroom.name,
          }))
        )
        .sort((a, b) => new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime())
        .slice(0, 4);

      res.json({
        role: user.role,
        children: enrichedChildren,
        primaryChild,
        topRecommendations,
        recentAssessments,
        recentAnnouncements,
        recentJournals,
      });
      return;
    }

    res.json({ role: user.role, redirectTo: "/monitoring" });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ error: "Gagal memuat data beranda." });
  }
});

export default router;
