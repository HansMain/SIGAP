import { redirect } from "next/navigation";
import { getServerSessionUser, serverBackendFetch } from "@/lib/api";
import DashboardView, {
  type AdminDashboardPayload,
  type ParentDashboardPayload,
  type TeacherDashboardPayload,
} from "@/components/DashboardView";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getServerSessionUser();
  if (!user) redirect("/");

  if (user.role === "KEPALA_SEKOLAH") {
    redirect("/monitoring");
  }

  const res = await serverBackendFetch<
    AdminDashboardPayload | TeacherDashboardPayload | ParentDashboardPayload
  >("/api/dashboard");

  if (!res.ok || !res.data) {
    return (
      <div className="bg-white rounded-[24px] border border-red-200 p-8 text-center text-sm text-red-800">
        Tidak dapat terhubung ke layanan Backend (BE - SIGAP). Pastikan server backend berjalan di port 4000.
      </div>
    );
  }

  return (
    <DashboardView
      userName={user.name}
      schoolName={user.school.name}
      data={res.data}
    />
  );
}
