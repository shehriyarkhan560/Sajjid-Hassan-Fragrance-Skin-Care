import { NextRequest, NextResponse } from "next/server";
import { confirmAdminEmailChange } from "@/lib/admin-invite-server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = String(body.token || "").trim();
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Email confirmation token is required." },
        { status: 400 }
      );
    }

    const result = await confirmAdminEmailChange(token);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    const res = NextResponse.json({
      success: true,
      newEmail: result.newEmail,
      message: "Email address changed successfully. Please sign in with your new email address.",
    });
    res.cookies.set("sh_auth_token", "", {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
    return res;
  } catch (err: any) {
    console.error("POST /api/admin/account/confirm-email error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to confirm email change." },
      { status: 500 }
    );
  }
}
