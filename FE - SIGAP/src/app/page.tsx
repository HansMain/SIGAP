import { redirect } from "next/navigation";
import { getServerSessionUser, serverBackendFetch } from "@/lib/api";
import { getDefaultHomeForRole } from "@/lib/roles";
import LoginView from "@/components/LoginView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getServerSessionUser();
  if (user) {
    redirect(getDefaultHomeForRole(user.role));
  }

  const schoolRes = await serverBackendFetch<{ school?: { name: string } }>("/api/public/school");
  const schoolName = schoolRes.data?.school?.name || "Portal Sekolah SIGAP";

  return <LoginView schoolName={schoolName} />;
}
