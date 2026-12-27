import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { requestAdminEmailChange, resolveAppBaseUrl } from "@/lib/admin-invite-server";

export async function POST(request: NextRequest) {
  const auth = await requireAdminFromRequest(request);
  if (!auth.authorized || !auth.userId) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const currentPassword = String(body.currentPassword || "");
    const newEmail = String(body.newEmail || "").trim();

    if (!currentPassword || !newEmail) {
      return NextResponse.json(
        { success: false, error: "Current password and new email address are required." },
        { status: 400 }
      );
    }

    const result = await requestAdminEmailChange({
      adminUserId: auth.userId,
      currentPassword,
      newEmail,
      appUrl: resolveAppBaseUrl(request),
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("POST /api/admin/account/change-email error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to request email change." },
      { status: 500 }
    );
  }
}
