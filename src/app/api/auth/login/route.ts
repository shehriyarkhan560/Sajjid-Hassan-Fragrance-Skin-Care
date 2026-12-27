import { NextRequest, NextResponse } from "next/server";
import { loginCustomer, findUserByEmail } from "@/lib/auth-server";
import {
  getClientIp,
  getIpLockoutStatus,
  recordFailedAdminLogin,
  clearIpLockout,
} from "@/lib/admin-security";

// Basic in-memory sliding-window rate limiter for customer login attempts
const loginAttempts = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 10;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = (loginAttempts.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_ATTEMPTS) {
    loginAttempts.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  loginAttempts.set(key, timestamps);
  return false;
}

function clearRateLimit(key: string): void {
  loginAttempts.delete(key);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, rememberMe } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email address and password are required." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const cleanEmail = String(email).trim().toLowerCase();
    const targetUser = findUserByEmail(cleanEmail);

    // Enforce strict 30-min IP lockout if targeting an admin account
    if (targetUser?.role === "admin") {
      const lockout = getIpLockoutStatus(ip);
      if (lockout.locked) {
        return NextResponse.json(
          {
            success: false,
            locked: true,
            lockedUntil: lockout.lockedUntil,
            remainingSeconds: lockout.remainingSeconds,
            error: "Too many failed attempts. Administrator login is locked for 30 minutes.",
          },
          { status: 429 }
        );
      }
    }

    const rateKey = `${ip}:${cleanEmail}`;
    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many sign-in attempts. Please wait 15 minutes and try again.",
        },
        { status: 429 }
      );
    }

    const result = await loginCustomer({ email: cleanEmail, password, rememberMe });
    if (!result.success) {
      if (targetUser?.role === "admin") {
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
      return NextResponse.json({ success: false, error: result.error }, { status: 401 });
    }

    clearRateLimit(rateKey);
    if (result.user?.role === "admin") {
      clearIpLockout(ip);
    }

    // Never expose admin session token in JSON body (HttpOnly cookie only)
    const isAdmin = result.user?.role === "admin";
    const response = NextResponse.json({
      success: true,
      user: result.user,
      ...(isAdmin ? {} : { token: result.token }),
    });

    if (result.token) {
      const isHttps =
        request.headers.get("x-forwarded-proto") === "https" ||
        request.url.startsWith("https://") ||
        process.env.NODE_ENV === "production";
      const maxAge = rememberMe ? 7 * 24 * 60 * 60 : 12 * 60 * 60;
      response.cookies.set("sh_auth_token", result.token, {
        httpOnly: true,
        secure: isHttps,
        sameSite: "lax",
        maxAge,
        path: "/",
      });
    }

    return response;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json(
      { success: false, error: "Authentication service error. Please check server configuration." },
      { status: 500 }
    );
  }
}
