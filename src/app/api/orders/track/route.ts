import { NextRequest, NextResponse } from "next/server";
import { getServerOrders } from "@/lib/server-store";

export const dynamic = "force-dynamic";

// GET /api/orders/track?orderNumber=...&phone=...
// Secure endpoint: verifies phone number matches order to prevent unauthorized access
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("orderNumber")?.trim();
    const phone = searchParams.get("phone")?.trim();

    if (!orderNumber || !phone) {
      return NextResponse.json(
        { success: false, error: "Both Order Number and Registered Phone Number are required." },
        { status: 400 }
      );
    }

    const orders = await getServerOrders();
    const order = orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber.toUpperCase() ||
        o.id.toUpperCase() === orderNumber.toUpperCase()
    );

    if (!order) {
      return NextResponse.json(
        { success: false, error: "No order found matching the provided Order Number." },
        { status: 404 }
      );
    }

    // Clean phone numbers for flexible matching
    const cleanOrderPhone = order.customerPhone.replace(/\D/g, "");
    const cleanInputPhone = phone.replace(/\D/g, "");

    const phoneMatches =
      cleanOrderPhone.endsWith(cleanInputPhone) ||
      cleanInputPhone.endsWith(cleanOrderPhone) ||
      cleanOrderPhone === cleanInputPhone;

    if (!phoneMatches) {
      return NextResponse.json(
        {
          success: false,
          error: "Phone number verification failed. Please enter the phone number used at checkout.",
        },
        { status: 403 }
      );
    }

    // Return sanitized tracking payload
    return NextResponse.json({
      success: true,
      order: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus || "Pending",
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        city: order.city,
        courierInfo: order.courierInfo || null,
        itemsCount: order.items.length,
        totalAmount: order.totalAmount,
        statusHistory: order.statusHistory || [],
        items: order.items.map((it) => ({
          productName: it.productName,
          quantity: it.quantity,
          variantDetails: it.variantDetails,
          imageUrl: it.imageUrl,
        })),
      },
    });
  } catch (err: any) {
    console.error("GET /api/orders/track error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
