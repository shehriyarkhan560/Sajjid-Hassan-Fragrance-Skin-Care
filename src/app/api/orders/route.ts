import { NextRequest, NextResponse } from "next/server";
import { getServerOrders, saveServerOrder, updateServerOrderStatus } from "@/lib/server-store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { Order, OrderStatus, CourierInfo } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/orders - Fetch orders with server-side filtering (Admin only to protect customer PII)
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.toLowerCase();
    const paymentMethod = searchParams.get("paymentMethod");

    let orders = await getServerOrders();

    if (status && status !== "ALL") {
      orders = orders.filter((o) => o.orderStatus === status);
    }

    if (paymentMethod && paymentMethod !== "ALL") {
      orders = orders.filter((o) => o.paymentMethod.toLowerCase().includes(paymentMethod.toLowerCase()));
    }

    if (search) {
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(search) ||
          o.customerName.toLowerCase().includes(search) ||
          o.customerPhone.includes(search) ||
          o.city.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ success: true, orders });
  } catch (err: any) {
    console.error("GET /api/orders error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/orders - Save new customer order with inventory and status tracking
export async function POST(request: NextRequest) {
  try {
    const orderData: Order = await request.json();

    if (!orderData || !orderData.customerName || !orderData.customerPhone) {
      return NextResponse.json({ error: "Customer details are required" }, { status: 400 });
    }

    // Security: Prevent public clients from spoofing customerId, orderStatus, or paymentStatus
    delete orderData.customerId;
    orderData.orderStatus = orderData.paymentDetails?.transactionId
      ? "Payment Verification Pending"
      : "Pending";
    orderData.paymentStatus = orderData.paymentDetails?.transactionId
      ? "Verification Pending"
      : "Pending";

    // Attach customerId strictly from verified server session cookie/token
    try {
      const { verifySessionToken, extractTokenFromRequest } = await import("@/lib/auth-server");
      const token = extractTokenFromRequest(request);
      if (token) {
        const session = verifySessionToken(token);
        if (session?.userId) {
          orderData.customerId = session.userId;
        }
      }
    } catch {
      // Guest checkout continues safely
    }

    const saved = await saveServerOrder(orderData);
    return NextResponse.json({ success: true, order: saved });
  } catch (err: any) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ error: err?.message || "Failed to save order" }, { status: 500 });
  }
}

// PATCH /api/orders - Update order status, courier info, or notes (Admin only)
export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }
    const { orderId, orderStatus, note, updatedBy, courierInfo } = await request.json();

    if (!orderId || !orderStatus) {
      return NextResponse.json({ success: false, error: "orderId and orderStatus are required." }, { status: 400 });
    }

    const updated = await updateServerOrderStatus(
      orderId,
      orderStatus as OrderStatus,
      note,
      updatedBy,
      courierInfo as CourierInfo
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "UPDATE_ORDER_STATUS",
      entityType: "order",
      entityId: updated.id,
      summary: `Order #${updated.orderNumber} status updated to ${orderStatus}`,
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (err: any) {
    console.error("PATCH /api/orders error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
