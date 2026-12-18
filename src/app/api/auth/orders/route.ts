import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, findUserById, getCustomerOrders } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const cookieToken = request.cookies.get("sh_auth_token")?.value;
    const authHeader = request.headers.get("authorization");
    const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
    const token = cookieToken || headerToken;

    if (!token) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const session = verifySessionToken(token);
    if (!session) {
      return NextResponse.json({ success: false, error: "Session invalid or expired" }, { status: 401 });
    }

    const user = findUserById(session.userId);
    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 401 });
    }

    const orders = await getCustomerOrders({
      userId: user.id,
      email: user.email,
      phone: user.phone,
    });

    return NextResponse.json({ success: true, orders });
  } catch (err: any) {
    console.error("GET /api/auth/orders error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
