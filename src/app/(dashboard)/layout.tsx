// ─────────────────────────────────────────────────────────────
//  src/app/(dashboard)/layout.tsx
//  Shared shell for all authenticated dashboard pages.
// ─────────────────────────────────────────────────────────────
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/topnav";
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
          <Link href="/courses" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            Back to courses
          </Link>
        </header>
        <main className="h-[calc(100%-4rem)] overflow-hidden p-6">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopNav />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

