import { NextRequest, NextResponse } from "next/server";
import { validateCouponCode } from "@/lib/server-store";

// POST /api/coupons/validate
export async function POST(request: NextRequest) {
  try {
    const { code, subtotal, categorySlugs } = await request.json();

    if (!code) {
      return NextResponse.json({ valid: false, message: "Please provide a coupon code." }, { status: 400 });
    }

    const result = await validateCouponCode(code, Number(subtotal || 0), categorySlugs);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("POST /api/coupons/validate error:", err);
    return NextResponse.json({ valid: false, message: err?.message || "Server error validating coupon." }, { status: 500 });
  }
}
