import { NextRequest, NextResponse } from "next/server";
import { loginCustomer } from "@/lib/auth-server";

// Basic in-memory sliding-window rate limiter to mitigate brute-force login attempts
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

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const rateKey = `${ip}:${String(email).trim().toLowerCase()}`;

    if (isRateLimited(rateKey)) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many sign-in attempts. Please wait 15 minutes and try again.",
        },
        { status: 429 }
      );
    }

    const result = await loginCustomer({ email, password, rememberMe });
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 401 });
    }

    clearRateLimit(rateKey);

    const response = NextResponse.json({
      success: true,
      user: result.user,
      token: result.token,
    });

    if (result.token) {
      const isHttps =
        request.headers.get("x-forwarded-proto") === "https" ||
        request.url.startsWith("https://");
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
  } catch (err: any) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json(
      { success: false, error: "Authentication service error. Please check server configuration." },
      { status: 500 }
    );
  }
}
