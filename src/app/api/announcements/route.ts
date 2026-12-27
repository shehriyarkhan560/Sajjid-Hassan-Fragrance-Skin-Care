import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  getServerAnnouncements,
  saveServerAnnouncements,
} from "@/lib/announcements-store";
import { recordAdminAuditLog } from "@/lib/audit-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = await getServerAnnouncements();
    return NextResponse.json({
      success: true,
      items: payload.items,
      settings: payload.settings,
      updatedAt: payload.updatedAt,
    });
  } catch (err: any) {
    console.error("GET /api/announcements error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load announcements" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await request.json();
    const saved = await saveServerAnnouncements({
      items: body.items,
      settings: body.settings,
    });

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "UPDATE_ANNOUNCEMENTS",
      entityType: "announcements",
      summary: `Updated ${saved.items.length} announcement(s) (${saved.settings.direction.toUpperCase()}, ${saved.settings.speedSeconds}s)`,
    });

    return NextResponse.json({
      success: true,
      items: saved.items,
      settings: saved.settings,
      updatedAt: saved.updatedAt,
    });
  } catch (err: any) {
    console.error("POST /api/announcements error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save announcements" },
      { status: 500 }
    );
  }
}
