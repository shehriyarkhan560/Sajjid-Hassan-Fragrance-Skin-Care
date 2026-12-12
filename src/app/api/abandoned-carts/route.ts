import { NextRequest, NextResponse } from "next/server";
import { getServerAbandonedCarts, saveServerAbandonedCart } from "@/lib/server-store";
import { AbandonedCart } from "@/types";

// GET /api/abandoned-carts
export async function GET() {
  try {
    const carts = await getServerAbandonedCarts();
    return NextResponse.json({ success: true, carts });
  } catch (err: any) {
    console.error("GET /api/abandoned-carts error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/abandoned-carts
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const cart: AbandonedCart = {
      id: body.id || `ac-${Date.now()}`,
      customerName: body.customerName || undefined,
      customerPhone: body.customerPhone || undefined,
      customerEmail: body.customerEmail || undefined,
      items: body.items || [],
      subtotal: Number(body.subtotal || 0),
      abandonedAt: body.abandonedAt || new Date().toISOString(),
      recovered: Boolean(body.recovered),
      recoveryAttempted: Boolean(body.recoveryAttempted),
      recoveryNotes: body.recoveryNotes || undefined,
    };

    const updated = await saveServerAbandonedCart(cart);
    return NextResponse.json({ success: true, cart, carts: updated });
  } catch (err: any) {
    console.error("POST /api/abandoned-carts error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
