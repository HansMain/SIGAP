import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import AssessmentsClient from "@/components/AssessmentsClient";

export const dynamic = "force-dynamic";

export default async function AssessmentsPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");

  return <AssessmentsClient role={user.role} />;
}
