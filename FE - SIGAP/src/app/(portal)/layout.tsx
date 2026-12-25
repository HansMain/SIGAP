import React from "react";
import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/lib/api";
import PortalShell from "@/components/PortalShell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerSessionUser();
  if (!user) {
    redirect("/");
  }

  return <PortalShell user={user}>{children}</PortalShell>;
}
