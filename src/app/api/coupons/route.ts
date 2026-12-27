import { NextRequest, NextResponse } from "next/server";
import { getServerCoupons, saveServerCoupon, deleteServerCoupon } from "@/lib/server-store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { Coupon } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/coupons (Admin only)
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const coupons = await getServerCoupons();
    return NextResponse.json({ success: true, coupons });
  } catch (err: any) {
    console.error("GET /api/coupons error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/coupons (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const body: Coupon = await request.json();

    if (!body || !body.code || !body.discountValue) {
      return NextResponse.json({ success: false, error: "Coupon code and discount value are required." }, { status: 400 });
    }

    if (!body.id) {
      body.id = `cpn-${Date.now()}`;
    }

    const updated = await saveServerCoupon(body);
    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "SAVE_COUPON",
      entityType: "coupon",
      entityId: body.id,
      summary: `Saved coupon ${body.code}`,
    });
    return NextResponse.json({ success: true, coupons: updated, coupon: body });
  } catch (err: any) {
    console.error("POST /api/coupons error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// DELETE /api/coupons?id=... (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Coupon id is required." }, { status: 400 });
    }

    const updated = await deleteServerCoupon(id);
    return NextResponse.json({ success: true, coupons: updated });
  } catch (err: any) {
    console.error("DELETE /api/coupons error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
