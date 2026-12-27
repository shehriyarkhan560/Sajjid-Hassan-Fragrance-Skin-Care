import { NextRequest, NextResponse } from "next/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import {
  getServerCustomPerfumes,
  getServerProductsList,
  saveServerCustomPerfume,
  deleteServerCustomPerfume,
} from "@/lib/custom-studio-store";
import { CustomPerfumeProduct } from "@/types";

export const dynamic = "force-dynamic";

// GET /api/custom-perfumes?activeOnly=true
// Merges dedicated custom_perfumes with main catalog products explicitly classified as Arabic/French Perfume
// so adding a perfume once in Admin automatically populates Customize Your Perfume without duplication.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const typeFilter = searchParams.get("type")?.toLowerCase();

    const [customList, catalogProducts] = await Promise.all([
      getServerCustomPerfumes(activeOnly),
      getServerProductsList(),
    ]);

    const seenSlugs = new Set(customList.map((p) => p.slug.toLowerCase()));
    const seenNames = new Set(customList.map((p) => p.name.toLowerCase().trim()));

    const linkedCatalogPerfumes: CustomPerfumeProduct[] = [];
    for (const prod of catalogProducts) {
      if (activeOnly && prod.isActive === false) continue;
      const classification = prod.perfumeClassification || prod.customPerfumeType;
      const isArabicOrFrench =
        classification === "Arabic Perfume" || classification === "French Perfume";
      if (!isArabicOrFrench) continue;

      const slugKey = prod.slug.toLowerCase();
      const nameKey = prod.name.toLowerCase().trim();
      if (seenSlugs.has(slugKey) || seenNames.has(nameKey)) continue;

      seenSlugs.add(slugKey);
      seenNames.add(nameKey);

      linkedCatalogPerfumes.push({
        id: prod.id,
        name: prod.name,
        slug: prod.slug,
        mainImage: prod.images?.[0] || "/images/products/custom-perfume.jpg",
        additionalImages: (prod.images || []).slice(1),
        description: prod.description || prod.shortDescription || "",
        brandName: prod.brand || "Sajid Hassan Signature",
        originalPerfumeReference: prod.referenceNumber || prod.sku || undefined,
        perfumeType: classification,
        fragranceFamily: prod.details?.fragranceFamily || undefined,
        gender: prod.gender || "Unisex",
        price: Number(prod.price || 0),
        isAvailable: prod.isActive !== false && Number(prod.stockQuantity ?? 1) > 0,
        stockQuantity: Number(prod.stockQuantity ?? 10),
        isFeatured: Boolean(prod.isFeatured),
        topNotes: prod.fragranceNotes?.topNotes || [],
        middleNotes: prod.fragranceNotes?.heartNotes || [],
        baseNotes: prod.fragranceNotes?.baseNotes || [],
        fragranceCharacter: prod.fragranceNotes?.fragranceCharacter || undefined,
        scentDescription: prod.shortDescription || undefined,
        longevity: prod.longevity || undefined,
        sillage: prod.sillage || undefined,
        additionalInfo: prod.additionalDetails || undefined,
        displayOrder: prod.displayOrder ?? 999,
      });
    }

    let perfumes: CustomPerfumeProduct[] = [...customList, ...linkedCatalogPerfumes];
    if (typeFilter && typeFilter !== "all") {
      perfumes = perfumes.filter((p) => p.perfumeType.toLowerCase().includes(typeFilter));
    }

    return NextResponse.json(
      { success: true, perfumes },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } }
    );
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
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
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
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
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
