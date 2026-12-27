import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  isSupabaseServerConfigured,
  createServerClient,
  getSupabaseConfigDiagnostics,
} from "@/lib/supabase/server";
import { INITIAL_PRODUCTS } from "@/lib/data/products";
import { getServerProductsList } from "@/lib/custom-studio-store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { Product } from "@/types";

export const dynamic = "force-dynamic";

const DATA_DIR = path.join(process.cwd(), "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");

function isServerlessReadOnly(): boolean {
  return Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function writeLocalProducts(products: Product[]) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), "utf-8");
}

function readLocalProducts(): Product[] {
  if (!fs.existsSync(PRODUCTS_FILE)) {
    writeLocalProducts(INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  }
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, "utf-8");
    return JSON.parse(raw) as Product[];
  } catch {
    return INITIAL_PRODUCTS;
  }
}

async function syncProductRelationsInSupabase(
  supabase: ReturnType<typeof createServerClient>,
  productId: string,
  noteIds: string[],
  seasonIds: string[]
) {
  try {
    await supabase.from("product_notes").delete().eq("product_id", productId);
    if (noteIds.length > 0) {
      await supabase.from("product_notes").insert(
        noteIds.map((note_id) => ({ product_id: productId, note_id }))
      );
    }
  } catch (e) {
    console.warn("product_notes junction sync skipped (run migration_v5):", e);
  }

  try {
    await supabase.from("product_seasons").delete().eq("product_id", productId);
    if (seasonIds.length > 0) {
      await supabase.from("product_seasons").insert(
        seasonIds.map((season_id) => ({ product_id: productId, season_id }))
      );
    }
  } catch (e) {
    console.warn("product_seasons junction sync skipped (run migration_v5):", e);
  }
}

// GET /api/products - Retrieve products (Supabase if configured, otherwise data/products.json)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const customizableOnly = searchParams.get("customizableOnly") === "true";
    const collection = searchParams.get("collection")?.toLowerCase();

    let products = await getServerProductsList();

    if (activeOnly) {
      products = products.filter((p) => p.isActive !== false);
    }

    if (customizableOnly) {
      products = products.filter(
        (p) =>
          p.isCustomizable ||
          p.customPerfumeType ||
          p.perfumeClassification === "Arabic Perfume" ||
          p.perfumeClassification === "French Perfume" ||
          p.category === "French Perfumes" ||
          p.category === "Arabic Perfumes" ||
          p.categorySlug === "french-perfumes" ||
          p.categorySlug === "arabic-perfumes" ||
          p.categorySlug === "customized-perfumes"
      );
    }

    if (collection) {
      products = products.filter(
        (p) =>
          p.perfumeClassification?.toLowerCase().includes(collection) ||
          p.customPerfumeType?.toLowerCase().includes(collection) ||
          p.category?.toLowerCase().includes(collection) ||
          p.categorySlug?.toLowerCase().includes(collection) ||
          p.subcategory?.toLowerCase().includes(collection) ||
          p.subcategorySlug?.toLowerCase().includes(collection) ||
          p.perfumeCollection?.toLowerCase().includes(collection)
      );
    }

    return NextResponse.json(
      {
        success: true,
        products,
        source: isSupabaseServerConfigured() ? "supabase" : "local-json",
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err: any) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load products", products: [] },
      { status: 500 }
    );
  }
}

// POST /api/products - Upsert a product into Supabase (if configured) and local JSON store (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status || 401 }
      );
    }

    const product: Product = await request.json();

    if (!product || !product.name?.trim()) {
      return NextResponse.json(
        { success: false, error: "Product name is required." },
        { status: 400 }
      );
    }

    const slug =
      product.slug?.trim() ||
      product.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const noteIds = Array.isArray(product.noteIds)
      ? Array.from(new Set(product.noteIds.map((id) => String(id).trim()).filter(Boolean)))
      : [];
    const seasonIds = Array.isArray(product.seasonIds)
      ? Array.from(new Set(product.seasonIds.map((id) => String(id).trim()).filter(Boolean)))
      : [];

    const normalizedProduct: Product = {
      ...product,
      id: product.id || `prod-${Date.now()}`,
      name: product.name.trim(),
      slug,
      brand: product.brand?.trim() || "Sajid Hassan Signature",
      category: product.category || "Imported Perfumes",
      categorySlug:
        product.categorySlug ||
        (product.category || "imported-perfumes")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),
      noteIds,
      seasonIds,
      perfumeClassification: product.perfumeClassification || product.customPerfumeType || undefined,
      images:
        product.images && product.images.length > 0
          ? product.images
          : ["/images/products/imported-perfume.jpg"],
      isActive: product.isActive !== false,
      stockQuantity: Math.max(0, Number(product.stockQuantity ?? 10)),
      price: Math.max(0, Number(product.price ?? 0)),
    };

    const supabaseReady = isSupabaseServerConfigured();
    if (!supabaseReady && isServerlessReadOnly()) {
      const diag = getSupabaseConfigDiagnostics();
      return NextResponse.json(
        {
          success: false,
          error: `Database is not configured for persistent writes on Vercel. ${diag.reason || "Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."}`,
        },
        { status: 503 }
      );
    }

    let persistedSupabase = false;

    if (supabaseReady) {
      const supabase = createServerClient();
      const primaryImage = normalizedProduct.images[0];

      const mergedDetails = {
        ...(normalizedProduct.details || {}),
        productType: normalizedProduct.productType,
        productTypeSlug: normalizedProduct.productTypeSlug,
        referenceNumber: normalizedProduct.referenceNumber,
        perfumeCollection: normalizedProduct.perfumeCollection,
        originalBrandReference: normalizedProduct.originalBrandReference,
        fragranceInspiration: normalizedProduct.fragranceInspiration,
        oilName: normalizedProduct.oilName,
        oilConcentration: normalizedProduct.oilConcentration,
        oilStrength: normalizedProduct.oilStrength,
        longevity: normalizedProduct.longevity,
        sillage: normalizedProduct.sillage,
        gender: normalizedProduct.gender,
        additionalDetails: normalizedProduct.additionalDetails,
        fragranceNotes: normalizedProduct.fragranceNotes,
        perfumeClassification: normalizedProduct.perfumeClassification,
        noteIds,
        seasonIds,
      };

      const dbPayload: Record<string, any> = {
        name: normalizedProduct.name,
        slug: normalizedProduct.slug,
        brand: normalizedProduct.brand,
        category: normalizedProduct.category,
        category_slug: normalizedProduct.categorySlug,
        subcategory: normalizedProduct.subcategory || null,
        subcategory_slug: normalizedProduct.subcategorySlug || null,
        product_type: normalizedProduct.productType || null,
        product_type_slug: normalizedProduct.productTypeSlug || null,
        reference_number: normalizedProduct.referenceNumber || null,
        perfume_collection: normalizedProduct.perfumeCollection || null,
        original_brand_reference: normalizedProduct.originalBrandReference || null,
        fragrance_inspiration: normalizedProduct.fragranceInspiration || null,
        oil_name: normalizedProduct.oilName || null,
        oil_concentration: normalizedProduct.oilConcentration || null,
        oil_strength: normalizedProduct.oilStrength || null,
        longevity: normalizedProduct.longevity || null,
        sillage: normalizedProduct.sillage || null,
        gender: normalizedProduct.gender || null,
        additional_details: normalizedProduct.additionalDetails || null,
        fragrance_notes: normalizedProduct.fragranceNotes || {},
        is_signature_perfume: Boolean(normalizedProduct.isSignaturePerfume),
        signature_launch_date: normalizedProduct.signatureLaunchDate || null,
        short_description: normalizedProduct.shortDescription,
        description: normalizedProduct.description,
        price: normalizedProduct.price,
        compare_at_price: normalizedProduct.compareAtPrice || null,
        discount_percentage: normalizedProduct.discountPercentage || null,
        stock_quantity: normalizedProduct.stockQuantity,
        sku: normalizedProduct.sku || normalizedProduct.referenceNumber || null,
        is_best_seller: Boolean(normalizedProduct.isBestSeller),
        is_new_arrival: Boolean(normalizedProduct.isNewArrival),
        is_featured: Boolean(normalizedProduct.isFeatured),
        is_customizable: Boolean(normalizedProduct.isCustomizable),
        custom_perfume_type: normalizedProduct.customPerfumeType || null,
        perfume_classification: normalizedProduct.perfumeClassification || null,
        note_ids: noteIds,
        season_ids: seasonIds,
        image_url: primaryImage,
        images: normalizedProduct.images,
        display_order: normalizedProduct.displayOrder ?? null,
        details: mergedDetails,
        is_active: normalizedProduct.isActive,
      };

      const { data, error } = await supabase
        .from("products")
        .upsert(dbPayload, { onConflict: "slug" })
        .select()
        .single();

      if (error) {
        console.error("Supabase product upsert error:", error.message);
        return NextResponse.json(
          {
            success: false,
            error: `Failed to save product to database: ${error.message}. If columns are missing, run supabase/migration_v5_master_upgrade.sql.`,
          },
          { status: 500 }
        );
      }

      if (data) {
        persistedSupabase = true;
        normalizedProduct.id = data.id;
        await syncProductRelationsInSupabase(supabase, data.id, noteIds, seasonIds);
      }
    }

    // Persist to local JSON in development / dual-mode backup
    if (!isServerlessReadOnly()) {
      const localList = readLocalProducts();
      const existingIdx = localList.findIndex(
        (p) => p.id === normalizedProduct.id || p.slug === normalizedProduct.slug
      );
      const updatedList =
        existingIdx >= 0
          ? localList.map((p, i) => (i === existingIdx ? normalizedProduct : p))
          : [normalizedProduct, ...localList];
      writeLocalProducts(updatedList);
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: product.id ? "UPDATE_PRODUCT" : "CREATE_PRODUCT",
      entityType: "product",
      entityId: normalizedProduct.id,
      summary: `Saved product "${normalizedProduct.name}" (Rs. ${normalizedProduct.price}, stock: ${normalizedProduct.stockQuantity}, notes: ${noteIds.length}, seasons: ${seasonIds.length})`,
    });

    return NextResponse.json({
      success: true,
      product: normalizedProduct,
      persisted: persistedSupabase || !isServerlessReadOnly(),
      mode: supabaseReady ? "supabase" : "local-json",
    });
  } catch (err: any) {
    console.error("POST /api/products error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save product" },
      { status: 500 }
    );
  }
}

// DELETE /api/products - Delete product from Supabase and local JSON (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status || 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const slug = searchParams.get("slug");

    if (!id && !slug) {
      return NextResponse.json(
        { success: false, error: "Product id or slug is required" },
        { status: 400 }
      );
    }

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      const query = supabase.from("products").delete();
      const { error } =
        id && /^[0-9a-f-]{36}$/i.test(id)
          ? await query.eq("id", id)
          : slug
          ? await query.eq("slug", slug)
          : await query.eq("id", id!);

      if (error) {
        return NextResponse.json(
          { success: false, error: `Failed to delete product from database: ${error.message}` },
          { status: 500 }
        );
      }

      if (id) {
        await supabase.from("product_notes").delete().eq("product_id", id);
        await supabase.from("product_seasons").delete().eq("product_id", id);
      }
    }

    if (!isServerlessReadOnly()) {
      const localList = readLocalProducts();
      const filtered = localList.filter((p) => {
        if (id && p.id === id) return false;
        if (slug && p.slug === slug) return false;
        return true;
      });
      writeLocalProducts(filtered);
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "DELETE_PRODUCT",
      entityType: "product",
      entityId: id || slug || undefined,
      summary: `Deleted product ${slug || id}`,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/products error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
