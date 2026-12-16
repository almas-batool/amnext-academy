// src/app/(admin)/layout.tsx
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAuthSession();
  if (!session) redirect("/admin/login");
  if (session.user.role !== "ADMIN") redirect("/dashboard");
  return <DashboardShell>{children}</DashboardShell>;
}
