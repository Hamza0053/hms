import { requirePageAuth } from "@/lib/rbac";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageAuth();

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
