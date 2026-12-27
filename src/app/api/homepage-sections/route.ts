import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  enrichHomepageSections,
  getEnrichedHomepageSections,
  getStoredHomepageSections,
  saveHomepageSectionsConfigAsync,
} from "@/lib/homepage-sections-store";
import { getServerProductsList } from "@/lib/custom-studio-store";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { HomepageSectionsConfig } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getEnrichedHomepageSections();
    return NextResponse.json({
      success: true,
      config,
    });
  } catch (err: any) {
    console.error("GET /api/homepage-sections error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load homepage sections" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await request.json();
    const current = getStoredHomepageSections();

    const nextConfig: HomepageSectionsConfig = {
      brands: Array.isArray(body.brands) ? body.brands : current.brands,
      genders: Array.isArray(body.genders) ? body.genders : current.genders,
      notes: Array.isArray(body.notes) ? body.notes : current.notes,
      seasons: Array.isArray(body.seasons) ? body.seasons : current.seasons,
      bestSellerProductIds: Array.isArray(body.bestSellerProductIds)
        ? body.bestSellerProductIds
        : current.bestSellerProductIds,
      hairCare: body.hairCare !== undefined ? body.hairCare : current.hairCare,
      skinCare: body.skinCare !== undefined ? body.skinCare : current.skinCare,
      sectionMeta: body.sectionMeta !== undefined ? body.sectionMeta : current.sectionMeta,
    };

    const saved = await saveHomepageSectionsConfigAsync(nextConfig);
    const products = await getServerProductsList();
    const enriched = enrichHomepageSections(saved, products);

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "UPDATE_HOMEPAGE_SECTIONS",
      entityType: "homepage_sections",
      summary: `Updated homepage sections (${enriched.brands.length} brands, ${enriched.notes.length} notes, ${enriched.seasons.length} seasons)`,
    });

    return NextResponse.json({
      success: true,
      config: enriched,
    });
  } catch (err: any) {
    console.error("POST /api/homepage-sections error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save homepage sections" },
      { status: 500 }
    );
  }
}
