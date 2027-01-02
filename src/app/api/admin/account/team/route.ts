import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { listAdminUsers, toggleAdminAccountActive } from "@/lib/admin-invite-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminFromRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }
  return NextResponse.json({
    success: true,
    admins: await listAdminUsers(),
    currentUserId: auth.userId,
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminFromRequest(request);
  if (!auth.authorized || !auth.userId) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const targetId = String(body.userId || "").trim();
    const isActive = Boolean(body.isActive);

    if (!targetId) {
      return NextResponse.json({ success: false, error: "Target user ID is required." }, { status: 400 });
    }

    const result = await toggleAdminAccountActive(auth.userId, targetId, isActive);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json({ success: true, user: result.user, admins: await listAdminUsers() });
  } catch (err: any) {
    console.error("PATCH /api/admin/account/team error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update administrator account." },
      { status: 500 }
    );
  }
}
