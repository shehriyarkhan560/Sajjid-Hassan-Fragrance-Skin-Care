import { NextRequest, NextResponse } from "next/server";

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/admin/accept-invite",
  "/admin/verify-email",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/confirm-email",
]);
const ADMIN_LOGIN_PATH = "/admin/login";

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function getEdgeSigningSecret(): Promise<string | null> {
  const explicit = process.env.AUTH_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;

  const fallbackKey =
    process.env.ADMIN_INVITE_BOOTSTRAP_KEY?.trim() || process.env.ADMIN_SECRET_KEY?.trim();
  if (fallbackKey && fallbackKey.length >= 8) {
    const data = new TextEncoder().encode(`${fallbackKey}:sh-session-signing-v1`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return uint8ArrayToBase64Url(new Uint8Array(digest));
  }

  return null;
}

async function verifyAdminCookieEdge(token: string | undefined): Promise<boolean> {
  if (!token || !token.includes(".")) return false;
  const secret = await getEdgeSigningSecret();
  if (!secret) return false;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [payloadStr, signature] = parts;

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payloadStr));
    const expectedSig = uint8ArrayToBase64Url(new Uint8Array(sigBuf));

    if (!timingSafeEqualStr(signature, expectedSig)) return false;

    const payloadBytes = base64UrlToUint8Array(payloadStr);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));

    if (!payload || typeof payload !== "object") return false;
    if (Date.now() > Number(payload.exp || 0)) return false;
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect all /admin routes except explicitly allowed auth/invitation pages
  if (pathname.startsWith("/admin") && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    const token = request.cookies.get("sh_auth_token")?.value;
    const isAdmin = await verifyAdminCookieEdge(token);

    if (!isAdmin) {
      const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url);
      if (pathname !== "/admin") {
        loginUrl.searchParams.set("redirect", pathname);
      }
      const response = NextResponse.redirect(loginUrl);
      // Clear invalid cookie if one existed
      if (token) {
        response.cookies.set("sh_auth_token", "", {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 0,
        });
      }
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
