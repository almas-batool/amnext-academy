// ─────────────────────────────────────────────────────────────
//  src/app/(dashboard)/layout.tsx
//  Shared shell for all authenticated dashboard pages.
// ─────────────────────────────────────────────────────────────
import { getAuthSession } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import Link from "next/link";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAuthSession();
  if (!session) {
    return (
      <div className="h-screen overflow-hidden bg-background">
        <header className="flex h-16 items-center border-b border-border px-6">
          <Link
            href="/courses"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Back to courses
          </Link>
        </header>
        <main className="h-[calc(100%-4rem)] overflow-hidden p-6">{children}</main>
      </div>
    );
  }

  return <DashboardShell>{children}</DashboardShell>;
}
