// ─────────────────────────────────────────────────────────────
//  src/components/layout/notification-bell.tsx
//  Dropdown: recent XP + replies on the user's community posts.
// ─────────────────────────────────────────────────────────────
"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Bell, Zap, MessageSquare, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatRelativeTime } from "@/lib/utils";

type NotifItem = {
  id: string;
  kind: "xp" | "reply";
  title: string;
  body: string;
  href: string;
  createdAt: string;
};

export function NotificationBell() {
  const { data: session } = useSession();

  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) throw new Error("Failed to load notifications");
      return r.json() as Promise<{ data: { items: NotifItem[]; unread: number } }>;
    },
    enabled: !!session?.user?.id,
    refetchInterval: 60_000,
  });

  const items = data?.data?.items ?? [];
  const hasItems = items.length > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
          {hasItems ? (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isLoading ? (
          <div className="space-y-2 px-2 py-3">
            <div className="h-10 animate-pulse rounded-md bg-muted" />
            <div className="h-10 animate-pulse rounded-md bg-muted" />
            <div className="h-10 animate-pulse rounded-md bg-muted" />
          </div>
        ) : items.length === 0 ? (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
            No new notifications
          </div>
        ) : (
          items.map((n) => {
            const Icon =
              n.kind === "reply"
                ? MessageSquare
                : n.title.toLowerCase().includes("certificate")
                  ? Award
                  : Zap;
            return (
              <DropdownMenuItem key={n.id} asChild className="cursor-pointer py-2.5">
                <Link href={n.href} className="flex items-start gap-2">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">{n.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{n.body}</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {formatRelativeTime(n.createdAt)}
                    </p>
                  </div>
                </Link>
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
