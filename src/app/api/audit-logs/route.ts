import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { getServerAuditLogs } from "@/lib/audit-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit") || 50)));
    const logs = await getServerAuditLogs(limit);

    return NextResponse.json({ success: true, logs });
  } catch (err: any) {
    console.error("GET /api/audit-logs error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load audit logs" },
      { status: 500 }
    );
  }
}
