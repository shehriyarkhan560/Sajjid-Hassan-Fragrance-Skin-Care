import fs from "fs";
import path from "path";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import { GiftBundle, GiftBundleItem, Product, TesterSet, TesterSetItem } from "@/types";
import { getServerProductsList } from "./custom-studio-store";

const DATA_DIR = path.join(process.cwd(), "data");
const GIFT_BUNDLES_FILE = "gift_bundles.json";
const TESTER_SETS_FILE = "tester_sets.json";

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filename: string, fallback: T): T {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content) as T;
    }
  } catch (err) {
    console.warn(`Error reading ${filename}:`, err);
  }
  return fallback;
}

function writeJsonFile<T>(filename: string, data: T): void {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filename}:`, err);
  }
}

function isUuid(val?: string): boolean {
  if (!val) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
}

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// ========================================================
// AVAILABILITY EVALUATION HELPERS
// ========================================================
export interface BundleStockStatus {
  canPurchase: boolean;
  effectiveStock: number;
  reason?: string;
}

export function evaluateGiftBundleAvailability(
  bundle: GiftBundle,
  productsMap: Map<string, Product>,
  requestedQty = 1
): BundleStockStatus {
  if (!bundle.isAvailable) {
    return { canPurchase: false, effectiveStock: 0, reason: "Bundle is currently inactive." };
  }
  if (bundle.stockQuantity < requestedQty) {
    return {
      canPurchase: false,
      effectiveStock: Math.max(0, bundle.stockQuantity),
      reason: bundle.stockQuantity <= 0 ? "Bundle is out of stock." : `Only ${bundle.stockQuantity} bundle(s) left in stock.`,
    };
  }

  let maxPossible = bundle.stockQuantity;
  for (const item of bundle.items || []) {
    const prod = productsMap.get(item.productId) || productsMap.get(item.productSlug || "");
    if (!prod) {
      return {
        canPurchase: false,
        effectiveStock: 0,
        reason: `Included item "${item.productName}" is no longer in catalog.`,
      };
    }
    if (prod.isActive === false) {
      return {
        canPurchase: false,
        effectiveStock: 0,
        reason: `Included item "${prod.name}" is currently unavailable.`,
      };
    }
    const requiredUnits = Math.max(1, item.quantity) * requestedQty;
    if (prod.stockQuantity < requiredUnits) {
      return {
        canPurchase: false,
        effectiveStock: Math.floor(prod.stockQuantity / Math.max(1, item.quantity)),
        reason: `Insufficient stock for "${prod.name}" (Available: ${prod.stockQuantity}, Needed: ${requiredUnits}).`,
      };
    }
    maxPossible = Math.min(maxPossible, Math.floor(prod.stockQuantity / Math.max(1, item.quantity)));
  }

  return { canPurchase: true, effectiveStock: Math.max(0, maxPossible) };
}

export function evaluateTesterSetAvailability(
  testerSet: TesterSet,
  productsMap: Map<string, Product>,
  requestedQty = 1
): BundleStockStatus {
  if (!testerSet.isAvailable) {
    return { canPurchase: false, effectiveStock: 0, reason: "Tester set is currently inactive." };
  }
  if (testerSet.stockQuantity < requestedQty) {
    return {
      canPurchase: false,
      effectiveStock: Math.max(0, testerSet.stockQuantity),
      reason: testerSet.stockQuantity <= 0 ? "Tester box is out of stock." : `Only ${testerSet.stockQuantity} tester box(es) remaining.`,
    };
  }

  let maxPossible = testerSet.stockQuantity;
  for (const item of testerSet.items || []) {
    const prod = productsMap.get(item.productId) || productsMap.get(item.productSlug || "");
    if (prod) {
      if (prod.isActive === false) {
        return {
          canPurchase: false,
          effectiveStock: 0,
          reason: `Perfume "${prod.name}" in this tester box is currently unavailable.`,
        };
      }
      if (prod.stockQuantity <= 0) {
        return {
          canPurchase: false,
          effectiveStock: 0,
          reason: `Perfume "${prod.name}" is currently out of stock.`,
        };
      }
      maxPossible = Math.min(maxPossible, prod.stockQuantity);
    }
  }

  return { canPurchase: true, effectiveStock: Math.max(0, maxPossible) };
}

export function buildProductsLookupMap(products: Product[]): Map<string, Product> {
  const map = new Map<string, Product>();
  for (const p of products) {
    map.set(p.id, p);
    if (p.slug) map.set(p.slug, p);
  }
  return map;
}

// ========================================================
// 1. GIFT BUNDLES CRUD
// ========================================================
export async function getServerGiftBundles(options?: {
  activeOnly?: boolean;
  categorySlug?: string;
}): Promise<Array<GiftBundle & { stockStatus?: BundleStockStatus }>> {
  let bundles: GiftBundle[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("gift_bundles")
        .select("*, gift_bundle_items(*)")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!error && data) {
        bundles = data.map((row: any) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description || "",
          category: row.category,
          categorySlug: row.category_slug,
          subcategory: row.subcategory || undefined,
          subcategorySlug: row.subcategory_slug || undefined,
          coverImage: row.cover_image,
          images: Array.isArray(row.images) && row.images.length > 0 ? row.images : [row.cover_image],
          items: (row.gift_bundle_items || []).map((it: any) => ({
            productId: it.product_id || it.product_slug || "",
            productSlug: it.product_slug || undefined,
            productName: it.product_name,
            productImage: it.product_image || undefined,
            category: it.category || undefined,
            unitPrice: Number(it.unit_price ?? 0),
            quantity: Number(it.quantity ?? 1),
          })),
          originalCombinedPrice: Number(row.original_combined_price ?? 0),
          bundlePrice: Number(row.bundle_price ?? 0),
          discountPercentage: Number(row.discount_percentage ?? 0),
          stockQuantity: Number(row.stock_quantity ?? 0),
          isAvailable: Boolean(row.is_available),
          displayOrder: Number(row.display_order ?? 0),
          giftPackagingInfo: row.gift_packaging_info || undefined,
          giftMessage: row.gift_message || undefined,
          packagingCharge: Number(row.packaging_charge ?? 0),
          isFeatured: Boolean(row.is_featured),
          isBestSeller: Boolean(row.is_best_seller),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase gift_bundles read warning, falling back to local:", err);
    }
  }

  if (bundles.length === 0) {
    bundles = readJsonFile<GiftBundle[]>(GIFT_BUNDLES_FILE, []);
  }

  const products = await getServerProductsList();
  const productsMap = buildProductsLookupMap(products);

  let enriched = bundles.map((b) => ({
    ...b,
    stockStatus: evaluateGiftBundleAvailability(b, productsMap, 1),
  }));

  if (options?.activeOnly) {
    enriched = enriched.filter((b) => b.isAvailable);
  }
  if (options?.categorySlug) {
    const target = options.categorySlug.toLowerCase();
    enriched = enriched.filter(
      (b) =>
        b.categorySlug.toLowerCase() === target ||
        b.category.toLowerCase().includes(target.replace(/-/g, " ")) ||
        (target.includes("perfume") && b.categorySlug.includes("perfume")) ||
        (target.includes("fragrance") && (b.categorySlug.includes("perfume") || b.categorySlug.includes("fragrance"))) ||
        (target.includes("bakhoor") && b.categorySlug.includes("bakhoor")) ||
        (target.includes("home") && b.categorySlug.includes("home")) ||
        (target.includes("skin") && b.categorySlug.includes("skin")) ||
        (target.includes("hair") && b.categorySlug.includes("hair"))
    );
  }

  enriched.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  return enriched;
}

export async function saveServerGiftBundle(bundle: GiftBundle): Promise<GiftBundle> {
  const current = readJsonFile<GiftBundle[]>(GIFT_BUNDLES_FILE, []);
  const now = new Date().toISOString();

  const items: GiftBundleItem[] = (bundle.items || []).map((it) => ({
    ...it,
    quantity: Math.max(1, Number(it.quantity || 1)),
    unitPrice: Math.max(0, Number(it.unitPrice || 0)),
  }));

  const computedCombined = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const originalCombinedPrice =
    bundle.originalCombinedPrice && bundle.originalCombinedPrice > 0
      ? Number(bundle.originalCombinedPrice)
      : computedCombined;
  const bundlePrice = Math.max(0, Number(bundle.bundlePrice ?? originalCombinedPrice));
  const discountPercentage =
    bundle.discountPercentage !== undefined && bundle.discountPercentage >= 0
      ? Number(bundle.discountPercentage)
      : originalCombinedPrice > bundlePrice && originalCombinedPrice > 0
      ? Math.round(((originalCombinedPrice - bundlePrice) / originalCombinedPrice) * 100)
      : 0;

  const coverImage = bundle.coverImage || bundle.images?.[0] || items[0]?.productImage || "/images/products/imported-perfume.jpg";
  const images = bundle.images && bundle.images.length > 0 ? bundle.images : [coverImage];

  const normalized: GiftBundle = {
    ...bundle,
    id: bundle.id || `bnd-${Date.now()}`,
    name: bundle.name.trim(),
    slug: bundle.slug?.trim() || `${slugify(bundle.name)}-${Date.now().toString().slice(-4)}`,
    description: bundle.description?.trim() || "",
    category: bundle.category.trim(),
    categorySlug: bundle.categorySlug?.trim() || slugify(bundle.category),
    subcategory: bundle.subcategory?.trim() || undefined,
    subcategorySlug: bundle.subcategorySlug?.trim() || (bundle.subcategory ? slugify(bundle.subcategory) : undefined),
    coverImage,
    images,
    items,
    originalCombinedPrice,
    bundlePrice,
    discountPercentage,
    stockQuantity: Math.max(0, Number(bundle.stockQuantity ?? 10)),
    isAvailable: bundle.isAvailable !== false,
    displayOrder: Number(bundle.displayOrder ?? current.length + 1),
    giftPackagingInfo: bundle.giftPackagingInfo?.trim() || undefined,
    giftMessage: bundle.giftMessage?.trim() || undefined,
    packagingCharge: Math.max(0, Number(bundle.packagingCharge ?? 0)),
    isFeatured: Boolean(bundle.isFeatured),
    isBestSeller: Boolean(bundle.isBestSeller),
    createdAt: bundle.createdAt || now,
    updatedAt: now,
  };

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const payload: Record<string, any> = {
        name: normalized.name,
        slug: normalized.slug,
        description: normalized.description,
        category: normalized.category,
        category_slug: normalized.categorySlug,
        subcategory: normalized.subcategory || null,
        subcategory_slug: normalized.subcategorySlug || null,
        cover_image: normalized.coverImage,
        images: normalized.images,
        original_combined_price: normalized.originalCombinedPrice,
        bundle_price: normalized.bundlePrice,
        discount_percentage: normalized.discountPercentage,
        stock_quantity: normalized.stockQuantity,
        is_available: normalized.isAvailable,
        display_order: normalized.displayOrder,
        gift_packaging_info: normalized.giftPackagingInfo || null,
        gift_message: normalized.giftMessage || null,
        packaging_charge: normalized.packagingCharge || 0,
        is_featured: normalized.isFeatured,
        is_best_seller: normalized.isBestSeller,
      };
      if (isUuid(normalized.id)) {
        payload.id = normalized.id;
      }

      const { data: savedRow, error } = await supabase
        .from("gift_bundles")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();

      if (!error && savedRow) {
        normalized.id = savedRow.id;
        await supabase.from("gift_bundle_items").delete().eq("bundle_id", savedRow.id);
        if (items.length > 0) {
          await supabase.from("gift_bundle_items").insert(
            items.map((it) => ({
              bundle_id: savedRow.id,
              product_id: isUuid(it.productId) ? it.productId : null,
              product_slug: it.productSlug || it.productId || null,
              product_name: it.productName,
              product_image: it.productImage || null,
              category: it.category || null,
              unit_price: it.unitPrice,
              quantity: it.quantity,
            }))
          );
        }
      }
    } catch (err) {
      console.warn("Supabase gift_bundle upsert warning:", err);
    }
  }

  const idx = current.findIndex((b) => b.id === normalized.id || b.slug === normalized.slug);
  const updated = idx >= 0 ? current.map((b, i) => (i === idx ? normalized : b)) : [normalized, ...current];
  writeJsonFile(GIFT_BUNDLES_FILE, updated);
  return normalized;
}

export async function deleteServerGiftBundle(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured() && isUuid(id)) {
    try {
      const supabase = createServerClient();
      await supabase.from("gift_bundles").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase gift_bundle delete warning:", err);
    }
  }
  const current = readJsonFile<GiftBundle[]>(GIFT_BUNDLES_FILE, []);
  const filtered = current.filter((b) => b.id !== id && b.slug !== id);
  writeJsonFile(GIFT_BUNDLES_FILE, filtered);
  return filtered.length !== current.length;
}

// ========================================================
// 2. PERFUME TESTER SETS / TESTER BOXES CRUD
// ========================================================
export async function getServerTesterSets(options?: {
  activeOnly?: boolean;
  collection?: string;
}): Promise<Array<TesterSet & { stockStatus?: BundleStockStatus }>> {
  let sets: TesterSet[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("tester_sets")
        .select("*, tester_set_items(*)")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!error && data) {
        sets = data.map((row: any) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description || "",
          collection: row.collection,
          coverImage: row.cover_image,
          images: Array.isArray(row.images) && row.images.length > 0 ? row.images : [row.cover_image],
          items: (row.tester_set_items || []).map((it: any) => ({
            productId: it.product_id || it.product_slug || "",
            productSlug: it.product_slug || undefined,
            productName: it.product_name,
            imageUrl: it.image_url || undefined,
            sizeMl: Number(it.size_ml ?? 5),
            sizeLabel: it.size_label || `${it.size_ml ?? 5} ML`,
            quantity: Number(it.quantity ?? 1),
            unitPrice: it.unit_price !== null && it.unit_price !== undefined ? Number(it.unit_price) : undefined,
          })),
          testerCount: Number(row.tester_count ?? (row.tester_set_items?.length || 0)),
          bundlePrice: Number(row.bundle_price ?? 0),
          originalPrice: row.original_price ? Number(row.original_price) : undefined,
          stockQuantity: Number(row.stock_quantity ?? 0),
          isAvailable: Boolean(row.is_available),
          packagingDetails: row.packaging_details || undefined,
          displayOrder: Number(row.display_order ?? 0),
          isFeatured: Boolean(row.is_featured),
          isBestSeller: Boolean(row.is_best_seller),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase tester_sets read warning, falling back to local:", err);
    }
  }

  if (sets.length === 0) {
    sets = readJsonFile<TesterSet[]>(TESTER_SETS_FILE, []);
  }

  const products = await getServerProductsList();
  const productsMap = buildProductsLookupMap(products);

  let enriched = sets.map((s) => ({
    ...s,
    stockStatus: evaluateTesterSetAvailability(s, productsMap, 1),
  }));

  if (options?.activeOnly) {
    enriched = enriched.filter((s) => s.isAvailable);
  }
  if (options?.collection && options.collection !== "ALL") {
    enriched = enriched.filter((s) => s.collection.toLowerCase().includes(options.collection!.toLowerCase()));
  }

  enriched.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  return enriched;
}

export async function saveServerTesterSet(testerSet: TesterSet): Promise<TesterSet> {
  const current = readJsonFile<TesterSet[]>(TESTER_SETS_FILE, []);
  const now = new Date().toISOString();

  const items: TesterSetItem[] = (testerSet.items || []).map((it) => {
    const sizeMl = Math.max(1, Number(it.sizeMl || 5));
    return {
      ...it,
      sizeMl,
      sizeLabel: it.sizeLabel?.trim() || `${sizeMl} ML`,
      quantity: Math.max(1, Number(it.quantity || 1)),
      unitPrice: it.unitPrice !== undefined && it.unitPrice !== null ? Math.max(0, Number(it.unitPrice)) : undefined,
    };
  });

  const totalTesters = items.reduce((sum, it) => sum + it.quantity, 0);
  const coverImage =
    testerSet.coverImage || testerSet.images?.[0] || items[0]?.imageUrl || "/images/products/custom-perfume.jpg";
  const images = testerSet.images && testerSet.images.length > 0 ? testerSet.images : [coverImage];

  const normalized: TesterSet = {
    ...testerSet,
    id: testerSet.id || `tst-${Date.now()}`,
    name: testerSet.name.trim(),
    slug: testerSet.slug?.trim() || `${slugify(testerSet.name)}-${Date.now().toString().slice(-4)}`,
    description: testerSet.description?.trim() || "",
    collection: testerSet.collection || "Mixed",
    coverImage,
    images,
    items,
    testerCount: testerSet.testerCount && testerSet.testerCount > 0 ? Number(testerSet.testerCount) : totalTesters,
    bundlePrice: Math.max(0, Number(testerSet.bundlePrice ?? 0)),
    originalPrice:
      testerSet.originalPrice && testerSet.originalPrice > 0 ? Number(testerSet.originalPrice) : undefined,
    stockQuantity: Math.max(0, Number(testerSet.stockQuantity ?? 10)),
    isAvailable: testerSet.isAvailable !== false,
    packagingDetails: testerSet.packagingDetails?.trim() || undefined,
    displayOrder: Number(testerSet.displayOrder ?? current.length + 1),
    isFeatured: Boolean(testerSet.isFeatured),
    isBestSeller: Boolean(testerSet.isBestSeller),
    createdAt: testerSet.createdAt || now,
    updatedAt: now,
  };

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const payload: Record<string, any> = {
        name: normalized.name,
        slug: normalized.slug,
        description: normalized.description,
        collection: normalized.collection,
        cover_image: normalized.coverImage,
        images: normalized.images,
        tester_count: normalized.testerCount,
        bundle_price: normalized.bundlePrice,
        original_price: normalized.originalPrice || null,
        stock_quantity: normalized.stockQuantity,
        is_available: normalized.isAvailable,
        packaging_details: normalized.packagingDetails || null,
        display_order: normalized.displayOrder,
        is_featured: normalized.isFeatured,
        is_best_seller: normalized.isBestSeller,
      };
      if (isUuid(normalized.id)) {
        payload.id = normalized.id;
      }

      const { data: savedRow, error } = await supabase
        .from("tester_sets")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();

      if (!error && savedRow) {
        normalized.id = savedRow.id;
        await supabase.from("tester_set_items").delete().eq("tester_set_id", savedRow.id);
        if (items.length > 0) {
          await supabase.from("tester_set_items").insert(
            items.map((it) => ({
              tester_set_id: savedRow.id,
              product_id: isUuid(it.productId) ? it.productId : null,
              product_slug: it.productSlug || it.productId || null,
              product_name: it.productName,
              image_url: it.imageUrl || null,
              size_ml: it.sizeMl,
              size_label: it.sizeLabel,
              quantity: it.quantity,
              unit_price: it.unitPrice ?? null,
            }))
          );
        }
      }
    } catch (err) {
      console.warn("Supabase tester_set upsert warning:", err);
    }
  }

  const idx = current.findIndex((s) => s.id === normalized.id || s.slug === normalized.slug);
  const updated = idx >= 0 ? current.map((s, i) => (i === idx ? normalized : s)) : [normalized, ...current];
  writeJsonFile(TESTER_SETS_FILE, updated);
  return normalized;
}

export async function deleteServerTesterSet(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured() && isUuid(id)) {
    try {
      const supabase = createServerClient();
      await supabase.from("tester_sets").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase tester_set delete warning:", err);
    }
  }
  const current = readJsonFile<TesterSet[]>(TESTER_SETS_FILE, []);
  const filtered = current.filter((s) => s.id !== id && s.slug !== id);
  writeJsonFile(TESTER_SETS_FILE, filtered);
  return filtered.length !== current.length;
}

// ========================================================
// 3. STOCK ADJUSTMENT FOR BUNDLES & TESTER SETS
// ========================================================
export async function adjustGiftBundleStock(bundleId: string, delta: number): Promise<void> {
  const bundles = readJsonFile<GiftBundle[]>(GIFT_BUNDLES_FILE, []);
  const idx = bundles.findIndex((b) => b.id === bundleId || b.slug === bundleId);
  if (idx >= 0) {
    bundles[idx].stockQuantity = Math.max(0, Number(bundles[idx].stockQuantity ?? 0) + delta);
    bundles[idx].updatedAt = new Date().toISOString();
    writeJsonFile(GIFT_BUNDLES_FILE, bundles);
  }
  if (isSupabaseServerConfigured() && isUuid(bundleId)) {
    try {
      const supabase = createServerClient();
      const { data } = await supabase.from("gift_bundles").select("stock_quantity").eq("id", bundleId).single();
      if (data) {
        const nextStock = Math.max(0, Number(data.stock_quantity ?? 0) + delta);
        await supabase.from("gift_bundles").update({ stock_quantity: nextStock }).eq("id", bundleId);
      }
    } catch (err) {
      console.warn("Supabase gift_bundle stock adjust note:", err);
    }
  }
}

export async function adjustTesterSetStock(testerSetId: string, delta: number): Promise<void> {
  const sets = readJsonFile<TesterSet[]>(TESTER_SETS_FILE, []);
  const idx = sets.findIndex((s) => s.id === testerSetId || s.slug === testerSetId);
  if (idx >= 0) {
    sets[idx].stockQuantity = Math.max(0, Number(sets[idx].stockQuantity ?? 0) + delta);
    sets[idx].updatedAt = new Date().toISOString();
    writeJsonFile(TESTER_SETS_FILE, sets);
  }
  if (isSupabaseServerConfigured() && isUuid(testerSetId)) {
    try {
      const supabase = createServerClient();
      const { data } = await supabase.from("tester_sets").select("stock_quantity").eq("id", testerSetId).single();
      if (data) {
        const nextStock = Math.max(0, Number(data.stock_quantity ?? 0) + delta);
        await supabase.from("tester_sets").update({ stock_quantity: nextStock }).eq("id", testerSetId);
      }
    } catch (err) {
      console.warn("Supabase tester_set stock adjust note:", err);
    }
  }
}
