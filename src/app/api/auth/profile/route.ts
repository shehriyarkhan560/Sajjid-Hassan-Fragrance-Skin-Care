import { NextRequest, NextResponse } from "next/server";
import {
  verifySessionToken,
  findUserById,
  updateUserProfile,
  changeUserPassword,
  createSessionToken,
  getUserPasswordFingerprint,
  sanitizeUser,
} from "@/lib/auth-server";

function getAuthenticatedUserId(request: NextRequest): string | null {
  const cookieToken = request.cookies.get("sh_auth_token")?.value;
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  const token = cookieToken || headerToken;
  if (!token) return null;
  const session = verifySessionToken(token);
  if (!session?.userId) return null;
  const user = findUserById(session.userId);
  if (!user) return null;
  if (session.fp && session.fp !== getUserPasswordFingerprint(user)) {
    return null;
  }
  return session.userId;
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
      const updatedUser = findUserById(userId);
      const response = NextResponse.json({ success: true, message: "Password updated successfully." });
      if (updatedUser) {
        const newToken = createSessionToken(
          sanitizeUser(updatedUser),
          false,
          getUserPasswordFingerprint(updatedUser)
        );
        const isHttps =
          request.headers.get("x-forwarded-proto") === "https" ||
          request.url.startsWith("https://") ||
          process.env.NODE_ENV === "production";
        response.cookies.set("sh_auth_token", newToken, {
          httpOnly: true,
          secure: isHttps,
          sameSite: "lax",
          maxAge: 12 * 60 * 60,
          path: "/",
        });
      }
      return response;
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
