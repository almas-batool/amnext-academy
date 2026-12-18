import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const REASON_LABEL: Record<string, string> = {
  chapter_read: "Chapter completed",
  quiz_pass: "Quiz passed",
  quiz_fail: "Quiz attempt",
  coding_beginner: "Coding practice",
  coding_intermediate: "Coding practice",
  coding_advanced: "Coding practice",
  certification_earned: "Certificate earned",
  community_post_upvoted: "Post upvoted",
  community_answer_accepted: "Answer accepted",
  streak_7_day: "7-day streak",
  streak_30_day: "30-day streak",
  daily_login: "Daily login",
};

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const [xpRows, replies] = await Promise.all([
    prisma.xPTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, points: true, reason: true, createdAt: true },
    }),
    prisma.communityReply.findMany({
      where: {
        post: { userId },
        NOT: { userId },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        createdAt: true,
        body: true,
        user: { select: { name: true } },
        post: { select: { id: true, title: true } },
      },
    }),
  ]);

  const items = [
    ...xpRows.map((row) => ({
      id: `xp-${row.id}`,
      kind: "xp" as const,
      title: REASON_LABEL[row.reason] ?? row.reason.replace(/_/g, " "),
      body: `+${row.points} XP`,
      href: "/achievements",
      createdAt: row.createdAt.toISOString(),
    })),
    ...replies.map((row) => ({
      id: `reply-${row.id}`,
      kind: "reply" as const,
      title: `${row.user?.name ?? "Someone"} replied`,
      body: row.post?.title
        ? `On “${row.post.title}”`
        : row.body.slice(0, 80),
      href: row.post?.id ? `/community/${row.post.id}` : "/community",
      createdAt: row.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .slice(0, 20);

  return NextResponse.json({ data: { items, unread: items.length } });
}
