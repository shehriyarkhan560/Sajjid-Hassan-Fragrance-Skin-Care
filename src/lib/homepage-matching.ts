import {
  BrandShowcaseItem,
  FragranceNoteItem,
  GenderCollectionItem,
  HomepageSectionsConfig,
  Product,
  SeasonCollectionItem,
} from "@/types";

export function slugifyValue(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function getBrandMatchedProducts(
  brand: Pick<BrandShowcaseItem, "name" | "slug" | "productIds">,
  products: Product[]
): Product[] {
  const nameLower = brand.name.toLowerCase().trim();
  const slugLower = (brand.slug || slugifyValue(brand.name)).toLowerCase();
  const explicitIds = new Set(brand.productIds || []);

  return products.filter((p) => {
    if (p.isActive === false) return false;
    if (explicitIds.has(p.id)) return true;

    const prodBrand = (p.brand || "").toLowerCase().trim();
    if (prodBrand === nameLower || slugifyValue(prodBrand) === slugLower) return true;

    const ref = (p.originalBrandReference || "").toLowerCase();
    const insp = (p.fragranceInspiration || "").toLowerCase();
    return Boolean((ref && ref.includes(nameLower)) || (insp && insp.includes(nameLower)));
  });
}

export function getGenderMatchedProducts(
  gender: Pick<GenderCollectionItem, "title" | "slug" | "productIds">,
  products: Product[]
): Product[] {
  const titleLower = gender.title.toLowerCase().trim();
  const slugLower = (gender.slug || slugifyValue(gender.title)).toLowerCase();
  const explicitIds = new Set(gender.productIds || []);

  return products.filter((p) => {
    if (p.isActive === false) return false;
    if (explicitIds.has(p.id)) return true;

    const prodGender = (p.gender || "").toLowerCase().trim();
    if (!prodGender) return false;
    return prodGender === slugLower || prodGender === titleLower;
  });
}

export function getNoteMatchedProducts(
  note: Pick<FragranceNoteItem, "name" | "slug" | "keywords" | "productIds"> & { id?: string },
  products: Product[]
): Product[] {
  const explicitIds = new Set(note.productIds || []);
  const noteIdLower = (note.id || "").toLowerCase().trim();
  const noteSlugLower = (note.slug || slugifyValue(note.name)).toLowerCase().trim();
  const terms = (
    note.keywords && note.keywords.length > 0 ? note.keywords : [note.name]
  )
    .map((t) => t.toLowerCase().trim())
    .filter(Boolean);

  return products.filter((p) => {
    if (p.isActive === false) return false;
    if (explicitIds.has(p.id)) return true;

    // 1. Explicit relational assignment via product.noteIds
    if (Array.isArray(p.noteIds) && p.noteIds.length > 0) {
      const assigned = p.noteIds.some((nid) => {
        const clean = nid.toLowerCase().trim();
        return (
          (noteIdLower && clean === noteIdLower) ||
          clean === noteSlugLower ||
          clean === `note-${noteSlugLower}`
        );
      });
      if (assigned) return true;
    }

    // 2. Fallback keyword match against structured fragranceNotes text
    const haystackParts = [
      ...(p.fragranceNotes?.topNotes || []),
      ...(p.fragranceNotes?.heartNotes || []),
      ...(p.fragranceNotes?.baseNotes || []),
      ...(p.fragranceNotes?.mainAccords || []),
      p.fragranceNotes?.fragranceCharacter || "",
      p.details?.fragranceFamily || "",
    ];
    const haystack = haystackParts.join(" ").toLowerCase();
    return Boolean(haystack.trim()) && terms.some((term) => haystack.includes(term));
  });
}

export function getSeasonMatchedProducts(
  season: Pick<SeasonCollectionItem, "name" | "slug" | "productIds"> & { id?: string },
  products: Product[]
): Product[] {
  const explicitIds = new Set(season.productIds || []);
  const seasonIdLower = (season.id || "").toLowerCase().trim();
  const nameLower = season.name.toLowerCase().trim();
  const slugLower = (season.slug || slugifyValue(season.name)).toLowerCase();

  return products.filter((p) => {
    if (p.isActive === false) return false;
    if (explicitIds.has(p.id)) return true;

    // 1. Explicit relational assignment via product.seasonIds
    if (Array.isArray(p.seasonIds) && p.seasonIds.length > 0) {
      const assigned = p.seasonIds.some((sid) => {
        const clean = sid.toLowerCase().trim();
        return (
          (seasonIdLower && clean === seasonIdLower) ||
          clean === slugLower ||
          clean === nameLower ||
          clean === `season-${slugLower}`
        );
      });
      if (assigned) return true;
    }

    // 2. Fallback match against fragranceNotes.season string
    const prodSeason = (p.fragranceNotes?.season || "").toLowerCase();
    if (!prodSeason) return false;
    return prodSeason.includes(nameLower) || prodSeason.includes(slugLower);
  });
}

export function getBestSellerProducts(
  config: Pick<HomepageSectionsConfig, "bestSellerProductIds"> | null | undefined,
  products: Product[]
): Product[] {
  const active = products.filter((p) => p.isActive !== false);
  const configuredIds = config?.bestSellerProductIds || [];

  if (configuredIds.length > 0) {
    const map = new Map(active.map((p) => [p.id, p]));
    const ordered = configuredIds
      .map((id) => map.get(id))
      .filter((p): p is Product => Boolean(p));
    if (ordered.length > 0) return ordered;
  }

  // Never automatically mix Hair Care (or Skin Care) products into Best Sellers
  const nonCarePool = active.filter(
    (p) =>
      p.categorySlug !== "hair-care" &&
      p.category?.toLowerCase() !== "hair care" &&
      p.categorySlug !== "skin-care" &&
      p.category?.toLowerCase() !== "skin care"
  );

  const bestSellers = nonCarePool.filter((p) => p.isBestSeller);
  if (bestSellers.length > 0) return bestSellers;

  const featured = nonCarePool.filter((p) => p.isFeatured);
  return featured.length > 0 ? featured : nonCarePool;
}

export function getCollectionCarouselProducts(
  collection: { isEnabled?: boolean; productIds?: string[] } | undefined,
  fallbackCategorySlug: string,
  products: Product[],
  includeInactive = false
): Product[] {
  if (collection && collection.isEnabled === false && !includeInactive) {
    return [];
  }

  const pool = includeInactive
    ? products
    : products.filter((p) => p.isActive !== false);
  const configuredIds = collection?.productIds;

  if (Array.isArray(configuredIds)) {
    const map = new Map(pool.map((p) => [p.id, p]));
    return configuredIds
      .map((id) => map.get(id))
      .filter((p): p is Product => Boolean(p));
  }

  return pool
    .filter(
      (p) =>
        p.categorySlug === fallbackCategorySlug ||
        slugifyValue(p.category || "") === fallbackCategorySlug
    )
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
}
