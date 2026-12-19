import { NextRequest, NextResponse } from "next/server";
import { verifyAdminEmailToken } from "@/lib/admin-invite-server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = String(body.token || "").trim();
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Verification token is required." },
        { status: 400 }
      );
    }

    const result = await verifyAdminEmailToken(token);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      email: result.email,
      message: "Email address verified. Your Administrator account is now active!",
    });
  } catch (err: any) {
    console.error("POST /api/admin/verify-email error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Email verification failed." },
      { status: 500 }
    );
  }
}
