// ─────────────────────────────────────────────────────────────
//  src/components/layout/sidebar.tsx
//  Collapsible dashboard sidebar with role-aware nav links.
// ─────────────────────────────────────────────────────────────
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Bot,
  Users2,
  Award,
  Trophy,
  User,
  Settings,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  BarChart3,
  CheckSquare,
  PlusCircle,
  ClipboardCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { APP_NAME } from "@/config/constants";
import { BrandLogo } from "@/components/brand/brand-logo";

const NAV_STUDENT = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/certifications", label: "Certifications", icon: GraduationCap },
  { href: "/trainings", label: "Trainings", icon: BookOpen },
  { href: "/pricing", label: "Plans & Pricing", icon: Award },
  { href: "/coding", label: "Coding Practice", icon: Code2 },
  { href: "/ai-tutor", label: "AI Tutor", icon: Bot },
  { href: "/community", label: "Community", icon: Users2 },
  { href: "/certificates", label: "My Certificates", icon: Award },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/profile", label: "Profile", icon: User },
];

const NAV_INSTRUCTOR = [
  { href: "/instructor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/instructor/create", label: "Create Course", icon: PlusCircle },
  ...NAV_STUDENT,
];

const NAV_ADMIN = [
  { href: "/admin/dashboard", label: "Admin Dashboard", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/submissions", label: "Submissions", icon: CheckSquare },
  { href: "/admin/users", label: "Users", icon: Users2 },
  { href: "/admin/plans", label: "Plans & Offers", icon: Settings },
  {
    href: "/admin/certifications",
    label: "Certifications",
    icon: GraduationCap,
  },
  { href: "/admin/trainings", label: "Trainings", icon: BookOpen },
  {
    href: "/admin/training-enrollments",
    label: "Training enrollments",
    icon: ClipboardCheck,
  },
  { href: "/dashboard", label: "My Dashboard", icon: Settings },
];

export function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const role = session?.user?.role ?? "STUDENT";
  const navItems =
    role === "ADMIN"
      ? NAV_ADMIN
      : role === "INSTRUCTOR"
        ? NAV_INSTRUCTOR
        : NAV_STUDENT;

  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 240 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="relative z-20 flex h-screen shrink-0 flex-col border-r border-border bg-card"
    >
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center gap-3 overflow-hidden border-b border-border px-4">
        <BrandLogo size={34} />
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="whitespace-nowrap text-sm font-bold text-foreground"
            >
              <span className="flex flex-col">
                <span>{APP_NAME}</span>
                <span className="text-[8px] font-medium tracking-[0.1em] text-muted-foreground">
                  BY AMERICAN NEXUS T.
                </span>
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto px-2 py-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex items-center gap-3 rounded-md px-2 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="whitespace-nowrap"
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
              {active && !collapsed && (
                <motion.div
                  layoutId="active-pill"
                  className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle — kept inside the sidebar so layout overflow cannot hide it */}
      <div className="shrink-0 border-t border-border p-2">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-lg border-2 border-primary/40 bg-background py-2.5 text-foreground shadow-sm",
            "hover:border-primary hover:bg-primary/10 hover:text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2.5} />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span className="text-xs font-semibold">Collapse</span>
            </>
          )}
        </button>
      </div>
    </motion.aside>
  );
}
