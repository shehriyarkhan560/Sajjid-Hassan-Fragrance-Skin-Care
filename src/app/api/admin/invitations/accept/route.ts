import { NextRequest, NextResponse } from "next/server";
import {
  validateAdminInvitationToken,
  registerInvitedAdmin,
  resolveAppBaseUrl,
} from "@/lib/admin-invite-server";

export const dynamic = "force-dynamic";

// GET /api/admin/invitations/accept?token=... - Validate invite token before showing registration form
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") || "";
  const result = await validateAdminInvitationToken(token);

  if (!result.valid) {
    return NextResponse.json({ success: false, ...result }, { status: 400 });
  }

  return NextResponse.json({ success: true, ...result });
}

// POST /api/admin/invitations/accept - Register invited owner/admin (account inactive until email verified!)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, fullName, email, phone, password } = body || {};

    if (!token || !fullName || !email || !password) {
      return NextResponse.json(
        { success: false, error: "Invitation token, full name, email, and password are required." },
        { status: 400 }
      );
    }

    const result = await registerInvitedAdmin({
      token: String(token),
      fullName: String(fullName),
      email: String(email),
      phone: phone ? String(phone) : undefined,
      password: String(password),
      appUrl: resolveAppBaseUrl(request),
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/admin/invitations/accept error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to complete admin registration." },
      { status: 500 }
    );
  }
}
