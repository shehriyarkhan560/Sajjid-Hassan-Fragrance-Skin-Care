import fs from "fs";
import path from "path";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import {
  CustomPerfumeConfig,
  CustomPerfumePriceBreakdown,
  CustomPerfumeProduct,
  OilConcentrationOption,
  PerfumeBottle,
  PerfumeSizeOption,
  Product,
} from "@/types";
import { INITIAL_PRODUCTS } from "@/lib/data/products";

const DATA_DIR = path.join(process.cwd(), "data");
const CUSTOM_PERFUMES_FILE = "custom_perfumes.json";
const OIL_OPTIONS_FILE = "custom_oil_options.json";
const BOTTLES_FILE = "custom_bottles.json";
const SIZES_FILE = "custom_sizes.json";
const PRODUCTS_FILE = "products.json";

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
// EXACT DEFAULT SIZES & SIZE-DEPENDENT OIL CONCENTRATIONS
// ========================================================
export const DEFAULT_PERFUME_SIZES: PerfumeSizeOption[] = [
  {
    id: "size-30ml",
    sizeMl: 30,
    label: "30 ML",
    price: 1200,
    isAvailable: true,
    description: "30 ML signature bottle volume.",
    displayOrder: 1,
  },
  {
    id: "size-50ml",
    sizeMl: 50,
    label: "50 ML",
    price: 2000,
    isAvailable: true,
    description: "50 ML classic bottle volume.",
    displayOrder: 2,
  },
  {
    id: "size-100ml",
    sizeMl: 100,
    label: "100 ML",
    price: 3200,
    isAvailable: true,
    description: "100 ML grand prestige bottle volume.",
    displayOrder: 3,
  },
];

export const DEFAULT_OIL_OPTIONS: OilConcentrationOption[] = [
  // 30 ML PERFUME -> 6 ML, 12 ML, 18 ML
  {
    id: "oil-30-6ml",
    sizeId: "size-30ml",
    sizeMl: 30,
    quantityMl: 6,
    quantityLabel: "6 ML Concentrate",
    concentrationLabel: "6 ML Pure Oil Concentrate",
    price: 600,
    isAvailable: true,
    description: "6 ML pure perfume oil concentrate for 30 ML bottle.",
    displayOrder: 1,
  },
  {
    id: "oil-30-12ml",
    sizeId: "size-30ml",
    sizeMl: 30,
    quantityMl: 12,
    quantityLabel: "12 ML Concentrate",
    concentrationLabel: "12 ML Pure Oil Concentrate",
    price: 1200,
    isAvailable: true,
    description: "12 ML pure perfume oil concentrate for 30 ML bottle.",
    displayOrder: 2,
  },
  {
    id: "oil-30-18ml",
    sizeId: "size-30ml",
    sizeMl: 30,
    quantityMl: 18,
    quantityLabel: "18 ML Concentrate",
    concentrationLabel: "18 ML Pure Oil Concentrate",
    price: 1800,
    isAvailable: true,
    description: "18 ML pure perfume oil concentrate for 30 ML bottle.",
    displayOrder: 3,
  },

  // 50 ML PERFUME -> 12 ML, 24 ML, 38 ML
  {
    id: "oil-50-12ml",
    sizeId: "size-50ml",
    sizeMl: 50,
    quantityMl: 12,
    quantityLabel: "12 ML Concentrate",
    concentrationLabel: "12 ML Pure Oil Concentrate",
    price: 1200,
    isAvailable: true,
    description: "12 ML pure perfume oil concentrate for 50 ML bottle.",
    displayOrder: 1,
  },
  {
    id: "oil-50-24ml",
    sizeId: "size-50ml",
    sizeMl: 50,
    quantityMl: 24,
    quantityLabel: "24 ML Concentrate",
    concentrationLabel: "24 ML Pure Oil Concentrate",
    price: 2200,
    isAvailable: true,
    description: "24 ML pure perfume oil concentrate for 50 ML bottle.",
    displayOrder: 2,
  },
  {
    id: "oil-50-38ml",
    sizeId: "size-50ml",
    sizeMl: 50,
    quantityMl: 38,
    quantityLabel: "38 ML Concentrate",
    concentrationLabel: "38 ML Pure Oil Concentrate",
    price: 3400,
    isAvailable: true,
    description: "38 ML pure perfume oil concentrate for 50 ML bottle.",
    displayOrder: 3,
  },

  // 100 ML PERFUME -> 24 ML, 48 ML, 72 ML
  {
    id: "oil-100-24ml",
    sizeId: "size-100ml",
    sizeMl: 100,
    quantityMl: 24,
    quantityLabel: "24 ML Concentrate",
    concentrationLabel: "24 ML Pure Oil Concentrate",
    price: 2200,
    isAvailable: true,
    description: "24 ML pure perfume oil concentrate for 100 ML bottle.",
    displayOrder: 1,
  },
  {
    id: "oil-100-48ml",
    sizeId: "size-100ml",
    sizeMl: 100,
    quantityMl: 48,
    quantityLabel: "48 ML Concentrate",
    concentrationLabel: "48 ML Pure Oil Concentrate",
    price: 4200,
    isAvailable: true,
    description: "48 ML pure perfume oil concentrate for 100 ML bottle.",
    displayOrder: 2,
  },
  {
    id: "oil-100-72ml",
    sizeId: "size-100ml",
    sizeMl: 100,
    quantityMl: 72,
    quantityLabel: "72 ML Concentrate",
    concentrationLabel: "72 ML Pure Oil Concentrate",
    price: 6000,
    isAvailable: true,
    description: "72 ML pure perfume oil concentrate for 100 ML bottle.",
    displayOrder: 3,
  },
];

// No hardcoded stock bottle images — bottles are uploaded by Admin
export const DEFAULT_BOTTLES: PerfumeBottle[] = [];

function buildInitialCustomPerfumes(): CustomPerfumeProduct[] {
  const sampleIds = [
    "prod-sample-fr-01",
    "prod-sample-fr-02",
    "prod-sample-fr-03",
    "prod-sample-ar-01",
    "prod-sample-ar-02",
    "prod-sample-ar-03",
  ];
  return INITIAL_PRODUCTS.filter((p) => sampleIds.includes(p.id)).map((p, idx) => ({
    id: `cp-${p.id}`,
    name: p.name,
    slug: p.slug,
    mainImage: p.images?.[0] || "/images/products/custom-perfume.jpg",
    additionalImages: (p.images || []).slice(1),
    description: p.description || p.shortDescription,
    brandName: p.brand || "Sajid Hassan Signature",
    originalPerfumeReference: p.sku || undefined,
    perfumeType: p.customPerfumeType || (p.category.includes("Arabic") ? "Arabic Perfume" : "French Perfume"),
    fragranceFamily: p.details?.fragranceFamily || undefined,
    gender: "Unisex",
    price: Number(p.price || 0),
    isAvailable: p.isActive !== false,
    stockQuantity: Number(p.stockQuantity ?? 20),
    isFeatured: Boolean(p.isFeatured),
    topNotes: p.fragranceNotes?.topNotes || (p.customPerfumeType === "Arabic Perfume" ? ["Saffron", "Cardamom"] : ["Grasse Bergamot", "Lemon"]),
    middleNotes: p.fragranceNotes?.heartNotes || (p.customPerfumeType === "Arabic Perfume" ? ["Taif Rose", "Amber"] : ["Centifolia Rose", "Iris"]),
    baseNotes: p.fragranceNotes?.baseNotes || (p.customPerfumeType === "Arabic Perfume" ? ["Cambodi Oud", "White Musk"] : ["Madagascar Vanilla", "Ambergris"]),
    fragranceCharacter: p.fragranceNotes?.fragranceCharacter || p.details?.fragranceFamily,
    scentDescription: p.shortDescription,
    longevity: p.customPerfumeType === "Arabic Perfume" ? "18 - 24 Hours" : "12 - 16 Hours",
    sillage: "Strong / Radiant",
    additionalInfo: undefined,
    displayOrder: idx + 1,
    createdAt: new Date().toISOString(),
  }));
}

// ========================================================
// 0. DEDICATED CUSTOM PERFUMES CRUD (Separate from regular products)
// ========================================================
export async function getServerCustomPerfumes(activeOnly = false): Promise<CustomPerfumeProduct[]> {
  let list: CustomPerfumeProduct[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("custom_perfumes")
        .select("*")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (!error && data) {
        list = data.map((row: any) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          mainImage: row.main_image,
          additionalImages: Array.isArray(row.additional_images) ? row.additional_images : [],
          description: row.description || "",
          brandName: row.brand_name || "Sajid Hassan Signature",
          originalPerfumeReference: row.original_perfume_reference || undefined,
          perfumeType: row.perfume_type || "French Perfume",
          fragranceFamily: row.fragrance_family || undefined,
          gender: row.gender || "Unisex",
          price: Number(row.price ?? 0),
          isAvailable: Boolean(row.is_available),
          stockQuantity: Number(row.stock_quantity ?? 20),
          isFeatured: Boolean(row.is_featured),
          topNotes: Array.isArray(row.top_notes) ? row.top_notes : [],
          middleNotes: Array.isArray(row.middle_notes) ? row.middle_notes : [],
          baseNotes: Array.isArray(row.base_notes) ? row.base_notes : [],
          fragranceCharacter: row.fragrance_character || undefined,
          scentDescription: row.scent_description || undefined,
          longevity: row.longevity || undefined,
          sillage: row.sillage || undefined,
          additionalInfo: row.additional_info || undefined,
          bottleSuggestions: Array.isArray(row.bottle_suggestions) ? row.bottle_suggestions : [],
          displayOrder: Number(row.display_order ?? 0),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase custom_perfumes read warning, falling back to local:", err);
    }
  }

  if (list.length === 0) {
    const filePath = path.join(DATA_DIR, CUSTOM_PERFUMES_FILE);
    if (!fs.existsSync(filePath)) {
      const initial = buildInitialCustomPerfumes();
      writeJsonFile(CUSTOM_PERFUMES_FILE, initial);
      list = initial;
    } else {
      list = readJsonFile<CustomPerfumeProduct[]>(CUSTOM_PERFUMES_FILE, []);
    }
  }

  const sorted = [...list].sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  return activeOnly ? sorted.filter((p) => p.isAvailable) : sorted;
}

export async function saveServerCustomPerfume(perfume: CustomPerfumeProduct): Promise<CustomPerfumeProduct> {
  const current = await getServerCustomPerfumes(false);
  const now = new Date().toISOString();

  const allImgs = [
    ...(perfume.mainImage ? [perfume.mainImage] : []),
    ...(Array.isArray(perfume.additionalImages) ? perfume.additionalImages : []),
  ].filter(Boolean);

  const mainImage = allImgs[0] || "/images/products/custom-perfume.jpg";
  const additionalImages = allImgs.slice(1);

  const normalized: CustomPerfumeProduct = {
    ...perfume,
    id: perfume.id || `cp-${Date.now()}`,
    name: perfume.name.trim(),
    slug: perfume.slug?.trim() || `${slugify(perfume.name)}-${Date.now().toString().slice(-4)}`,
    mainImage,
    additionalImages,
    description: perfume.description?.trim() || "",
    brandName: perfume.brandName?.trim() || "Sajid Hassan Signature",
    originalPerfumeReference: perfume.originalPerfumeReference?.trim() || undefined,
    perfumeType: perfume.perfumeType?.trim() || "French Perfume",
    fragranceFamily: perfume.fragranceFamily?.trim() || undefined,
    gender: perfume.gender?.trim() || "Unisex",
    price: Math.max(0, Number(perfume.price ?? 0)),
    isAvailable: perfume.isAvailable !== false,
    stockQuantity: Math.max(0, Number(perfume.stockQuantity ?? 20)),
    isFeatured: Boolean(perfume.isFeatured),
    topNotes: (perfume.topNotes || []).map((n) => n.trim()).filter(Boolean),
    middleNotes: (perfume.middleNotes || []).map((n) => n.trim()).filter(Boolean),
    baseNotes: (perfume.baseNotes || []).map((n) => n.trim()).filter(Boolean),
    fragranceCharacter: perfume.fragranceCharacter?.trim() || undefined,
    scentDescription: perfume.scentDescription?.trim() || undefined,
    longevity: perfume.longevity?.trim() || undefined,
    sillage: perfume.sillage?.trim() || undefined,
    additionalInfo: perfume.additionalInfo?.trim() || undefined,
    bottleSuggestions: Array.isArray(perfume.bottleSuggestions) ? perfume.bottleSuggestions : [],
    displayOrder: Number(perfume.displayOrder ?? current.length + 1),
    createdAt: perfume.createdAt || now,
    updatedAt: now,
  };

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const payload: Record<string, any> = {
        name: normalized.name,
        slug: normalized.slug,
        main_image: normalized.mainImage,
        additional_images: normalized.additionalImages,
        description: normalized.description,
        brand_name: normalized.brandName,
        original_perfume_reference: normalized.originalPerfumeReference || null,
        perfume_type: normalized.perfumeType,
        fragrance_family: normalized.fragranceFamily || null,
        gender: normalized.gender || "Unisex",
        price: normalized.price,
        is_available: normalized.isAvailable,
        stock_quantity: normalized.stockQuantity,
        is_featured: normalized.isFeatured,
        top_notes: normalized.topNotes,
        middle_notes: normalized.middleNotes,
        base_notes: normalized.baseNotes,
        fragrance_character: normalized.fragranceCharacter || null,
        scent_description: normalized.scentDescription || null,
        longevity: normalized.longevity || null,
        sillage: normalized.sillage || null,
        additional_info: normalized.additionalInfo || null,
        bottle_suggestions: normalized.bottleSuggestions || [],
        display_order: normalized.displayOrder,
      };
      if (isUuid(normalized.id)) {
        payload.id = normalized.id;
      }
      const { data, error } = await supabase
        .from("custom_perfumes")
        .upsert(payload, { onConflict: "slug" })
        .select()
        .single();
      if (!error && data) {
        normalized.id = data.id;
      }
    } catch (err) {
      console.warn("Supabase custom_perfumes upsert warning:", err);
    }
  }

  const idx = current.findIndex((p) => p.id === normalized.id || p.slug === normalized.slug);
  const updated = idx >= 0 ? current.map((p, i) => (i === idx ? normalized : p)) : [normalized, ...current];
  writeJsonFile(CUSTOM_PERFUMES_FILE, updated);
  return normalized;
}

export async function deleteServerCustomPerfume(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured() && isUuid(id)) {
    try {
      const supabase = createServerClient();
      await supabase.from("custom_perfumes").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase custom_perfumes delete warning:", err);
    }
  }
  const current = await getServerCustomPerfumes(false);
  const filtered = current.filter((p) => p.id !== id && p.slug !== id);
  writeJsonFile(CUSTOM_PERFUMES_FILE, filtered);
  return filtered.length !== current.length;
}

// ========================================================
// 1. OIL CONCENTRATION OPTIONS CRUD (LINKED TO FINAL PERFUME SIZE)
// ========================================================
export async function getServerOilOptions(activeOnly = false, sizeIdOrMl?: string | number): Promise<OilConcentrationOption[]> {
  let options: OilConcentrationOption[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("perfume_oil_options")
        .select("*")
        .order("size_ml", { ascending: true })
        .order("display_order", { ascending: true })
        .order("quantity_ml", { ascending: true });

      if (!error && data && data.length > 0) {
        const sizeLinked = data.filter((r: any) => r.size_ml !== null && r.size_ml !== undefined);
        const rows = sizeLinked.length > 0 ? sizeLinked : data;
        options = rows.map((row: any) => ({
          id: row.id,
          sizeId: row.size_id || `size-${row.size_ml || 50}ml`,
          sizeMl: Number(row.size_ml ?? 50),
          name: row.name || undefined,
          quantityMl: Number(row.quantity_ml),
          quantityLabel: row.quantity_label,
          concentrationLabel: row.concentration_label || `${row.quantity_ml} ML Pure Oil Concentrate`,
          price: Number(row.price),
          isAvailable: Boolean(row.is_available),
          description: row.description || undefined,
          displayOrder: Number(row.display_order ?? 0),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase perfume_oil_options read failed, falling back to local:", err);
    }
  }

  if (options.length === 0) {
    const filePath = path.join(DATA_DIR, OIL_OPTIONS_FILE);
    if (!fs.existsSync(filePath)) {
      writeJsonFile(OIL_OPTIONS_FILE, DEFAULT_OIL_OPTIONS);
      options = DEFAULT_OIL_OPTIONS;
    } else {
      const stored = readJsonFile<OilConcentrationOption[]>(OIL_OPTIONS_FILE, DEFAULT_OIL_OPTIONS);
      // Migrate legacy unlinked oil options (without sizeMl) to exact 30/50/100 ML defaults
      const hasLegacyOnly = stored.length > 0 && stored.every((o) => !o.sizeMl);
      if (hasLegacyOnly) {
        writeJsonFile(OIL_OPTIONS_FILE, DEFAULT_OIL_OPTIONS);
        options = DEFAULT_OIL_OPTIONS;
      } else {
        options = stored;
      }
    }
  }

  let result = [...options].sort(
    (a, b) => (a.sizeMl - b.sizeMl) || ((a.displayOrder ?? 0) - (b.displayOrder ?? 0)) || (a.quantityMl - b.quantityMl)
  );

  if (activeOnly) {
    result = result.filter((o) => o.isAvailable);
  }
  if (sizeIdOrMl !== undefined && sizeIdOrMl !== null && String(sizeIdOrMl).trim() !== "") {
    const numeric = Number(sizeIdOrMl);
    result = result.filter(
      (o) => o.sizeId === String(sizeIdOrMl) || (!Number.isNaN(numeric) && o.sizeMl === numeric)
    );
  }
  return result;
}

export async function saveServerOilOption(option: OilConcentrationOption): Promise<OilConcentrationOption> {
  const current = await getServerOilOptions(false);
  const sizes = await getServerSizes(false);
  const matchedSize =
    sizes.find((s) => s.id === option.sizeId || s.sizeMl === Number(option.sizeMl)) || sizes[0];

  const now = new Date().toISOString();
  const qtyMl = Number(option.quantityMl);
  const sizeMl = Number(option.sizeMl || matchedSize?.sizeMl || 50);
  const sizeId = option.sizeId || matchedSize?.id || `size-${sizeMl}ml`;

  const normalized: OilConcentrationOption = {
    ...option,
    id: option.id || `oil-${sizeMl}-${qtyMl}-${Date.now()}`,
    sizeId,
    sizeMl,
    quantityMl: qtyMl,
    quantityLabel: option.quantityLabel?.trim() || `${qtyMl} ML Concentrate`,
    concentrationLabel: option.concentrationLabel?.trim() || `${qtyMl} ML Pure Oil Concentrate`,
    price: Math.max(0, Number(option.price || 0)),
    isAvailable: option.isAvailable !== false,
    description: option.description?.trim() || undefined,
    displayOrder: Number(option.displayOrder ?? current.filter((o) => o.sizeMl === sizeMl).length + 1),
    updatedAt: now,
    createdAt: option.createdAt || now,
  };

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const payload: Record<string, any> = {
        size_id: isUuid(normalized.sizeId) ? normalized.sizeId : null,
        size_ml: normalized.sizeMl,
        name: normalized.name || null,
        quantity_ml: normalized.quantityMl,
        quantity_label: normalized.quantityLabel,
        concentration_label: normalized.concentrationLabel || null,
        price: normalized.price,
        is_available: normalized.isAvailable,
        description: normalized.description || null,
        display_order: normalized.displayOrder,
      };
      if (isUuid(normalized.id)) {
        payload.id = normalized.id;
      }
      const { data, error } = await supabase
        .from("perfume_oil_options")
        .upsert(payload)
        .select()
        .single();
      if (!error && data) {
        normalized.id = data.id;
      }
    } catch (err) {
      console.warn("Supabase oil option upsert failed:", err);
    }
  }

  const idx = current.findIndex((o) => o.id === normalized.id);
  const updated = idx >= 0 ? current.map((o) => (o.id === normalized.id ? normalized : o)) : [...current, normalized];
  writeJsonFile(OIL_OPTIONS_FILE, updated);
  return normalized;
}

export async function deleteServerOilOption(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured() && isUuid(id)) {
    try {
      const supabase = createServerClient();
      await supabase.from("perfume_oil_options").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase oil option delete warning:", err);
    }
  }
  const current = await getServerOilOptions(false);
  const filtered = current.filter((o) => o.id !== id);
  writeJsonFile(OIL_OPTIONS_FILE, filtered);
  return filtered.length !== current.length;
}

// ========================================================
// 2. PERFUME BOTTLES WITH ADMIN-UPLOADED IMAGES CRUD
// ========================================================
const LEGACY_STOCK_BOTTLE_IDS = new Set(["bot-classic-50", "bot-prestige-100", "bot-royal-150"]);

export async function getServerBottles(activeOnly = false): Promise<PerfumeBottle[]> {
  let bottles: PerfumeBottle[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("perfume_bottles")
        .select("*")
        .order("display_order", { ascending: true })
        .order("capacity_ml", { ascending: true });

      if (!error && data) {
        bottles = data.map((row: any) => ({
          id: row.id,
          name: row.name,
          imageUrl: row.image_url,
          images: Array.isArray(row.images) && row.images.length > 0 ? row.images : [row.image_url],
          capacityMl: Number(row.capacity_ml),
          capacityLabel: row.capacity_label || `${row.capacity_ml} ML`,
          description: row.description || undefined,
          additionalPrice: Number(row.additional_price ?? 0),
          isAvailable: Boolean(row.is_available),
          displayOrder: Number(row.display_order ?? 0),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase perfume_bottles read failed, falling back to local:", err);
    }
  }

  if (bottles.length === 0) {
    const filePath = path.join(DATA_DIR, BOTTLES_FILE);
    if (!fs.existsSync(filePath)) {
      writeJsonFile(BOTTLES_FILE, DEFAULT_BOTTLES);
      bottles = DEFAULT_BOTTLES;
    } else {
      const stored = readJsonFile<PerfumeBottle[]>(BOTTLES_FILE, DEFAULT_BOTTLES);
      // Remove legacy hardcoded placeholder bottles if those were the only entries
      const onlyLegacy = stored.length > 0 && stored.every((b) => LEGACY_STOCK_BOTTLE_IDS.has(b.id));
      if (onlyLegacy) {
        writeJsonFile(BOTTLES_FILE, []);
        bottles = [];
      } else {
        bottles = stored;
      }
    }
  }

  const sorted = [...bottles].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.capacityMl - b.capacityMl);
  return activeOnly ? sorted.filter((b) => b.isAvailable) : sorted;
}

export async function saveServerBottle(bottle: PerfumeBottle): Promise<PerfumeBottle> {
  const current = await getServerBottles(false);
  const now = new Date().toISOString();
  const primaryImage = bottle.imageUrl || bottle.images?.[0] || "";
  if (!primaryImage) {
    throw new Error("Bottle main image is required.");
  }
  const capacityMl = Number(bottle.capacityMl || 50);
  const allImgs = [primaryImage, ...(bottle.images || []).filter((img) => img && img !== primaryImage)];

  const normalized: PerfumeBottle = {
    ...bottle,
    id: bottle.id || `bot-${Date.now()}`,
    name: bottle.name.trim(),
    imageUrl: primaryImage,
    images: allImgs,
    capacityMl,
    capacityLabel: bottle.capacityLabel?.trim() || `${capacityMl} ML`,
    description: bottle.description?.trim() || undefined,
    additionalPrice: Math.max(0, Number(bottle.additionalPrice || 0)),
    isAvailable: bottle.isAvailable !== false,
    displayOrder: Number(bottle.displayOrder ?? current.length + 1),
    updatedAt: now,
    createdAt: bottle.createdAt || now,
  };

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const payload: Record<string, any> = {
        name: normalized.name,
        image_url: normalized.imageUrl,
        images: normalized.images,
        capacity_ml: normalized.capacityMl,
        capacity_label: normalized.capacityLabel,
        description: normalized.description || null,
        additional_price: normalized.additionalPrice,
        is_available: normalized.isAvailable,
        display_order: normalized.displayOrder,
      };
      if (isUuid(normalized.id)) {
        payload.id = normalized.id;
      }
      const { data, error } = await supabase
        .from("perfume_bottles")
        .upsert(payload)
        .select()
        .single();
      if (!error && data) {
        normalized.id = data.id;
      }
    } catch (err) {
      console.warn("Supabase bottle upsert failed:", err);
    }
  }

  const idx = current.findIndex((b) => b.id === normalized.id);
  const updated = idx >= 0 ? current.map((b) => (b.id === normalized.id ? normalized : b)) : [...current, normalized];
  writeJsonFile(BOTTLES_FILE, updated);
  return normalized;
}

export async function deleteServerBottle(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured() && isUuid(id)) {
    try {
      const supabase = createServerClient();
      await supabase.from("perfume_bottles").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase bottle delete warning:", err);
    }
  }
  const current = await getServerBottles(false);
  const filtered = current.filter((b) => b.id !== id);
  writeJsonFile(BOTTLES_FILE, filtered);
  return filtered.length !== current.length;
}

// ========================================================
// 3. FINAL PERFUME SIZES CRUD
// ========================================================
export async function getServerSizes(activeOnly = false): Promise<PerfumeSizeOption[]> {
  let sizes: PerfumeSizeOption[] = [];

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("perfume_sizes")
        .select("*")
        .order("display_order", { ascending: true })
        .order("size_ml", { ascending: true });

      if (!error && data && data.length > 0) {
        sizes = data.map((row: any) => ({
          id: row.id,
          sizeMl: Number(row.size_ml),
          label: row.label || `${row.size_ml} ML`,
          price: Number(row.price),
          isAvailable: Boolean(row.is_available),
          description: row.description || undefined,
          displayOrder: Number(row.display_order ?? 0),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
      }
    } catch (err) {
      console.warn("Supabase perfume_sizes read failed, falling back to local:", err);
    }
  }

  if (sizes.length === 0) {
    const filePath = path.join(DATA_DIR, SIZES_FILE);
    if (!fs.existsSync(filePath)) {
      writeJsonFile(SIZES_FILE, DEFAULT_PERFUME_SIZES);
      sizes = DEFAULT_PERFUME_SIZES;
    } else {
      sizes = readJsonFile<PerfumeSizeOption[]>(SIZES_FILE, DEFAULT_PERFUME_SIZES);
    }
  }

  const sorted = [...sizes].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.sizeMl - b.sizeMl);
  return activeOnly ? sorted.filter((s) => s.isAvailable) : sorted;
}

export async function saveServerSize(size: PerfumeSizeOption): Promise<PerfumeSizeOption> {
  const current = await getServerSizes(false);
  const now = new Date().toISOString();
  const sizeMl = Number(size.sizeMl);

  const normalized: PerfumeSizeOption = {
    ...size,
    id: size.id || `size-${sizeMl}ml`,
    sizeMl,
    label: size.label?.trim() || `${sizeMl} ML`,
    price: Math.max(0, Number(size.price || 0)),
    isAvailable: size.isAvailable !== false,
    description: size.description?.trim() || undefined,
    displayOrder: Number(size.displayOrder ?? current.length + 1),
    updatedAt: now,
    createdAt: size.createdAt || now,
  };

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const payload: Record<string, any> = {
        size_ml: normalized.sizeMl,
        label: normalized.label,
        price: normalized.price,
        is_available: normalized.isAvailable,
        description: normalized.description || null,
        display_order: normalized.displayOrder,
      };
      if (isUuid(normalized.id)) {
        payload.id = normalized.id;
      }
      const { data, error } = await supabase
        .from("perfume_sizes")
        .upsert(payload, { onConflict: "size_ml" })
        .select()
        .single();
      if (!error && data) {
        normalized.id = data.id;
      }
    } catch (err) {
      console.warn("Supabase size upsert failed:", err);
    }
  }

  const idx = current.findIndex((s) => s.id === normalized.id || s.sizeMl === normalized.sizeMl);
  const updated = idx >= 0 ? current.map((s, i) => (i === idx ? normalized : s)) : [...current, normalized];
  writeJsonFile(SIZES_FILE, updated);
  return normalized;
}

export async function deleteServerSize(id: string): Promise<boolean> {
  if (isSupabaseServerConfigured() && isUuid(id)) {
    try {
      const supabase = createServerClient();
      await supabase.from("perfume_sizes").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase size delete warning:", err);
    }
  }
  const current = await getServerSizes(false);
  const filtered = current.filter((s) => s.id !== id);
  writeJsonFile(SIZES_FILE, filtered);
  return filtered.length !== current.length;
}

// ========================================================
// 4. PRODUCTS HELPER & SERVER-SIDE CUSTOM PERFUME VALIDATOR
// ========================================================
export async function getServerProductsList(): Promise<Product[]> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map(mapSupabaseProductRow);
      }
    } catch (err) {
      console.warn("Supabase products read warning:", err);
    }
  }

  const filePath = path.join(DATA_DIR, PRODUCTS_FILE);
  if (!fs.existsSync(filePath)) {
    writeJsonFile(PRODUCTS_FILE, INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  }
  return readJsonFile<Product[]>(PRODUCTS_FILE, INITIAL_PRODUCTS);
}

export function mapSupabaseProductRow(row: any): Product {
  const details = row.details || {};
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    brand: row.brand || "Sajid Hassan Signature",
    category: row.category || "Imported Perfumes",
    categorySlug: row.category_slug || "imported-perfumes",
    subcategory: row.subcategory || undefined,
    subcategorySlug: row.subcategory_slug || undefined,
    productType: row.product_type || details.productType || undefined,
    productTypeSlug: row.product_type_slug || details.productTypeSlug || undefined,
    referenceNumber: row.reference_number || details.referenceNumber || undefined,
    perfumeCollection: row.perfume_collection || details.perfumeCollection || undefined,
    originalBrandReference: row.original_brand_reference || details.originalBrandReference || undefined,
    fragranceInspiration: row.fragrance_inspiration || details.fragranceInspiration || undefined,
    oilName: row.oil_name || details.oilName || undefined,
    oilConcentration: row.oil_concentration || details.oilConcentration || undefined,
    oilStrength: row.oil_strength || details.oilStrength || undefined,
    longevity: row.longevity || details.longevity || undefined,
    sillage: row.sillage || details.sillage || undefined,
    gender: row.gender || details.gender || undefined,
    additionalDetails: row.additional_details || details.additionalDetails || undefined,
    shortDescription: row.short_description || row.name,
    description: row.description || row.short_description || row.name,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    discountPercentage: row.discount_percentage ? Number(row.discount_percentage) : undefined,
    customPerfumeType: row.custom_perfume_type || undefined,
    perfumeClassification:
      row.perfume_classification || details.perfumeClassification || row.custom_perfume_type || undefined,
    noteIds: Array.isArray(row.note_ids)
      ? row.note_ids
      : Array.isArray(details.noteIds)
      ? details.noteIds
      : undefined,
    seasonIds: Array.isArray(row.season_ids)
      ? row.season_ids
      : Array.isArray(details.seasonIds)
      ? details.seasonIds
      : undefined,
    isCustomizable: Boolean(row.is_customizable),
    isSignaturePerfume: Boolean(row.is_signature_perfume),
    signatureLaunchDate: row.signature_launch_date || undefined,
    images:
      Array.isArray(row.images) && row.images.length > 0
        ? row.images
        : row.image_url
        ? [row.image_url]
        : ["/images/products/imported-perfume.jpg"],
    stockQuantity: Number(row.stock_quantity ?? 10),
    sku: row.sku || undefined,
    isBestSeller: Boolean(row.is_best_seller),
    isNewArrival: Boolean(row.is_new_arrival),
    isFeatured: Boolean(row.is_featured),
    isActive: row.is_active !== false,
    displayOrder: row.display_order !== undefined && row.display_order !== null ? Number(row.display_order) : undefined,
    fragranceNotes:
      row.fragrance_notes && Object.keys(row.fragrance_notes).length > 0
        ? row.fragrance_notes
        : details.fragranceNotes,
    details,
  };
}

export async function validateAndCalculateCustomPerfumeServer(
  config: CustomPerfumeConfig
): Promise<{
  valid: boolean;
  error?: string;
  sanitizedConfig?: CustomPerfumeConfig;
  unitPrice?: number;
}> {
  const [customPerfumes, catalogProducts, oils, bottles, sizes] = await Promise.all([
    getServerCustomPerfumes(false),
    getServerProductsList(),
    getServerOilOptions(false),
    getServerBottles(false),
    getServerSizes(false),
  ]);

  let basePerfumePrice = 0;
  let matchedCustom: CustomPerfumeProduct | undefined;
  let matchedLegacy: Product | undefined;

  if (config.basePerfumeId) {
    matchedCustom = customPerfumes.find(
      (p) => p.id === config.basePerfumeId || p.slug === config.basePerfumeId
    );
    if (!matchedCustom) {
      matchedLegacy = catalogProducts.find(
        (p) => p.id === config.basePerfumeId || p.slug === config.basePerfumeId
      );
    }

    if (!matchedCustom && !matchedLegacy) {
      return {
        valid: false,
        error: `Selected perfume "${config.basePerfumeName || config.basePerfumeId}" is no longer available.`,
      };
    }

    if (matchedCustom) {
      if (!matchedCustom.isAvailable || (matchedCustom.stockQuantity !== undefined && matchedCustom.stockQuantity <= 0)) {
        return { valid: false, error: `"${matchedCustom.name}" is currently unavailable or out of stock.` };
      }
      basePerfumePrice = Number(matchedCustom.price || 0);
    } else if (matchedLegacy) {
      if (matchedLegacy.isActive === false || matchedLegacy.stockQuantity <= 0) {
        return { valid: false, error: `"${matchedLegacy.name}" is currently unavailable or out of stock.` };
      }
      basePerfumePrice = Number(matchedLegacy.price || 0);
    }
  }

  // 1. Validate Final Perfume Size
  const matchedSize =
    (config.sizeOptionId ? sizes.find((s) => s.id === config.sizeOptionId) : undefined) ||
    (config.sizeMl ? sizes.find((s) => s.sizeMl === Number(config.sizeMl)) : undefined) ||
    sizes.find((s) => s.label.toLowerCase() === config.bottleSize?.toLowerCase());

  if (!matchedSize) {
    return { valid: false, error: "Selected final perfume size was not found." };
  }
  if (!matchedSize.isAvailable) {
    return { valid: false, error: `Selected perfume size "${matchedSize.label}" is currently unavailable.` };
  }

  // 2. Validate Oil Concentration belongs to the Selected Perfume Size
  const matchedOil =
    (config.oilOptionId ? oils.find((o) => o.id === config.oilOptionId) : undefined) ||
    oils.find(
      (o) =>
        (o.sizeId === matchedSize.id || o.sizeMl === matchedSize.sizeMl) &&
        o.quantityLabel.toLowerCase() === (config.oilQuantityLabel || config.oilConcentration)?.toLowerCase()
    );

  if (!matchedOil) {
    return { valid: false, error: "Selected oil concentration option was not found." };
  }
  if (!matchedOil.isAvailable) {
    return { valid: false, error: `Selected oil option "${matchedOil.quantityLabel}" is currently unavailable.` };
  }
  if (matchedOil.sizeMl !== matchedSize.sizeMl && matchedOil.sizeId !== matchedSize.id) {
    return {
      valid: false,
      error: `Oil concentration "${matchedOil.quantityLabel}" is calibrated for ${matchedOil.sizeMl} ML and cannot be combined with ${matchedSize.label}.`,
    };
  }

  // 3. Validate Perfume Bottle (Required if active bottles exist) + Capacity Compatibility
  const activeBottles = bottles.filter((b) => b.isAvailable);
  let matchedBottle: PerfumeBottle | undefined;

  if (config.bottleId) {
    matchedBottle = bottles.find((b) => b.id === config.bottleId);
    if (!matchedBottle) {
      return { valid: false, error: "Selected perfume bottle was not found." };
    }
    if (!matchedBottle.isAvailable) {
      return { valid: false, error: `Selected bottle "${matchedBottle.name}" is currently unavailable.` };
    }
    if (matchedBottle.capacityMl < matchedSize.sizeMl) {
      return {
        valid: false,
        error: `Bottle "${matchedBottle.name}" (${matchedBottle.capacityMl} ML) cannot accommodate ${matchedSize.label}. Please select a bottle with at least ${matchedSize.sizeMl} ML capacity.`,
      };
    }
  } else if (activeBottles.length > 0) {
    return { valid: false, error: "Please select a perfume bottle from Choose Your Bottle." };
  }

  const oilPrice = Number(matchedOil.price || 0);
  const sizePrice = Number(matchedSize.price || 0);
  const bottlePrice = matchedBottle ? Number(matchedBottle.additionalPrice || 0) : 0;

  const unitPrice = Math.max(0, basePerfumePrice + sizePrice + oilPrice + bottlePrice);
  const qty = Math.max(1, Number(config.quantity || 1));

  const priceBreakdown: CustomPerfumePriceBreakdown = {
    basePerfumePrice,
    sizeBasePrice: sizePrice,
    oilPrice,
    bottlePrice,
    sizePrice,
  };

  const sanitizedConfig: CustomPerfumeConfig = {
    ...config,
    fragranceType: matchedCustom?.perfumeType || matchedLegacy?.customPerfumeType || config.fragranceType,
    basePerfumeId: matchedCustom?.id || matchedLegacy?.id || config.basePerfumeId,
    basePerfumeName: matchedCustom?.name || matchedLegacy?.name || config.basePerfumeName,
    basePerfumeBrand: matchedCustom?.brandName || matchedLegacy?.brand || config.basePerfumeBrand,
    basePerfumeImage: matchedCustom?.mainImage || matchedLegacy?.images?.[0] || config.basePerfumeImage,
    basePerfumeFragranceFamily:
      matchedCustom?.fragranceFamily || matchedLegacy?.details?.fragranceFamily || config.basePerfumeFragranceFamily,
    topNotes: matchedCustom?.topNotes || matchedLegacy?.fragranceNotes?.topNotes || config.topNotes,
    middleNotes: matchedCustom?.middleNotes || matchedLegacy?.fragranceNotes?.heartNotes || config.middleNotes,
    baseNotes: matchedCustom?.baseNotes || matchedLegacy?.fragranceNotes?.baseNotes || config.baseNotes,
    perfumeReferenceNumber:
      matchedCustom?.originalPerfumeReference ||
      matchedLegacy?.referenceNumber ||
      matchedLegacy?.sku ||
      config.perfumeReferenceNumber,
    oilOptionId: matchedOil.id,
    oilQuantityLabel: matchedOil.quantityLabel,
    oilConcentrationLabel: matchedOil.concentrationLabel,
    oilConcentration: matchedOil.quantityLabel,
    oilPrice,
    bottleId: matchedBottle?.id,
    bottleName: matchedBottle?.name,
    bottleCapacityMl: matchedBottle?.capacityMl,
    bottleImage: matchedBottle?.imageUrl,
    bottlePrice,
    sizeOptionId: matchedSize.id,
    sizeMl: matchedSize.sizeMl,
    bottleSize: matchedSize.label,
    sizePrice,
    basePerfumePrice,
    priceBreakdown,
    quantity: qty,
    pricePerUnit: unitPrice,
    totalPrice: unitPrice * qty,
  };

  return { valid: true, sanitizedConfig, unitPrice };
}
