import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  createAdminInvitation,
  listAdminInvitations,
  revokeAdminInvitation,
  resolveAppBaseUrl,
  verifyDeveloperBootstrapHeader,
} from "@/lib/admin-invite-server";
import { getEmailDeliveryStatus } from "@/lib/email-server";

export const dynamic = "force-dynamic";

// GET /api/admin/invitations - List all admin invitations (Admin only)
export async function GET(request: NextRequest) {
  const auth = await requireAdminFromRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }

  try {
    const invitations = await listAdminInvitations();
    return NextResponse.json({
      success: true,
      invitations,
      emailDelivery: getEmailDeliveryStatus(),
    });
  } catch (err: any) {
    console.error("GET /api/admin/invitations error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load invitations." },
      { status: 500 }
    );
  }
}

// POST /api/admin/invitations - Create a single-use expiring Admin invitation
// Authorized by existing Admin session OR developer x-admin-setup-key header matching ADMIN_INVITE_BOOTSTRAP_KEY
export async function POST(request: NextRequest) {
  const adminAuth = await requireAdminFromRequest(request);
  const isDeveloperBootstrap = !adminAuth.authorized && verifyDeveloperBootstrapHeader(request);

  if (!adminAuth.authorized && !isDeveloperBootstrap) {
    return NextResponse.json(
      {
        success: false,
        error: adminAuth.error || "Administrator authentication or valid setup key required.",
      },
      { status: adminAuth.status || 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const invitedEmail = typeof body.email === "string" ? body.email : undefined;
    const expiresInHours = Number(body.expiresInHours || 48);

    const result = await createAdminInvitation({
      invitedEmail,
      invitedBy: adminAuth.email || "developer-bootstrap",
      expiresInHours,
      appUrl: resolveAppBaseUrl(request),
    });

    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/admin/invitations error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to create invitation." },
      { status: 400 }
    );
  }
}

// DELETE /api/admin/invitations?id=... - Revoke a pending invitation (Admin only)
export async function DELETE(request: NextRequest) {
  const auth = await requireAdminFromRequest(request);
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Invitation ID is required." }, { status: 400 });
    }

    const revoked = await revokeAdminInvitation(id, auth.email || "admin");
    if (!revoked) {
      return NextResponse.json(
        { success: false, error: "Pending invitation not found or already used." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/admin/invitations error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to revoke invitation." },
      { status: 500 }
    );
  }
}
