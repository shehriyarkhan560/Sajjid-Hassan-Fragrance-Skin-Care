import { NextRequest, NextResponse } from "next/server";
import { getServerStockMovements, adjustProductStock } from "@/lib/server-store";
import { getAllProducts } from "@/lib/store";

// GET /api/inventory
export async function GET() {
  try {
    const products = getAllProducts();
    const movements = await getServerStockMovements();

    const lowStockThreshold = 5;
    const lowStockProducts = products.filter((p) => p.stockQuantity <= lowStockThreshold);
    const outOfStockProducts = products.filter((p) => p.stockQuantity === 0);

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

// POST /api/inventory (Manual adjustment or restock)
export async function POST(request: NextRequest) {
  try {
    const { productId, delta, changeType = "manual_adjustment", reason } = await request.json();

    if (!productId || delta === undefined) {
      return NextResponse.json({ success: false, error: "Product ID and delta are required." }, { status: 400 });
    }

    const res = await adjustProductStock(productId, Number(delta), changeType, reason || "Admin manual adjustment");
    return NextResponse.json(res);
  } catch (err: any) {
    console.error("POST /api/inventory error:", err);
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}
