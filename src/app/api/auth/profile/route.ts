import { NextRequest, NextResponse } from "next/server";
import {
  verifySessionToken,
  findUserById,
  updateUserProfile,
  changeUserPassword,
  sanitizeUser,
} from "@/lib/auth-server";

function getAuthenticatedUserId(request: NextRequest): string | null {
  const cookieToken = request.cookies.get("sh_auth_token")?.value;
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  const token = cookieToken || headerToken;
  if (!token) return null;
  const session = verifySessionToken(token);
  return session?.userId || null;
}

export async function PATCH(request: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(request);
    if (!userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, fullName, phone, whatsapp, currentPassword, newPassword } = body;

    if (action === "change_password") {
      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { success: false, error: "Current password and new password are required." },
          { status: 400 }
        );
      }
      const res = await changeUserPassword(userId, currentPassword, newPassword);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: "Password updated successfully." });
    }

    // Default: update profile details
    const res = await updateUserProfile(userId, { fullName, phone, whatsapp });
    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, user: res.user });
  } catch (err: any) {
    console.error("PATCH /api/auth/profile error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
