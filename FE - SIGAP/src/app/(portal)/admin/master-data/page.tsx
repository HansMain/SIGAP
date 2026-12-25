import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import { getDefaultHomeForRole } from "@/lib/roles";
import MasterDataClient from "@/components/MasterDataClient";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");
  if (user.role !== "ADMIN_SEKOLAH") {
    redirect(getDefaultHomeForRole(user.role));
  }

  return <MasterDataClient />;
}
