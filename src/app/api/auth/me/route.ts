import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, findUserById, sanitizeUser, getUserSavedAddresses } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const cookieToken = request.cookies.get("sh_auth_token")?.value;
    const authHeader = request.headers.get("authorization");
    const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json({ success: false, authenticated: false, user: null }, { status: 200 });
    }

    const session = verifySessionToken(token);
    if (!session) {
      return NextResponse.json({ success: false, authenticated: false, user: null }, { status: 401 });
    }

    const user = findUserById(session.userId);
    if (!user) {
      return NextResponse.json({ success: false, authenticated: false, user: null }, { status: 401 });
    }

    const safeUser = sanitizeUser(user);
    const addresses = getUserSavedAddresses(user.id);
    safeUser.addresses = addresses;

    return NextResponse.json({ success: true, authenticated: true, user: safeUser });
  } catch (err: any) {
    console.error("GET /api/auth/me error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
