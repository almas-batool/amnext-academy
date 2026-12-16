import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { codingAllowanceMessage, getCodingAllowance } from "@/lib/coding-allowance";

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allowance = await getCodingAllowance(session.user.id);
  return NextResponse.json({
    data: {
      ...allowance,
      message: codingAllowanceMessage(allowance),
    },
  });
}
