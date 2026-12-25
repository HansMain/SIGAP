import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import InfoClient from "@/components/InfoClient";

export const dynamic = "force-dynamic";

export default async function InfoPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");

  return <InfoClient role={user.role} currentUserId={user.id} />;
}
