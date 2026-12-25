import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import { getDefaultHomeForRole } from "@/lib/roles";
import JournalsClient from "@/components/JournalsClient";

export const dynamic = "force-dynamic";

export default async function JournalsPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");
  if (user.role !== "ORANG_TUA" && user.role !== "GURU") {
    redirect(getDefaultHomeForRole(user.role));
  }

  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Memuat jurnal...</div>}>
      <JournalsClient role={user.role} />
    </Suspense>
  );
}
