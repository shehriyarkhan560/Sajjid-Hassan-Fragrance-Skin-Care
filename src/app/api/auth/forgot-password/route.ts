import { NextRequest, NextResponse } from "next/server";
import { createPasswordResetRequest } from "@/lib/auth-server";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ success: false, error: "Email address is required." }, { status: 400 });
    }

    const result = await createPasswordResetRequest(email);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("POST /api/auth/forgot-password error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
