import { NextRequest, NextResponse } from "next/server";
import { getServerCoupons, saveServerCoupon, deleteServerCoupon } from "@/lib/server-store";
import { Coupon } from "@/types";

// GET /api/coupons
export async function GET() {
  try {
    const coupons = await getServerCoupons();
    return NextResponse.json({ success: true, coupons });
  } catch (err: any) {
    console.error("GET /api/coupons error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/coupons
export async function POST(request: NextRequest) {
  try {
    const body: Coupon = await request.json();

    if (!body || !body.code || !body.discountValue) {
      return NextResponse.json({ success: false, error: "Coupon code and discount value are required." }, { status: 400 });
    }

    if (!body.id) {
      body.id = `cpn-${Date.now()}`;
    }

    const updated = await saveServerCoupon(body);
    return NextResponse.json({ success: true, coupons: updated, coupon: body });
  } catch (err: any) {
    console.error("POST /api/coupons error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// DELETE /api/coupons?id=...
export async function DELETE(request: NextRequest) {
  try {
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
