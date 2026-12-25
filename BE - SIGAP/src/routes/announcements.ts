import { Router } from "express";
import { z } from "zod";
import { InfoCategory } from "@prisma/client";
import { prisma } from "../config/prisma";
import { requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

const createAnnouncementSchema = z.object({
  category: z.nativeEnum(InfoCategory),
  title: z.string().trim().min(3, "Judul minimal 3 karakter.").max(200),
  content: z.string().trim().min(10, "Isi pengumuman minimal 10 karakter."),
  classroomId: z.coerce.number().int().positive().nullable().optional(),
  eventDate: z.string().nullable().optional(),
  isPinned: z.boolean().optional(),
});

const patchAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  content: z.string().trim().min(10).optional(),
  eventDate: z.string().nullable().optional(),
  isPinned: z.boolean().optional(),
});

router.get("/", requireAuth(), async (req: AuthRequest, res) => {
  const user = req.user!;
  const categoryFilter = req.query.category as InfoCategory | undefined;

  let classroomFilter: Record<string, unknown> = {};
  if (user.role === "ORANG_TUA") {
    const children = await prisma.student.findMany({
      where: { schoolId: user.schoolId, parentId: user.id, isActive: true },
      select: { classroomId: true },
    });
    const childClassIds = children.map((c) => c.classroomId);
    classroomFilter = {
      OR: [{ classroomId: null }, { classroomId: { in: childClassIds } }],
    };
  } else if (user.role === "GURU") {
    const myClasses = await prisma.classroom.findMany({
      where: { schoolId: user.schoolId, homeroomTeacherId: user.id },
      select: { id: true },
    });
    const myClassIds = myClasses.map((c) => c.id);
    classroomFilter = {
      OR: [{ classroomId: null }, { classroomId: { in: myClassIds } }],
    };
  }

  const announcements = await prisma.announcement.findMany({
    where: {
      schoolId: user.schoolId,
      isPublished: true,
      ...(categoryFilter && Object.values(InfoCategory).includes(categoryFilter)
        ? { category: categoryFilter }
        : {}),
      ...classroomFilter,
    },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: {
      author: { select: { id: true, name: true, role: true } },
      classroom: { select: { id: true, name: true, gradeLevel: true } },
    },
  });

  res.json({ announcements });
});

router.post("/", requireAuth(["ADMIN_SEKOLAH", "GURU"]), async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const parsed = createAnnouncementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data informasi tidak valid." });
      return;
    }

    let finalCategory = parsed.data.category;
    let finalClassroomId = parsed.data.classroomId ?? null;

    if (user.role === "GURU") {
      finalCategory = InfoCategory.AGENDA_KELAS;
      if (!finalClassroomId) {
        res.status(400).json({
          error: "Wali kelas wajib memilih kelas ampuan untuk agenda kegiatan kelas.",
        });
        return;
      }
      const ownedClass = await prisma.classroom.findFirst({
        where: { id: finalClassroomId, schoolId: user.schoolId, homeroomTeacherId: user.id },
      });
      if (!ownedClass) {
        res.status(403).json({
          error: "Anda hanya dapat memublikasikan agenda untuk kelas yang Anda ampu.",
        });
        return;
      }
    } else if (finalCategory !== InfoCategory.AGENDA_KELAS) {
      finalClassroomId = null;
    }

    const announcement = await prisma.announcement.create({
      data: {
        schoolId: user.schoolId,
        authorId: user.id,
        classroomId: finalClassroomId,
        category: finalCategory,
        title: parsed.data.title,
        content: parsed.data.content,
        eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null,
        isPinned: user.role === "ADMIN_SEKOLAH" ? Boolean(parsed.data.isPinned) : false,
        isPublished: true,
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
        classroom: { select: { id: true, name: true, gradeLevel: true } },
      },
    });

    res.status(201).json({ announcement });
  } catch (error) {
    console.error("Create announcement error:", error);
    res.status(500).json({ error: "Gagal memublikasikan informasi." });
  }
});

router.patch("/:id", requireAuth(["ADMIN_SEKOLAH", "GURU"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const annId = Number(req.params.id);
  if (!Number.isInteger(annId)) {
    res.status(400).json({ error: "ID informasi tidak valid." });
    return;
  }
  const existing = await prisma.announcement.findFirst({
    where: { id: annId, schoolId: user.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Informasi tidak ditemukan." });
    return;
  }
  if (user.role === "GURU" && existing.authorId !== user.id) {
    res.status(403).json({ error: "Anda hanya dapat mengubah agenda kelas yang Anda publikasikan." });
    return;
  }
  const parsed = patchAnnouncementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data pembaruan tidak valid." });
    return;
  }
  const updated = await prisma.announcement.update({
    where: { id: annId },
    data: {
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      ...(parsed.data.content ? { content: parsed.data.content } : {}),
      ...(parsed.data.eventDate !== undefined
        ? { eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null }
        : {}),
      ...(user.role === "ADMIN_SEKOLAH" && parsed.data.isPinned !== undefined
        ? { isPinned: parsed.data.isPinned }
        : {}),
    },
    include: {
      author: { select: { id: true, name: true, role: true } },
      classroom: { select: { id: true, name: true, gradeLevel: true } },
    },
  });
  res.json({ announcement: updated });
});

router.delete("/:id", requireAuth(["ADMIN_SEKOLAH", "GURU"]), async (req: AuthRequest, res) => {
  const user = req.user!;
  const annId = Number(req.params.id);
  if (!Number.isInteger(annId)) {
    res.status(400).json({ error: "ID informasi tidak valid." });
    return;
  }
  const existing = await prisma.announcement.findFirst({
    where: { id: annId, schoolId: user.schoolId },
  });
  if (!existing) {
    res.status(404).json({ error: "Informasi tidak ditemukan." });
    return;
  }
  if (user.role === "GURU" && existing.authorId !== user.id) {
    res.status(403).json({ error: "Anda hanya dapat menghapus agenda kelas milik Anda." });
    return;
  }
  await prisma.announcement.delete({ where: { id: annId } });
  res.json({ success: true });
});

export default router;
