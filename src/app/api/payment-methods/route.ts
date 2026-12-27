import { NextRequest, NextResponse } from "next/server";
import {
  getServerPaymentMethods,
  saveServerPaymentMethod,
  deleteServerPaymentMethod,
} from "@/lib/server-store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { PaymentMethodConfig } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/payment-methods
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    let methods = await getServerPaymentMethods();

    if (activeOnly) {
      methods = methods.filter((m) => m.isActive);
    }

    return NextResponse.json({ success: true, methods });
  } catch (err: any) {
    console.error("GET /api/payment-methods error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/payment-methods (Create or update - Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const body: PaymentMethodConfig = await request.json();

    if (!body || !body.name || !body.type) {
      return NextResponse.json(
        { success: false, error: "Payment method name and type are required." },
        { status: 400 }
      );
    }

    if (!body.id) {
      body.id = `pm-${body.type}-${Date.now()}`;
    }

    const updated = await saveServerPaymentMethod(body);
    return NextResponse.json({ success: true, methods: updated, method: body });
  } catch (err: any) {
    console.error("POST /api/payment-methods error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// DELETE /api/payment-methods?id=... (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Payment method id is required." }, { status: 400 });
    }

    const updated = await deleteServerPaymentMethod(id);
    return NextResponse.json({ success: true, methods: updated });
  } catch (err: any) {
    console.error("DELETE /api/payment-methods error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
