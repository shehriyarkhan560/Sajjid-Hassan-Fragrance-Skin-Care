import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  getServerCustomPerfumes,
  saveServerCustomPerfume,
  deleteServerCustomPerfume,
} from "@/lib/custom-studio-store";

export const dynamic = "force-dynamic";

// GET /api/custom-perfumes?activeOnly=true
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const typeFilter = searchParams.get("type")?.toLowerCase();

    let perfumes = await getServerCustomPerfumes(activeOnly);
    if (typeFilter && typeFilter !== "all") {
      perfumes = perfumes.filter((p) => p.perfumeType.toLowerCase().includes(typeFilter));
    }

    return NextResponse.json({ success: true, perfumes });
  } catch (err: any) {
    console.error("GET /api/custom-perfumes error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load custom perfumes" },
      { status: 500 }
    );
  }
}

// POST /api/custom-perfumes - Create or update a custom perfume (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
    }

    const body = await request.json();
    if (!body?.name?.trim()) {
      return NextResponse.json({ success: false, error: "Perfume name is required." }, { status: 400 });
    }

    const saved = await saveServerCustomPerfume(body);
    return NextResponse.json({ success: true, perfume: saved });
  } catch (err: any) {
    console.error("POST /api/custom-perfumes error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save custom perfume" },
      { status: 500 }
    );
  }
}

// DELETE /api/custom-perfumes?id=...
export async function DELETE(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Perfume id is required." }, { status: 400 });
    }

    await deleteServerCustomPerfume(id);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/custom-perfumes error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete custom perfume" },
      { status: 500 }
    );
  }
}
