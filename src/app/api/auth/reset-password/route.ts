import { NextRequest, NextResponse } from "next/server";
import { resetPasswordWithTokenOrCode } from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const { email, code, token, newPassword } = await request.json();

    if (!newPassword) {
      return NextResponse.json({ success: false, error: "New password is required." }, { status: 400 });
    }

    if (!code && !token) {
      return NextResponse.json(
        { success: false, error: "Reset verification code or reset token is required." },
        { status: 400 }
      );
    }

    const result = await resetPasswordWithTokenOrCode({ email, code, token, newPassword });
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Your password has been reset successfully. Please log in." });
  } catch (err: any) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
