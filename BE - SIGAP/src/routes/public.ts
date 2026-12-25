import { Router } from "express";
import { prisma } from "../config/prisma";

const router = Router();

router.get("/school", async (_req, res) => {
  try {
    const school = await prisma.school.findFirst({
      where: { isActive: true },
      select: { id: true, code: true, name: true, npsn: true, defaultKkm: true },
    });
    res.json({
      school: school ?? { id: 0, code: "SEKOLAH-UTAMA", name: "Portal Sekolah SIGAP", npsn: null, defaultKkm: 75 },
    });
  } catch {
    res.json({
      school: { id: 0, code: "SEKOLAH-UTAMA", name: "Portal Sekolah SIGAP", npsn: null, defaultKkm: 75 },
    });
  }
});

export default router;
