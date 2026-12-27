import { NextRequest, NextResponse } from "next/server";
import {
  findAdminByEmailAsync,
  verifyPassword,
  createSessionToken,
  getPasswordFingerprintForUser,
  recordAdminLoginTimestampAsync,
  sanitizeUser,
} from "@/lib/auth-server";
import {
  isAdminSetupCompleted,
  getClientIp,
  getIpLockoutStatus,
  recordFailedAdminLogin,
  clearIpLockout,
  getCloudConfigError,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cloudErr = getCloudConfigError();
  if (cloudErr) {
    return NextResponse.json({ success: false, error: cloudErr }, { status: 500 });
  }

  try {
    const ip = getClientIp(request);
    const [setupCompleted, lockout] = await Promise.all([
      isAdminSetupCompleted(),
      getIpLockoutStatus(ip),
    ]);
    return NextResponse.json({
      success: true,
      setupRequired: !setupCompleted,
      lockout,
    });
  } catch (err: any) {
    console.error("GET /api/admin/login error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Database configuration error." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const cloudErr = getCloudConfigError();
    if (cloudErr) {
      return NextResponse.json({ success: false, error: cloudErr }, { status: 500 });
    }

    if (!(await isAdminSetupCompleted())) {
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
    const currentLockout = await getIpLockoutStatus(ip);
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

    const user = await findAdminByEmailAsync(email);
    const isValidAdmin =
      user &&
      user.role === "admin" &&
      user.isActive !== false &&
      user.emailVerified !== false &&
      verifyPassword(password, user.salt, user.passwordHash);

    if (!isValidAdmin) {
      const lockout = await recordFailedAdminLogin(ip);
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

    await clearIpLockout(ip);
    await recordAdminLoginTimestampAsync(user.id);

    const safeUser = sanitizeUser(user);
    const token = createSessionToken(safeUser, rememberMe, getPasswordFingerprintForUser(user));

    const response = NextResponse.json({
      success: true,
      user: safeUser,
    });

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");
    const maxAge = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;

    response.cookies.set("sh_auth_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    return response;
  } catch (err: any) {
    console.error("POST /api/admin/login error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Authentication service error." },
      { status: 500 }
    );
  }
}
