// src/app/(instructor)/layout.tsx
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const session = await getAuthSession();
  if (!session || !["ADMIN", "INSTRUCTOR"].includes(session.user.role)) {
    redirect("/dashboard");
  }
  return <DashboardShell>{children}</DashboardShell>;
}
