import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { getServerStoreSettings, saveServerStoreSettings } from "@/lib/settings-store";
import { recordAdminAuditLog } from "@/lib/audit-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getServerStoreSettings();
    return NextResponse.json({ success: true, settings });
  } catch (err: any) {
    console.error("GET /api/settings error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load store settings" },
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
    const saved = await saveServerStoreSettings(body.settings || body);

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "UPDATE_STORE_SETTINGS",
      entityType: "store_settings",
      summary: `Updated store configuration (${saved.storeName}, Free Shipping >= Rs. ${saved.freeShippingThreshold})`,
    });

    return NextResponse.json({ success: true, settings: saved });
  } catch (err: any) {
    console.error("POST /api/settings error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save store settings" },
      { status: 500 }
    );
  }
}
