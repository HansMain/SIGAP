import crypto from "crypto";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { prisma } from "../config/prisma";

export const SESSION_COOKIE_NAME = "sigap_session";
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7; // 7 hari

function getSecret(): string {
  return process.env.AUTH_SECRET || "sigap-dev-fallback-secret-key-2026";
}

interface SessionPayload {
  userId: number;
  role: Role;
  schoolId: number;
  exp: number;
}

export interface AuthenticatedUser {
  id: number;
  schoolId: number;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  nip: string | null;
  school: {
    id: number;
    code: string;
    name: string;
    npsn: string | null;
    address: string | null;
    defaultKkm: number;
  };
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + Math.floor(SESSION_MAX_AGE_MS / 1000),
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expectedSig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.userId || !payload.role || !payload.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https" || process.env.COOKIE_SECURE === "true";
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https" || process.env.COOKIE_SECURE === "true";
  res.cookie(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUserFromReq(req: Request): Promise<AuthenticatedUser | null> {
  const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      schoolId: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      nip: true,
      isActive: true,
      school: {
        select: {
          id: true,
          code: true,
          name: true,
          npsn: true,
          address: true,
          defaultKkm: true,
        },
      },
    },
  });

  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    schoolId: user.schoolId,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    nip: user.nip,
    school: user.school,
  };
}

export function requireAuth(allowedRoles?: Role[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await getSessionUserFromReq(req);
      if (!user) {
        res.status(401).json({
          error: "Sesi login tidak ditemukan atau telah berakhir. Silakan masuk kembali.",
        });
        return;
      }

      if (allowedRoles && !allowedRoles.includes(user.role)) {
        res.status(403).json({
          error: "Anda tidak memiliki hak akses untuk melakukan aksi ini.",
        });
        return;
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("Auth middleware error:", error);
      res.status(500).json({ error: "Gagal memverifikasi sesi autentikasi." });
    }
  };
}
