import { NextRequest, NextResponse } from "next/server";
import { registerCustomer } from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fullName, email, phone, password } = body;

    if (!fullName || !email || !phone || !password) {
      return NextResponse.json(
        { success: false, error: "Full Name, Email, Phone Number, and Password are all required." },
        { status: 400 }
      );
    }

    const result = await registerCustomer({ fullName, email, phone, password });
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    const response = NextResponse.json({
      success: true,
      user: result.user,
      token: result.token,
    });

    if (result.token) {
      response.cookies.set("sh_auth_token", result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      });
    }

    return response;
  } catch (err: any) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}
