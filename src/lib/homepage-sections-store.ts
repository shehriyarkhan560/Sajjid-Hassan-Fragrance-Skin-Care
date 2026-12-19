import fs from "fs";
import path from "path";
import {
  BrandShowcaseItem,
  FragranceNoteItem,
  GenderCollectionItem,
  HomepageSectionsConfig,
  Product,
  SeasonCollectionItem,
} from "@/types";
import {
  getBrandMatchedProducts,
  getGenderMatchedProducts,
  getNoteMatchedProducts,
  getSeasonMatchedProducts,
  slugifyValue,
} from "./homepage-matching";
import { getServerProductsList } from "./custom-studio-store";
import { createServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const DATA_DIR = path.join(process.cwd(), "data");
const SECTIONS_FILE = "homepage_sections.json";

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

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionsConfig = {
  brands: [
    {
      id: "brand-sajid-hassan",
      name: "Sajid Hassan",
      slug: "sajid-hassan",
      image: "/images/sections/brands/sajid-hassan.png",
      productIds: [
        "prod-sample-fr-01",
        "prod-sample-fr-02",
        "prod-sample-fr-03",
        "prod-sample-ar-01",
        "prod-sample-ar-02",
        "prod-sample-ar-03",
        "prod-att-01",
        "prod-att-02",
        "prod-bsp-01",
        "prod-oudh-01",
      ],
      displayOrder: 1,
      isActive: true,
    },
    {
      id: "brand-chanel",
      name: "Chanel",
      slug: "chanel",
      image: "/images/sections/brands/chanel.png",
      productIds: [],
      displayOrder: 2,
      isActive: true,
    },
    {
      id: "brand-creed",
      name: "Creed",
      slug: "creed",
      image: "/images/sections/brands/creed.png",
      productIds: [],
      displayOrder: 3,
      isActive: true,
    },
    {
      id: "brand-dior",
      name: "Dior",
      slug: "dior",
      image: "/images/sections/brands/dior.png",
      productIds: [],
      displayOrder: 4,
      isActive: true,
    },
    {
      id: "brand-calvin-klein",
      name: "Calvin Klein",
      slug: "calvin-klein",
      image: "/images/sections/brands/calvin-klein.png",
      productIds: [],
      displayOrder: 5,
      isActive: true,
    },
    {
      id: "brand-mfk",
      name: "Maison Francis Kurkdjian",
      slug: "maison-francis-kurkdjian",
      image: "/images/sections/brands/maison-francis-kurkdjian.png",
      productIds: [],
      displayOrder: 6,
      isActive: true,
    },
    {
      id: "brand-maison-crivelli",
      name: "Maison Crivelli",
      slug: "maison-crivelli",
      image: "/images/sections/brands/maison-crivelli.png",
      productIds: [],
      displayOrder: 7,
      isActive: true,
    },
  ],
  genders: [
    {
      id: "gender-men",
      title: "Men",
      slug: "men",
      image: "/images/sections/genders/men.jpg",
      productIds: [
        "prod-sample-fr-02",
        "prod-perf-01",
        "prod-perf-02",
        "prod-bsp-01",
        "prod-sample-ar-03",
      ],
      displayOrder: 1,
      isActive: true,
    },
    {
      id: "gender-women",
      title: "Women",
      slug: "women",
      image: "/images/sections/genders/women.jpg",
      productIds: [
        "prod-sample-fr-01",
        "prod-sample-fr-03",
        "prod-perf-03",
        "prod-sample-ar-02",
      ],
      displayOrder: 2,
      isActive: true,
    },
    {
      id: "gender-unisex",
      title: "Unisex",
      slug: "unisex",
      image: "/images/sections/genders/unisex.jpg",
      productIds: [
        "prod-sample-ar-01",
        "prod-att-01",
        "prod-att-02",
        "prod-oudh-01",
      ],
      displayOrder: 3,
      isActive: true,
    },
  ],
  notes: [
    {
      id: "note-oud",
      name: "Oud",
      slug: "oud",
      image: "/images/sections/notes/oud.png",
      keywords: ["oud", "agarwood", "oudh", "bakhoor"],
      productIds: [],
      displayOrder: 1,
      isActive: true,
    },
    {
      id: "note-amber",
      name: "Amber",
      slug: "amber",
      image: "/images/sections/notes/amber.png",
      keywords: ["amber", "ambergris"],
      productIds: [],
      displayOrder: 2,
      isActive: true,
    },
    {
      id: "note-fruity",
      name: "Fruity",
      slug: "fruity",
      image: "/images/sections/notes/fruity.png",
      keywords: ["fruity", "plum", "lychee", "peach", "apple", "mango"],
      productIds: [],
      displayOrder: 3,
      isActive: true,
    },
    {
      id: "note-musk",
      name: "Musk",
      slug: "musk",
      image: "/images/sections/notes/musk.png",
      keywords: ["musk", "miskeen"],
      productIds: [],
      displayOrder: 4,
      isActive: true,
    },
    {
      id: "note-citrus-fresh",
      name: "Citrus & Fresh",
      slug: "citrus-fresh",
      image: "/images/sections/notes/citrus-fresh.png",
      keywords: ["citrus", "fresh", "bergamot", "lemon", "mint", "lavender", "eucalyptus", "peppermint"],
      productIds: [],
      displayOrder: 5,
      isActive: true,
    },
    {
      id: "note-wood",
      name: "Wood",
      slug: "wood",
      image: "/images/sections/notes/wood.png",
      keywords: ["wood", "woody", "cedarwood", "sandalwood", "vetiver"],
      productIds: [],
      displayOrder: 6,
      isActive: true,
    },
    {
      id: "note-sweet",
      name: "Sweet",
      slug: "sweet",
      image: "/images/sections/notes/sweet.png",
      keywords: ["sweet", "vanilla", "caramel", "tonka", "honey"],
      productIds: [],
      displayOrder: 7,
      isActive: true,
    },
    {
      id: "note-floral",
      name: "Floral",
      slug: "floral",
      image: "/images/sections/notes/floral.png",
      keywords: ["floral", "rose", "jasmine", "peony", "iris", "magnolia"],
      productIds: [],
      displayOrder: 8,
      isActive: true,
    },
    {
      id: "note-spicy",
      name: "Spicy",
      slug: "spicy",
      image: "/images/sections/notes/spicy.png",
      keywords: ["spicy", "saffron", "pepper", "cinnamon", "spice"],
      productIds: [],
      displayOrder: 9,
      isActive: true,
    },
  ],
  seasons: [
    {
      id: "season-autumn",
      name: "Autumn",
      slug: "autumn",
      image: "/images/sections/seasons/autumn.jpg",
      productIds: ["prod-sample-fr-01", "prod-sample-ar-03", "prod-cnd-01", "prod-oudh-01"],
      displayOrder: 1,
      isActive: true,
    },
    {
      id: "season-summer",
      name: "Summer",
      slug: "summer",
      image: "/images/sections/seasons/summer.jpg",
      productIds: ["prod-sample-fr-02", "prod-bsp-01", "prod-perf-01", "prod-sample-ar-02"],
      displayOrder: 2,
      isActive: true,
    },
    {
      id: "season-winter",
      name: "Winter",
      slug: "winter",
      image: "/images/sections/seasons/winter.jpg",
      productIds: ["prod-sample-ar-01", "prod-att-02", "prod-perf-02", "prod-bak-02"],
      displayOrder: 3,
      isActive: true,
    },
    {
      id: "season-spring",
      name: "Spring",
      slug: "spring",
      image: "/images/sections/seasons/spring.jpg",
      productIds: ["prod-sample-fr-03", "prod-perf-03", "prod-att-01", "prod-dif-01"],
      displayOrder: 4,
      isActive: true,
    },
  ],
  bestSellerProductIds: [],
  hairCare: {
    isEnabled: true,
    productIds: ["prod-hair-01", "prod-hair-02"],
  },
  skinCare: {
    isEnabled: true,
    productIds: ["prod-skn-01", "prod-skn-02", "prod-skn-03", "prod-cos-01", "prod-cos-02"],
  },
  sectionMeta: {
    categories: { key: "categories", heading: "Shop by Category", description: "", isVisible: true, displayOrder: 1 },
    brands: { key: "brands", heading: "Shop by Brands", description: "", isVisible: true, displayOrder: 2 },
    genders: { key: "genders", heading: "Shop by Gender", description: "", isVisible: true, displayOrder: 3 },
    bestSellers: { key: "bestSellers", heading: "Our Best Sellers", description: "", isVisible: true, displayOrder: 4 },
    hairCare: { key: "hairCare", heading: "Hair Care", description: "", isVisible: true, displayOrder: 5 },
    skinCare: { key: "skinCare", heading: "Skin Care", description: "", isVisible: true, displayOrder: 6 },
    notes: { key: "notes", heading: "Shop by Notes", description: "", isVisible: true, displayOrder: 7 },
    seasons: { key: "seasons", heading: "Scent by Season", description: "", isVisible: true, displayOrder: 8 },
  },
};

function normalizeConfigObject(loaded: Partial<HomepageSectionsConfig>): HomepageSectionsConfig {
  const defaultMeta = DEFAULT_HOMEPAGE_SECTIONS.sectionMeta!;
  const mergedMeta: HomepageSectionsConfig["sectionMeta"] = { ...defaultMeta };
  if (loaded.sectionMeta && typeof loaded.sectionMeta === "object") {
    for (const [key, val] of Object.entries(loaded.sectionMeta)) {
      if (val && typeof val === "object") {
        mergedMeta[key] = {
          ...(defaultMeta[key] || { key, heading: key, isVisible: true, displayOrder: 99 }),
          ...val,
          key,
          isVisible: val.isVisible !== false,
        };
      }
    }
  }
  return {
    brands: Array.isArray(loaded.brands) ? loaded.brands : DEFAULT_HOMEPAGE_SECTIONS.brands,
    genders: Array.isArray(loaded.genders) ? loaded.genders : DEFAULT_HOMEPAGE_SECTIONS.genders,
    notes: Array.isArray(loaded.notes) ? loaded.notes : DEFAULT_HOMEPAGE_SECTIONS.notes,
    seasons: Array.isArray(loaded.seasons) ? loaded.seasons : DEFAULT_HOMEPAGE_SECTIONS.seasons,
    bestSellerProductIds: Array.isArray(loaded.bestSellerProductIds) ? loaded.bestSellerProductIds : [],
    hairCare: loaded.hairCare
      ? {
          isEnabled: loaded.hairCare.isEnabled !== false,
          productIds: Array.isArray(loaded.hairCare.productIds) ? loaded.hairCare.productIds : [],
        }
      : DEFAULT_HOMEPAGE_SECTIONS.hairCare,
    skinCare: loaded.skinCare
      ? {
          isEnabled: loaded.skinCare.isEnabled !== false,
          productIds: Array.isArray(loaded.skinCare.productIds) ? loaded.skinCare.productIds : [],
        }
      : DEFAULT_HOMEPAGE_SECTIONS.skinCare,
    sectionMeta: mergedMeta,
    updatedAt: loaded.updatedAt,
  };
}

export function getStoredHomepageSections(): HomepageSectionsConfig {
  const filePath = path.join(DATA_DIR, SECTIONS_FILE);
  if (!fs.existsSync(filePath)) {
    const initial: HomepageSectionsConfig = {
      ...DEFAULT_HOMEPAGE_SECTIONS,
      updatedAt: new Date().toISOString(),
    };
    writeJsonFile(SECTIONS_FILE, initial);
    return initial;
  }
  const loaded = readJsonFile<Partial<HomepageSectionsConfig>>(SECTIONS_FILE, {});
  return normalizeConfigObject(loaded);
}

export function enrichHomepageSections(
  config: HomepageSectionsConfig,
  products: Product[]
): HomepageSectionsConfig {
  return {
    ...config,
    brands: [...config.brands]
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
      .map((b) => ({
        ...b,
        slug: b.slug || slugifyValue(b.name),
        productCount: getBrandMatchedProducts(b, products).length,
      })),
    genders: [...config.genders]
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
      .map((g) => ({
        ...g,
        slug: g.slug || slugifyValue(g.title),
        productCount: getGenderMatchedProducts(g, products).length,
      })),
    notes: [...config.notes]
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
      .map((n) => ({
        ...n,
        slug: n.slug || slugifyValue(n.name),
        productCount: getNoteMatchedProducts(n, products).length,
      })),
    seasons: [...config.seasons]
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
      .map((s) => ({
        ...s,
        slug: s.slug || slugifyValue(s.name),
        productCount: getSeasonMatchedProducts(s, products).length,
      })),
  };
}

export async function getEnrichedHomepageSections(): Promise<HomepageSectionsConfig> {
  let config = getStoredHomepageSections();
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "homepage_sections")
        .maybeSingle();
      if (!error && data?.value) {
        config = normalizeConfigObject(data.value);
      }
    } catch (e) {
      console.warn("Supabase homepage_sections read failed:", e);
    }
  }
  const products = await getServerProductsList();
  return enrichHomepageSections(config, products);
}

export async function saveHomepageSectionsConfigAsync(
  next: HomepageSectionsConfig
): Promise<HomepageSectionsConfig> {
  const toSave = saveHomepageSectionsConfig(next, true);
  if (isSupabaseServerConfigured()) {
    const supabase = createServerClient();
    const { error } = await supabase
      .from("store_settings")
      .upsert(
        {
          key: "homepage_sections",
          value: toSave,
          updated_at: toSave.updatedAt,
        },
        { onConflict: "key" }
      );
    if (error) {
      throw new Error(`Failed to persist homepage sections in database: ${error.message}`);
    }
  }
  return toSave;
}

export function saveHomepageSectionsConfig(
  next: HomepageSectionsConfig,
  skipSupabase = false
): HomepageSectionsConfig {
  const normalized: HomepageSectionsConfig = {
    brands: (next.brands || []).map((b: BrandShowcaseItem, idx) => ({
      ...b,
      id: b.id || `brand-${slugifyValue(b.name)}-${Date.now()}`,
      slug: b.slug || slugifyValue(b.name),
      productIds: Array.isArray(b.productIds) ? b.productIds : [],
      displayOrder: b.displayOrder ?? idx + 1,
      isActive: b.isActive !== false,
    })),
    genders: (next.genders || []).map((g: GenderCollectionItem, idx) => ({
      ...g,
      id: g.id || `gender-${slugifyValue(g.title)}`,
      slug: g.slug || slugifyValue(g.title),
      productIds: Array.isArray(g.productIds) ? g.productIds : [],
      displayOrder: g.displayOrder ?? idx + 1,
      isActive: g.isActive !== false,
    })),
    notes: (next.notes || []).map((n: FragranceNoteItem, idx) => ({
      ...n,
      id: n.id || `note-${slugifyValue(n.name)}-${Date.now()}`,
      slug: n.slug || slugifyValue(n.name),
      keywords: Array.isArray(n.keywords) ? n.keywords : [n.name.toLowerCase()],
      productIds: Array.isArray(n.productIds) ? n.productIds : [],
      displayOrder: n.displayOrder ?? idx + 1,
      isActive: n.isActive !== false,
    })),
    seasons: (next.seasons || []).map((s: SeasonCollectionItem, idx) => ({
      ...s,
      id: s.id || `season-${slugifyValue(s.name)}`,
      slug: s.slug || slugifyValue(s.name),
      productIds: Array.isArray(s.productIds) ? s.productIds : [],
      displayOrder: s.displayOrder ?? idx + 1,
      isActive: s.isActive !== false,
    })),
    bestSellerProductIds: Array.isArray(next.bestSellerProductIds)
      ? next.bestSellerProductIds
      : [],
    hairCare: next.hairCare
      ? {
          isEnabled: next.hairCare.isEnabled !== false,
          productIds: Array.isArray(next.hairCare.productIds) ? next.hairCare.productIds : [],
        }
      : DEFAULT_HOMEPAGE_SECTIONS.hairCare,
    skinCare: next.skinCare
      ? {
          isEnabled: next.skinCare.isEnabled !== false,
          productIds: Array.isArray(next.skinCare.productIds) ? next.skinCare.productIds : [],
        }
      : DEFAULT_HOMEPAGE_SECTIONS.skinCare,
    sectionMeta: next.sectionMeta || DEFAULT_HOMEPAGE_SECTIONS.sectionMeta,
    updatedAt: new Date().toISOString(),
  };

  // Strip derived productCount before persisting
  const toSave: HomepageSectionsConfig = {
    ...normalized,
    brands: normalized.brands.map(({ productCount: _c, ...rest }) => rest),
    genders: normalized.genders.map(({ productCount: _c, ...rest }) => rest),
    notes: normalized.notes.map(({ productCount: _c, ...rest }) => rest),
    seasons: normalized.seasons.map(({ productCount: _c, ...rest }) => rest),
  };

  writeJsonFile(SECTIONS_FILE, toSave);

  if (!skipSupabase && isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      supabase
        .from("store_settings")
        .upsert(
          {
            key: "homepage_sections",
            value: toSave,
            updated_at: toSave.updatedAt,
          },
          { onConflict: "key" }
        )
        .then(({ error }) => {
          if (error) console.warn("Supabase homepage_sections write failed:", error.message);
        });
    } catch (e) {
      console.warn("Supabase homepage_sections upsert error:", e);
    }
  }

  return toSave;
}
