import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, findUserByIdAsync, sanitizeUser, getUserSavedAddresses, getUserPasswordFingerprint } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

function unauthorizedResponse() {
  const res = NextResponse.json(
    { success: false, authenticated: false, user: null },
    { status: 401 }
  );
  res.cookies.set("sh_auth_token", "", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return res;
}

export async function GET(request: NextRequest) {
  try {
    const cookieToken = request.cookies.get("sh_auth_token")?.value;
    const authHeader = request.headers.get("authorization");
    const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : null;
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json({ success: false, authenticated: false, user: null }, { status: 200 });
    }

    const session = verifySessionToken(token);
    if (!session) {
      return unauthorizedResponse();
    }

    const user = await findUserByIdAsync(session.userId);
    if (!user || user.role !== session.role) {
      return unauthorizedResponse();
    }
    if (user.role === "admin" && (user.isActive === false || user.emailVerified === false)) {
      return unauthorizedResponse();
    }
    if (session.fp && session.fp !== getUserPasswordFingerprint(user)) {
      return unauthorizedResponse();
    }

    const safeUser = sanitizeUser(user);
    const addresses = getUserSavedAddresses(user.id);
    safeUser.addresses = addresses;

    return NextResponse.json({ success: true, authenticated: true, user: safeUser });
  } catch (err: any) {
    console.error("GET /api/auth/me error:", err);
    return NextResponse.json({ success: false, error: "Session verification failed." }, { status: 500 });
  }
}
