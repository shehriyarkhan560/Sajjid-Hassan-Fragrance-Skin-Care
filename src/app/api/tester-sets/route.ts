import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  getServerTesterSets,
  saveServerTesterSet,
  deleteServerTesterSet,
} from "@/lib/bundles-store";

// GET /api/tester-sets?activeOnly=true&collection=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const collection = searchParams.get("collection") || undefined;

    const testerSets = await getServerTesterSets({ activeOnly, collection });
    return NextResponse.json({ success: true, testerSets });
  } catch (err: any) {
    console.error("GET /api/tester-sets error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch tester sets" },
      { status: 500 }
    );
  }
}

// POST /api/tester-sets - Create or update tester set (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await request.json();
    if (!body?.name?.trim()) {
      return NextResponse.json({ success: false, error: "Tester set name is required." }, { status: 400 });
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please include at least one perfume in the tester set." },
        { status: 400 }
      );
    }

    const saved = await saveServerTesterSet(body);
    return NextResponse.json({ success: true, testerSet: saved });
  } catch (err: any) {
    console.error("POST /api/tester-sets error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save tester set" },
      { status: 500 }
    );
  }
}

// DELETE /api/tester-sets?id=...
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Tester set id is required." }, { status: 400 });
    }

    await deleteServerTesterSet(id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/tester-sets error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete tester set" },
      { status: 500 }
    );
  }
}
