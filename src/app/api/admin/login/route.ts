import { NextRequest, NextResponse } from "next/server";
import {
  findUserByEmail,
  verifyPassword,
  createSessionToken,
  getPasswordFingerprintForUser,
  recordAdminLoginTimestamp,
  sanitizeUser,
} from "@/lib/auth-server";
import {
  isAdminSetupCompleted,
  getClientIp,
  getIpLockoutStatus,
  recordFailedAdminLogin,
  clearIpLockout,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const lockout = getIpLockoutStatus(ip);
  return NextResponse.json({
    success: true,
    setupRequired: !isAdminSetupCompleted(),
    lockout,
  });
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdminSetupCompleted()) {
      return NextResponse.json(
        {
          success: false,
          setupRequired: true,
          error: "Administrator setup has not been completed yet.",
        },
        { status: 403 }
      );
    }

    const ip = getClientIp(request);
    const currentLockout = getIpLockoutStatus(ip);
    if (currentLockout.locked) {
      return NextResponse.json(
        {
          success: false,
          locked: true,
          lockedUntil: currentLockout.lockedUntil,
          remainingSeconds: currentLockout.remainingSeconds,
          error: "Too many failed attempts. Administrator login is locked for 30 minutes.",
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rememberMe = Boolean(body.rememberMe);

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Administrator email and password are required." },
        { status: 400 }
      );
    }

    const user = findUserByEmail(email);
    const isValidAdmin =
      user &&
      user.role === "admin" &&
      user.isActive !== false &&
      user.emailVerified !== false &&
      verifyPassword(password, user.salt, user.passwordHash);

    if (!isValidAdmin) {
      const lockout = recordFailedAdminLogin(ip);
      return NextResponse.json(
        {
          success: false,
          locked: true,
          lockedUntil: lockout.lockedUntil,
          remainingSeconds: lockout.remainingSeconds,
          error: "Invalid email or password. Login is locked for 30 minutes.",
        },
        { status: 429 }
      );
    }

    clearIpLockout(ip);
    recordAdminLoginTimestamp(user.id);

    const safeUser = sanitizeUser(user);
    const token = createSessionToken(safeUser, rememberMe, getPasswordFingerprintForUser(user));

    const response = NextResponse.json({
      success: true,
      user: safeUser,
    });

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://") ||
      process.env.NODE_ENV === "production";
    const maxAge = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;

    response.cookies.set("sh_auth_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("POST /api/admin/login error:", err);
    return NextResponse.json(
      { success: false, error: "Authentication service error." },
      { status: 500 }
    );
  }
}
