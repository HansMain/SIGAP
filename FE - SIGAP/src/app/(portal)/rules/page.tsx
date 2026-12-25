import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import { getDefaultHomeForRole } from "@/lib/roles";
import RulesClient from "@/components/RulesClient";

export const dynamic = "force-dynamic";

export default async function RulesPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");
  if (user.role !== "ADMIN_SEKOLAH" && user.role !== "GURU") {
    redirect(getDefaultHomeForRole(user.role));
  }

  return <RulesClient role={user.role} />;
}
