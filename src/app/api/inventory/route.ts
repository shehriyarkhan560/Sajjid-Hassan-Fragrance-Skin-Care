import { NextRequest, NextResponse } from "next/server";
import { getServerStockMovements, adjustProductStock } from "@/lib/server-store";
import { getServerProductsList } from "@/lib/custom-studio-store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";

export const dynamic = "force-dynamic";

// GET /api/inventory (Admin only - uses authoritative server product store)
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const [products, movements] = await Promise.all([
      getServerProductsList(),
      getServerStockMovements(),
    ]);

    const lowStockThreshold = 5;
    const lowStockProducts = products.filter((p) => p.isActive !== false && p.stockQuantity <= lowStockThreshold);
    const outOfStockProducts = products.filter((p) => p.isActive !== false && p.stockQuantity === 0);

    return NextResponse.json({
      success: true,
      summary: {
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
      },
      lowStockProducts,
      outOfStockProducts,
      movements,
    });
  } catch (err: any) {
    console.error("GET /api/inventory error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

// POST /api/inventory (Admin manual stock adjustment or restock)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { productId, delta, changeType = "manual_adjustment", reason } = await request.json();

    if (!productId || delta === undefined) {
      return NextResponse.json({ success: false, error: "Product ID and delta are required." }, { status: 400 });
    }

    const res = await adjustProductStock(productId, Number(delta), changeType, reason || "Admin manual adjustment");
    if (res.success) {
      await recordAdminAuditLog({
        actorEmail: auth.email,
        action: "ADJUST_STOCK",
        entityType: "inventory",
        entityId: productId,
        summary: `Adjusted stock by ${Number(delta) >= 0 ? `+${delta}` : delta} (new stock: ${res.newStock})`,
      });
    }
    return NextResponse.json(res);
  } catch (err: any) {
    console.error("POST /api/inventory error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
