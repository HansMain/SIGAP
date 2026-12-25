import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import { getDefaultHomeForRole } from "@/lib/roles";
import RecommendationsClient from "@/components/RecommendationsClient";

export const dynamic = "force-dynamic";

export default async function RecommendationsPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");
  if (user.role !== "ORANG_TUA") {
    redirect(getDefaultHomeForRole(user.role));
  }

  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Memuat rekomendasi...</div>}>
      <RecommendationsClient />
    </Suspense>
  );
}
