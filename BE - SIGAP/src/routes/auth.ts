import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import {
  clearSessionCookie,
  getSessionUserFromReq,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthRequest,
} from "../middleware/auth";

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120).optional(),
  email: z.string().trim().email("Format email tidak valid.").max(150).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter.").max(100).optional(),
});

router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message ?? "Input login tidak valid.",
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        school: {
          select: { id: true, code: true, name: true, npsn: true, defaultKkm: true },
        },
      },
    });

    if (!user) {
      res.status(401).json({ error: "Email atau kata sandi tidak sesuai." });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        error: "Akun Anda sedang dinonaktifkan. Hubungi Admin Sekolah.",
      });
      return;
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Email atau kata sandi tidak sesuai." });
      return;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      schoolId: user.schoolId,
    });
    setSessionCookie(req, res, token);

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        school: user.school,
      },
      redirectTo: user.role === "KEPALA_SEKOLAH" ? "/monitoring" : "/dashboard",
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Terjadi kesalahan pada server saat proses login." });
  }
});

router.post("/logout", (req, res) => {
  clearSessionCookie(req, res);
  res.json({ success: true });
});

router.get("/me", async (req, res) => {
  const user = await getSessionUserFromReq(req);
  if (!user) {
    res.status(401).json({ error: "Tidak terautentikasi." });
    return;
  }
  res.json({ user });
});

router.patch("/profile", requireAuth(), async (req: AuthRequest, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Data profil tidak valid." });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      res.status(404).json({ error: "Akun tidak ditemukan." });
      return;
    }

    let nextPasswordHash: string | undefined;
    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        res.status(400).json({ error: "Masukkan kata sandi saat ini untuk mengganti kata sandi." });
        return;
      }
      const ok = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!ok) {
        res.status(400).json({ error: "Kata sandi saat ini tidak sesuai." });
        return;
      }
      nextPasswordHash = await hashPassword(parsed.data.newPassword);
    }

    const nextEmail = parsed.data.email?.toLowerCase();
    if (nextEmail && nextEmail !== user.email) {
      const dup = await prisma.user.findUnique({ where: { email: nextEmail } });
      if (dup) {
        res.status(409).json({ error: "Email tersebut sudah digunakan akun lain." });
        return;
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(nextEmail ? { email: nextEmail } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
        ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
      },
      select: { id: true, name: true, email: true, role: true, phone: true },
    });

    res.json({ user: updated });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Gagal memperbarui profil akun." });
  }
});

export default router;
