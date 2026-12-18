import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import fs from "fs";
import path from "path";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import { INITIAL_PRODUCTS } from "@/lib/data/products";
import { getServerProductsList } from "@/lib/custom-studio-store";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { Product } from "@/types";

const DATA_DIR = path.join(process.cwd(), "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");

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
          p.customPerfumeType?.toLowerCase().includes(collection) ||
          p.category?.toLowerCase().includes(collection) ||
          p.categorySlug?.toLowerCase().includes(collection) ||
          p.subcategory?.toLowerCase().includes(collection) ||
          p.subcategorySlug?.toLowerCase().includes(collection) ||
          p.perfumeCollection?.toLowerCase().includes(collection)
      );
    }

    return NextResponse.json({
      success: true,
      products,
      source: isSupabaseServerConfigured() ? "supabase" : "local-json",
    });
  } catch (err: any) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ success: true, products: INITIAL_PRODUCTS, source: "fallback" });
  }
}

// POST /api/products - Upsert a product into Supabase (if configured) and local JSON store (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
    }

    const product: Product = await request.json();

    if (!product || !product.name) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }

    const slug =
      product.slug?.trim() ||
      product.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const normalizedProduct: Product = {
      ...product,
      id: product.id || `prod-${Date.now()}`,
      slug,
      brand: product.brand || "Sajid Hassan Signature",
      category: product.category || "Imported Perfumes",
      categorySlug:
        product.categorySlug ||
        (product.category || "imported-perfumes")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),
      images:
        product.images && product.images.length > 0
          ? product.images
          : ["/images/products/imported-perfume.jpg"],
      isActive: product.isActive !== false,
      stockQuantity: Math.max(0, Number(product.stockQuantity ?? 10)),
      price: Math.max(0, Number(product.price ?? 0)),
    };

    let persistedSupabase = false;

    if (isSupabaseServerConfigured()) {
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
        console.warn("Supabase product upsert warning:", error.message);
      } else if (data) {
        persistedSupabase = true;
        normalizedProduct.id = data.id;
      }
    }

    // Also persist to local JSON file for dual-mode durability
    const localList = readLocalProducts();
    const existingIdx = localList.findIndex(
      (p) => p.id === normalizedProduct.id || p.slug === normalizedProduct.slug
    );
    const updatedList =
      existingIdx >= 0
        ? localList.map((p, i) => (i === existingIdx ? normalizedProduct : p))
        : [normalizedProduct, ...localList];
    writeLocalProducts(updatedList);

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: product.id ? "UPDATE_PRODUCT" : "CREATE_PRODUCT",
      entityType: "product",
      entityId: normalizedProduct.id,
      summary: `Saved product "${normalizedProduct.name}" (Rs. ${normalizedProduct.price}, stock: ${normalizedProduct.stockQuantity})`,
    });

    return NextResponse.json({
      success: true,
      product: normalizedProduct,
      persisted: persistedSupabase || true,
      mode: isSupabaseServerConfigured() ? "supabase" : "local-json",
    });
  } catch (err: any) {
    console.error("POST /api/products error:", err);
    return NextResponse.json({ error: err?.message || "Failed to save product" }, { status: 500 });
  }
}

// DELETE /api/products - Delete product from Supabase and local JSON (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const slug = searchParams.get("slug");

    if (!id && !slug) {
      return NextResponse.json({ error: "Product id or slug is required" }, { status: 400 });
    }

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      const query = supabase.from("products").delete();
      if (id && /^[0-9a-f-]{36}$/i.test(id)) {
        await query.eq("id", id);
      } else if (slug) {
        await query.eq("slug", slug);
      }
    }

    const localList = readLocalProducts();
    const filtered = localList.filter((p) => {
      if (id && p.id === id) return false;
      if (slug && p.slug === slug) return false;
      return true;
    });
    writeLocalProducts(filtered);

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
    return NextResponse.json({ error: err?.message || "Failed to delete product" }, { status: 500 });
  }
}
