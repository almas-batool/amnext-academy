import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function syncUpvotes(postId: string) {
  const real = await prisma.postVote.count({
    where: { postId, value: 1 },
  });
  await prisma.communityPost.update({
    where: { id: postId },
    data: { upvotes: real },
  });
  return real;
}

export async function POST(
  req: NextRequest,
  { params }: { params: { postId: string } },
) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const postId = params.postId;
    const userId = session.user.id;

    const post = await prisma.communityPost.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    let value = 1;
    const body = await req.json().catch(() => ({} as { value?: number }));
    if (body?.value === 1 || body?.value === -1) value = body.value;

    const existing = await prisma.postVote.findUnique({
      where: { postId_userId: { postId, userId } },
    });

    let voted = false;

    if (existing) {
      if (existing.value === value) {
        // Toggle off
        await prisma.postVote.delete({ where: { id: existing.id } });
        voted = false;
      } else {
        await prisma.postVote.update({
          where: { id: existing.id },
          data: { value },
        });
        voted = value === 1;
      }
    } else {
      try {
        await prisma.postVote.create({
          data: { postId, userId, value },
        });
        voted = value === 1;
      } catch (error: unknown) {
        // Double-click race: vote already exists — treat as toggle off
        const code = (error as { code?: string })?.code;
        if (code === "P2002") {
          const again = await prisma.postVote.findUnique({
            where: { postId_userId: { postId, userId } },
          });
          if (again) {
            await prisma.postVote.delete({ where: { id: again.id } });
          }
          voted = false;
        } else {
          throw error;
        }
      }
    }

    const upvotes = await syncUpvotes(postId);

    return NextResponse.json({
      data: {
        upvotes,
        voted,
        value: voted ? value : 0,
      },
      message: voted ? "Liked" : "Like removed",
    });
  } catch (error) {
    console.error("[community/vote]", error);
    return NextResponse.json(
      { error: "Unable to update like. Please try again." },
      { status: 500 },
    );
  }
}
