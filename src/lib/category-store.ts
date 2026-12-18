import fs from "fs";
import path from "path";
import { HierarchicalCategory, SubcategoryConfig, ProductTypeConfig, Product } from "@/types";
import { INITIAL_HIERARCHICAL_CATEGORIES } from "./data/hierarchical-categories";

const DATA_DIR = path.join(process.cwd(), "data");
const CATEGORIES_FILE = "categories.json";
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

function getStoredProducts(): Product[] {
  return readJsonFile<Product[]>(PRODUCTS_FILE, []);
}

// ========================================================
// 1. GET ALL HIERARCHICAL CATEGORIES
// ========================================================
export function getHierarchicalCategories(): HierarchicalCategory[] {
  let categories = readJsonFile<HierarchicalCategory[]>(CATEGORIES_FILE, []);
  if (!categories || categories.length === 0) {
    categories = INITIAL_HIERARCHICAL_CATEGORIES;
    writeJsonFile(CATEGORIES_FILE, categories);
  }
  return categories;
}

// ========================================================
// 2. LIVE PRODUCT COUNTS
// ========================================================
export function getCategoryAndSubcategoryProductCounts(): {
  categoryCounts: Record<string, number>;
  subcategoryCounts: Record<string, number>;
} {
  const products = getStoredProducts();
  const categoryCounts: Record<string, number> = {};
  const subcategoryCounts: Record<string, number> = {};

  products.forEach((p) => {
    // Count for main category
    if (p.category) {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    }
    if (p.categorySlug) {
      categoryCounts[p.categorySlug] = (categoryCounts[p.categorySlug] || 0) + 1;
    }

    // Count for subcategory
    if (p.subcategory) {
      subcategoryCounts[p.subcategory] = (subcategoryCounts[p.subcategory] || 0) + 1;
    }
    if (p.subcategorySlug) {
      subcategoryCounts[p.subcategorySlug] = (subcategoryCounts[p.subcategorySlug] || 0) + 1;
    }
  });

  return { categoryCounts, subcategoryCounts };
}

// ========================================================
// 3. SAVE / UPDATE MAIN CATEGORY
// ========================================================
export function saveMainCategory(data: Partial<HierarchicalCategory>): HierarchicalCategory {
  const categories = getHierarchicalCategories();
  const slug = data.slug || data.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `cat-${Date.now()}`;

  const existingIdx = categories.findIndex((c) => c.id === data.id || c.slug === slug);
  let result: HierarchicalCategory;

  if (existingIdx !== -1) {
    categories[existingIdx] = {
      ...categories[existingIdx],
      ...data,
      name: data.name || categories[existingIdx].name,
      slug,
      customLink:
        data.customLink !== undefined
          ? data.customLink.trim() || undefined
          : categories[existingIdx].customLink,
      badge:
        data.badge !== undefined
          ? data.badge.trim() || undefined
          : categories[existingIdx].badge,
      badgeColor:
        data.badgeColor !== undefined
          ? data.badgeColor.trim() || undefined
          : categories[existingIdx].badgeColor,
      subcategories: categories[existingIdx].subcategories || [],
    };
    result = categories[existingIdx];
  } else {
    result = {
      id: data.id || `cat-${slug}`,
      name: data.name || "New Category",
      slug,
      customLink: data.customLink?.trim() || undefined,
      badge: data.badge?.trim() || undefined,
      badgeColor: data.badgeColor?.trim() || undefined,
      description: data.description || "",
      image: data.image || "/images/products/imported-perfume.jpg",
      featured: data.featured ?? false,
      displayOrder: data.displayOrder ?? categories.length + 1,
      isActive: data.isActive !== false,
      subcategories: data.subcategories || [],
    };
    categories.push(result);
  }

  writeJsonFile(CATEGORIES_FILE, categories);
  return result;
}

// ========================================================
// 4. DELETE MAIN CATEGORY (WITH SAFETY VALIDATION)
// ========================================================
export function deleteMainCategory(categoryId: string): { success: boolean; error?: string } {
  const categories = getHierarchicalCategories();
  const category = categories.find((c) => c.id === categoryId || c.slug === categoryId);

  if (!category) {
    return { success: false, error: "Category not found." };
  }

  // Safety Check: Are any products assigned to this category or its subcategories?
  const products = getStoredProducts();
  const subSlugs = category.subcategories?.map((s) => s.slug.toLowerCase()) || [];
  const subNames = category.subcategories?.map((s) => s.name.toLowerCase()) || [];

  const attachedProducts = products.filter(
    (p) =>
      p.category === category.name ||
      p.categorySlug === category.slug ||
      (p.subcategory && subNames.includes(p.subcategory.toLowerCase())) ||
      (p.subcategorySlug && subSlugs.includes(p.subcategorySlug.toLowerCase()))
  );

  if (attachedProducts.length > 0) {
    return {
      success: false,
      error: `Cannot delete '${category.name}' because ${attachedProducts.length} product(s) are currently assigned to it. Please reassign or delete these products first.`,
    };
  }

  const updated = categories.filter((c) => c.id !== category.id);
  writeJsonFile(CATEGORIES_FILE, updated);
  return { success: true };
}

// ========================================================
// 5. SAVE / UPDATE SUBCATEGORY
// ========================================================
export function saveSubcategory(
  mainCategoryIdOrSlug: string,
  data: Partial<SubcategoryConfig>
): { success: boolean; subcategory?: SubcategoryConfig; error?: string } {
  const categories = getHierarchicalCategories();
  const catIdx = categories.findIndex((c) => c.id === mainCategoryIdOrSlug || c.slug === mainCategoryIdOrSlug);

  if (catIdx === -1) {
    return { success: false, error: "Main category could not be found." };
  }

  const mainCategory = categories[catIdx];
  if (!mainCategory.subcategories) mainCategory.subcategories = [];

  const slug = data.slug || data.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `sub-${Date.now()}`;
  const subIdx = mainCategory.subcategories.findIndex((s) => s.id === data.id || s.slug === slug);

  let result: SubcategoryConfig;
  if (subIdx !== -1) {
    mainCategory.subcategories[subIdx] = {
      ...mainCategory.subcategories[subIdx],
      ...data,
      name: data.name || mainCategory.subcategories[subIdx].name,
      slug,
      parentId: mainCategory.id,
      parentName: mainCategory.name,
      productTypes: mainCategory.subcategories[subIdx].productTypes || [],
    };
    result = mainCategory.subcategories[subIdx];
  } else {
    result = {
      id: data.id || `sub-${slug}`,
      name: data.name || "New Subcategory",
      slug,
      parentId: mainCategory.id,
      parentName: mainCategory.name,
      description: data.description || "",
      displayOrder: data.displayOrder ?? mainCategory.subcategories.length + 1,
      isActive: data.isActive !== false,
      productTypes: data.productTypes || [],
    };
    mainCategory.subcategories.push(result);
  }

  writeJsonFile(CATEGORIES_FILE, categories);
  return { success: true, subcategory: result };
}

// ========================================================
// 6. DELETE SUBCATEGORY (WITH SAFETY VALIDATION)
// ========================================================
export function deleteSubcategory(
  mainCategoryIdOrSlug: string,
  subcategoryIdOrSlug: string
): { success: boolean; error?: string } {
  const categories = getHierarchicalCategories();
  const catIdx = categories.findIndex((c) => c.id === mainCategoryIdOrSlug || c.slug === mainCategoryIdOrSlug);

  if (catIdx === -1) {
    return { success: false, error: "Main category not found." };
  }

  const mainCategory = categories[catIdx];
  const sub = mainCategory.subcategories?.find((s) => s.id === subcategoryIdOrSlug || s.slug === subcategoryIdOrSlug);

  if (!sub) {
    return { success: false, error: "Subcategory not found." };
  }

  // Safety Check: Are any products assigned to this subcategory?
  const products = getStoredProducts();
  const attachedProducts = products.filter(
    (p) =>
      p.subcategory === sub.name ||
      p.subcategorySlug === sub.slug ||
      (p.categorySlug === sub.slug)
  );

  if (attachedProducts.length > 0) {
    return {
      success: false,
      error: `Cannot delete subcategory '${sub.name}' because ${attachedProducts.length} product(s) are currently assigned to it.`,
    };
  }

  mainCategory.subcategories = mainCategory.subcategories.filter((s) => s.id !== sub.id);
  writeJsonFile(CATEGORIES_FILE, categories);
  return { success: true };
}

// ========================================================
// 7. SAVE / UPDATE PRODUCT TYPE (OPTIONAL 3RD LEVEL)
// ========================================================
export function saveProductType(
  mainCategoryIdOrSlug: string,
  subcategoryIdOrSlug: string,
  data: Partial<ProductTypeConfig>
): { success: boolean; productType?: ProductTypeConfig; error?: string } {
  const categories = getHierarchicalCategories();
  const catIdx = categories.findIndex((c) => c.id === mainCategoryIdOrSlug || c.slug === mainCategoryIdOrSlug);
  if (catIdx === -1) return { success: false, error: "Main category not found." };

  const sub = categories[catIdx].subcategories?.find((s) => s.id === subcategoryIdOrSlug || s.slug === subcategoryIdOrSlug);
  if (!sub) return { success: false, error: "Subcategory not found." };

  if (!sub.productTypes) sub.productTypes = [];

  const slug = data.slug || data.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `pt-${Date.now()}`;
  const ptIdx = sub.productTypes.findIndex((pt) => pt.id === data.id || pt.slug === slug);

  let result: ProductTypeConfig;
  if (ptIdx !== -1) {
    sub.productTypes[ptIdx] = {
      ...sub.productTypes[ptIdx],
      ...data,
      name: data.name || sub.productTypes[ptIdx].name,
      slug,
      subcategoryId: sub.id,
    };
    result = sub.productTypes[ptIdx];
  } else {
    result = {
      id: data.id || `pt-${slug}`,
      name: data.name || "New Product Type",
      slug,
      subcategoryId: sub.id,
      displayOrder: data.displayOrder ?? sub.productTypes.length + 1,
      isActive: data.isActive !== false,
    };
    sub.productTypes.push(result);
  }

  writeJsonFile(CATEGORIES_FILE, categories);
  return { success: true, productType: result };
}

// ========================================================
// 8. DELETE PRODUCT TYPE (OPTIONAL 3RD LEVEL)
// ========================================================
export function deleteProductType(
  mainCategoryIdOrSlug: string,
  subcategoryIdOrSlug: string,
  productTypeIdOrSlug: string
): { success: boolean; error?: string } {
  const categories = getHierarchicalCategories();
  const catIdx = categories.findIndex((c) => c.id === mainCategoryIdOrSlug || c.slug === mainCategoryIdOrSlug);
  if (catIdx === -1) return { success: false, error: "Main category not found." };

  const sub = categories[catIdx].subcategories?.find((s) => s.id === subcategoryIdOrSlug || s.slug === subcategoryIdOrSlug);
  if (!sub || !sub.productTypes) return { success: false, error: "Subcategory not found." };

  const pt = sub.productTypes.find((p) => p.id === productTypeIdOrSlug || p.slug === productTypeIdOrSlug);
  if (!pt) return { success: false, error: "Product type not found." };

  // Safety Check
  const products = getStoredProducts();
  const attached = products.filter((p) => p.productType === pt.name || p.productTypeSlug === pt.slug);
  if (attached.length > 0) {
    return {
      success: false,
      error: `Cannot delete product type '${pt.name}' because ${attached.length} product(s) are assigned to it.`,
    };
  }

  sub.productTypes = sub.productTypes.filter((p) => p.id !== pt.id);
  writeJsonFile(CATEGORIES_FILE, categories);
  return { success: true };
}
