import { cache } from "react";
import { cookies, headers } from "next/headers";
import type { AuthenticatedUser } from "./types";
import { isIOSUserAgent } from "./device";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:4000";

export async function serverBackendFetch<T>(
  path: string
): Promise<{ ok: boolean; status: number; data: T | null }> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const res = await fetch(`${BACKEND_URL}${path}`, {
      headers: {
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      cache: "no-store",
    });

    const data = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 503, data: null };
  }
}

async function fetchSessionUserDirect(): Promise<AuthenticatedUser | null> {
  const res = await serverBackendFetch<{ user?: AuthenticatedUser }>("/api/auth/me");
  if (!res.ok || !res.data?.user) return null;
  return res.data.user;
}

// React.cache deduplication khusus untuk request dari perangkat iOS
const fetchSessionUserCachedForIOS = cache(fetchSessionUserDirect);

export async function getServerSessionUser(): Promise<AuthenticatedUser | null> {
  const headerStore = await headers();
  const ua = headerStore.get("user-agent");
  if (isIOSUserAgent(ua)) {
    return fetchSessionUserCachedForIOS();
  }
  return fetchSessionUserDirect();
}
