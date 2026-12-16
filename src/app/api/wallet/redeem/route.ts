import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { redeemGiftCard } from "@/lib/wallet";

function userFacingRedeemError(error: unknown) {
  const message = error instanceof Error ? error.message : "Unable to redeem gift card";
  if (/prisma|Transaction API|Transaction not found|invocation/i.test(message)) {
    return "Unable to redeem right now. Please try again in a moment.";
  }
  return message;
}

export async function POST(req: NextRequest) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const code = typeof body.code === "string" ? body.code : "";
    const result = await redeemGiftCard(session.user.id, code);
    return NextResponse.json({
      data: result,
      message: `$${result.credited.toFixed(2)} added to your wallet.`,
    });
  } catch (error) {
    console.error("[wallet/redeem]", error);
    return NextResponse.json({ error: userFacingRedeemError(error) }, { status: 400 });
  }
}
