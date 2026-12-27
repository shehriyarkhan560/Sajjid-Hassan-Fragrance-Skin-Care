import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  getServerGiftBundles,
  saveServerGiftBundle,
  deleteServerGiftBundle,
} from "@/lib/bundles-store";

// GET /api/gift-bundles?activeOnly=true&categorySlug=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const categorySlug = searchParams.get("categorySlug") || undefined;

    const bundles = await getServerGiftBundles({ activeOnly, categorySlug });
    return NextResponse.json({ success: true, bundles });
  } catch (err: any) {
    console.error("GET /api/gift-bundles error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch gift bundles" },
      { status: 500 }
    );
  }
}

// POST /api/gift-bundles - Create or update gift bundle (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await request.json();
    if (!body?.name?.trim() || !body?.category?.trim()) {
      return NextResponse.json(
        { success: false, error: "Bundle name and category are required." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please include at least one product in the gift bundle." },
        { status: 400 }
      );
    }

    const saved = await saveServerGiftBundle(body);
    return NextResponse.json({ success: true, bundle: saved });
  } catch (err: any) {
    console.error("POST /api/gift-bundles error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save gift bundle" },
      { status: 500 }
    );
  }
}

// DELETE /api/gift-bundles?id=...
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Bundle id is required." }, { status: 400 });
    }

    await deleteServerGiftBundle(id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/gift-bundles error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete gift bundle" },
      { status: 500 }
    );
  }
}
