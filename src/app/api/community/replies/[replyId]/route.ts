import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Delete own comment (or admin can delete any). */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { replyId: string } },
) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reply = await prisma.communityReply.findUnique({
    where: { id: params.replyId },
    select: { id: true, userId: true, postId: true },
  });
  if (!reply) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }

  const isOwner = reply.userId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "You can only delete your own comments" }, { status: 403 });
  }

  await prisma.communityReply.delete({ where: { id: reply.id } });
  return NextResponse.json({
    data: { deleted: true, postId: reply.postId },
    message: "Comment deleted",
  });
}
