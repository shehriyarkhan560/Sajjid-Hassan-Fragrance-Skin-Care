import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  getServerOilOptions,
  saveServerOilOption,
  deleteServerOilOption,
  getServerBottles,
  saveServerBottle,
  deleteServerBottle,
  getServerSizes,
  saveServerSize,
  deleteServerSize,
  validateAndCalculateCustomPerfumeServer,
} from "@/lib/custom-studio-store";

// GET /api/custom-perfume/config?activeOnly=true&sizeId=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const sizeFilter = searchParams.get("sizeId") || searchParams.get("sizeMl") || undefined;

    const [oilOptions, bottles, sizes] = await Promise.all([
      getServerOilOptions(activeOnly, sizeFilter),
      getServerBottles(activeOnly),
      getServerSizes(activeOnly),
    ]);

    return NextResponse.json({
      success: true,
      oilOptions,
      bottles,
      sizes,
    });
  } catch (err: any) {
    console.error("GET /api/custom-perfume/config error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load custom perfume configuration" },
      { status: 500 }
    );
  }
}

// POST /api/custom-perfume/config - Save oil option, bottle, or size (Admin only) or validate price (action=calculate)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Public price calculation & compatibility validation endpoint
    if (body?.action === "calculate" && body?.config) {
      const result = await validateAndCalculateCustomPerfumeServer(body.config);
      if (!result.valid) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        config: result.sanitizedConfig,
        unitPrice: result.unitPrice,
      });
    }

    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { type, data } = body;
    if (!type || !data) {
      return NextResponse.json({ success: false, error: "Type and data payload are required" }, { status: 400 });
    }

    if (type === "oil") {
      if (!data.quantityMl || Number(data.quantityMl) <= 0) {
        return NextResponse.json({ success: false, error: "Valid oil quantity in ML is required." }, { status: 400 });
      }
      const saved = await saveServerOilOption(data);
      return NextResponse.json({ success: true, item: saved });
    }

    if (type === "bottle") {
      if (!data.name?.trim() || !data.capacityMl || Number(data.capacityMl) <= 0) {
        return NextResponse.json({ success: false, error: "Bottle name and capacity (ML) are required." }, { status: 400 });
      }
      const saved = await saveServerBottle(data);
      return NextResponse.json({ success: true, item: saved });
    }

    if (type === "size") {
      if (!data.sizeMl || Number(data.sizeMl) <= 0) {
        return NextResponse.json({ success: false, error: "Valid perfume size in ML is required." }, { status: 400 });
      }
      const saved = await saveServerSize(data);
      return NextResponse.json({ success: true, item: saved });
    }

    return NextResponse.json({ success: false, error: `Unknown config type: ${type}` }, { status: 400 });
  } catch (err: any) {
    console.error("POST /api/custom-perfume/config error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Failed to save configuration" }, { status: 500 });
  }
}

// DELETE /api/custom-perfume/config?type=oil|bottle|size&id=...
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    if (!type || !id) {
      return NextResponse.json({ success: false, error: "type and id are required" }, { status: 400 });
    }

    if (type === "oil") {
      await deleteServerOilOption(id);
      return NextResponse.json({ success: true });
    }
    if (type === "bottle") {
      await deleteServerBottle(id);
      return NextResponse.json({ success: true });
    }
    if (type === "size") {
      await deleteServerSize(id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: `Unknown config type: ${type}` }, { status: 400 });
  } catch (err: any) {
    console.error("DELETE /api/custom-perfume/config error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Failed to delete item" }, { status: 500 });
  }
}
