import { NextRequest, NextResponse } from "next/server";
import { confirmAdminPasswordReset } from "@/lib/admin-invite-server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = String(body.token || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!token || !newPassword) {
      return NextResponse.json(
        { success: false, error: "Reset token and new password are required." },
        { status: 400 }
      );
    }

    const result = await confirmAdminPasswordReset(token, newPassword);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    const res = NextResponse.json({
      success: true,
      message: "Password updated successfully. All previous sessions have been signed out.",
    });
    // Clear current cookie so admin signs in fresh with new password
    res.cookies.set("sh_auth_token", "", {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
    return res;
  } catch (err: any) {
    console.error("POST /api/admin/password-reset/confirm error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Password reset failed." },
      { status: 500 }
    );
  }
}
