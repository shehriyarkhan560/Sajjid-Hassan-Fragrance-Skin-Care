import { NextRequest, NextResponse } from "next/server";
import {
  getServerPaymentVerifications,
  saveServerPaymentVerification,
  PaymentVerificationRecord,
} from "@/lib/server-store";
import { requireAdminFromRequest } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

// GET /api/payment-verifications (Admin only)
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    let records = await getServerPaymentVerifications();

    if (status && status !== "ALL") {
      records = records.filter((r) => r.verificationStatus === status);
    }

    return NextResponse.json({ success: true, verifications: records });
  } catch (err: any) {
    console.error("GET /api/payment-verifications error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/payment-verifications (Submit or update verification status)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.orderNumber || !body.paymentAmount) {
      return NextResponse.json(
        { success: false, error: "Order number and payment amount are required." },
        { status: 400 }
      );
    }

    const record: PaymentVerificationRecord = {
      id: body.id || `pv-${Date.now()}`,
      orderId: body.orderId || body.orderNumber,
      orderNumber: body.orderNumber,
      customerName: body.customerName || "Customer",
      customerPhone: body.customerPhone || "03000000000",
      paymentMethod: body.paymentMethod || "Bank Transfer",
      paymentAmount: Number(body.paymentAmount),
      transactionId: body.transactionId || undefined,
      receiptUrl: body.receiptUrl || undefined,
      submissionDate: body.submissionDate || new Date().toISOString(),
      verificationStatus: body.verificationStatus || "Unverified",
      verifiedAt: body.verificationStatus === "Verified" ? new Date().toISOString() : undefined,
      verifiedBy: body.verifiedBy || undefined,
      internalNotes: body.internalNotes || undefined,
    };

    const saved = await saveServerPaymentVerification(record);
    return NextResponse.json({ success: true, verification: saved });
  } catch (err: any) {
    console.error("POST /api/payment-verifications error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
