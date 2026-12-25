import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import { getDefaultHomeForRole } from "@/lib/roles";
import MonitoringClient from "@/components/MonitoringClient";

export const dynamic = "force-dynamic";

export default async function MonitoringPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");
  if (user.role === "ORANG_TUA") {
    redirect(getDefaultHomeForRole(user.role));
  }

  return <MonitoringClient role={user.role} />;
}
