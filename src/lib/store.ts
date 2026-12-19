import { INITIAL_PRODUCTS } from "./data/products";
import { CATEGORIES } from "./data/categories";
import { INITIAL_BANNERS } from "./data/banners";
import { Product, Category, Order, OrderStatus, StoreSettings, CustomPerfumeConfig, Review, ProductRatingSummary, PromotionalBanner } from "@/types";

const PRODUCTS_STORAGE_KEY = "sh_fragrance_products_v1";
const ORDERS_STORAGE_KEY = "sh_fragrance_orders_v1";
const SETTINGS_STORAGE_KEY = "sh_fragrance_settings_v1";
const SEED_FLAG_KEY = "sh_fragrance_seeded_v3";
const REVIEWS_STORAGE_KEY = "sh_fragrance_reviews_v1";
const BANNERS_STORAGE_KEY = "sh_fragrance_banners_v2";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: "SAJID HASSAN – FRAGRANCE & SKIN CARE",
  tagline: "LUXURY IN EVERY DROP",
  whatsapp: "923212378401",
  phoneDisplay: "0321-2378401",
  address: "Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan",
  city: "Karachi",
  currency: "PKR",
  shippingFeeKarachi: 200,
  shippingFeeNationwide: 250,
  freeShippingThreshold: 5000,
  businessHours: "Mon - Sun: 11:30 AM - 11:00 PM",
  socialLinks: {
    instagram: "https://instagram.com",
    facebook: "https://facebook.com",
    tiktok: "https://tiktok.com",
    youtube: "https://youtube.com",
  },
};

// INITIAL SAMPLE REALISTIC ORDERS FOR ADMIN PREVIEW
export const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-1001",
    orderNumber: "SH-2026-1001",
    customerName: "Kamran Siddiqui",
    customerEmail: "kamran.s@example.com",
    customerPhone: "0300-8241920",
    customerWhatsapp: "03008241920",
    deliveryAddress: "House 45-B, Khayaban-e-Mujahid, Phase 5, DHA",
    city: "Karachi",
    orderNotes: "Please deliver before 6 PM.",
    paymentMethod: "Cash on Delivery",
    orderStatus: "Processing",
    items: [
      {
        productId: "prod-perf-01",
        productName: "Noir Éclat Paris Eau De Parfum (100 ML)",
        variantDetails: "100 ML Bottle",
        quantity: 1,
        unitPrice: 7800,
        totalPrice: 7800,
        imageUrl: "/images/products/imported-perfume.jpg",
      },
      {
        productId: "prod-bak-01",
        productName: "Luxury Gold Filigree Electric Bakhoor Burner",
        quantity: 1,
        unitPrice: 4850,
        totalPrice: 4850,
        imageUrl: "/images/products/bakhoor-burner.jpg",
      },
    ],
    subtotal: 12650,
    shippingFee: 0,
    totalAmount: 12650,
    createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
  },
  {
    id: "ord-1002",
    orderNumber: "SH-2026-1002",
    customerName: "Ayesha Bilgrami",
    customerEmail: "ayesha.b@example.com",
    customerPhone: "0333-2194851",
    customerWhatsapp: "03332194851",
    deliveryAddress: "Apartment 402, Creek Vistas, DHA Phase 8",
    city: "Karachi",
    paymentMethod: "Cash on Delivery",
    orderStatus: "Confirmed",
    items: [
      {
        productName: "Custom Signature Perfume Blend",
        customPerfumeDetails: {
          fragranceType: "French Perfume",
          bottleSize: "50 ML",
          oilConcentration: "24 ML Oil Concentration",
          quantity: 1,
          pricePerUnit: 4500,
          totalPrice: 4500,
        },
        quantity: 1,
        unitPrice: 4500,
        totalPrice: 4500,
        imageUrl: "/images/products/custom-perfume.jpg",
      },
      {
        productId: "prod-skn-01",
        productName: "Japanese Rice & Kojic Acid Skin Brightening Soap (100g)",
        quantity: 2,
        unitPrice: 650,
        totalPrice: 1300,
        imageUrl: "/images/products/skincare-set.jpg",
      },
    ],
    subtotal: 5800,
    shippingFee: 0,
    totalAmount: 5800,
    createdAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
  },
  {
    id: "ord-1003",
    orderNumber: "SH-2026-1003",
    customerName: "Mohammad Usman",
    customerPhone: "0321-9874561",
    deliveryAddress: "Street 12, F-7/2",
    city: "Islamabad",
    paymentMethod: "Cash on Delivery",
    orderStatus: "Shipped",
    items: [
      {
        productId: "prod-att-01",
        productName: "Miskeen Pure White Musk Concentrated Oil (Attar)",
        variantDetails: "12 ML Crystal Bottle",
        quantity: 1,
        unitPrice: 3200,
        totalPrice: 3200,
        imageUrl: "/images/products/attar-oil.jpg",
      },
    ],
    subtotal: 3200,
    shippingFee: 250,
    totalAmount: 3450,
    createdAt: new Date(Date.now() - 3600 * 1000 * 42).toISOString(),
  },
];

// Helper to access LocalStorage safely
function getStorageItem<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error("Storage read error:", e);
    return defaultValue;
  }
}

function setStorageItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Storage write error:", e);
  }
}

// PRODUCT REPOSITORY
export function getAllProducts(): Product[] {
  const stored = getStorageItem<Product[]>(PRODUCTS_STORAGE_KEY, []);
  const isSeeded = typeof window !== "undefined" ? window.localStorage.getItem(SEED_FLAG_KEY) : null;

  if (!stored || stored.length === 0) {
    setStorageItem(PRODUCTS_STORAGE_KEY, INITIAL_PRODUCTS);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SEED_FLAG_KEY, "true");
    }
    return INITIAL_PRODUCTS;
  }

  // One-time initial migration: Ensure sample customized perfumes are merged if first time migrating
  if (!isSeeded) {
    const sampleIds = [
      "prod-sample-fr-01",
      "prod-sample-fr-02",
      "prod-sample-fr-03",
      "prod-sample-ar-01",
      "prod-sample-ar-02",
      "prod-sample-ar-03",
    ];
    const missingSamples = INITIAL_PRODUCTS.filter(
      (p) => sampleIds.includes(p.id) && !stored.some((s) => s.id === p.id)
    );
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SEED_FLAG_KEY, "true");
    }
    if (missingSamples.length > 0) {
      const updated = [...missingSamples, ...stored];
      setStorageItem(PRODUCTS_STORAGE_KEY, updated);
      return updated;
    }
  }

  // Ensure prod-oudh-01 is synchronized with all 3 verified images
  const oudhInStored = stored.find((p) => p.slug === "oudh" || p.id === "prod-oudh-01");
  const defaultOudh = INITIAL_PRODUCTS.find((p) => p.slug === "oudh");
  if (!oudhInStored && defaultOudh) {
    const updated = [defaultOudh, ...stored];
    setStorageItem(PRODUCTS_STORAGE_KEY, updated);
    return updated;
  } else if (oudhInStored && defaultOudh) {
    if (!oudhInStored.images || oudhInStored.images.length < 3) {
      oudhInStored.images = defaultOudh.images;
      setStorageItem(PRODUCTS_STORAGE_KEY, stored);
    }
  }

  return stored;
}

export function getProductBySlug(slug: string): Product | undefined {
  const products = getAllProducts();
  return products.find((p) => p.slug === slug || p.id === slug);
}

export function getProductsByCategory(categorySlugOrName: string): Product[] {
  const products = getAllProducts();
  const lower = categorySlugOrName.toLowerCase();
  return products.filter(
    (p) =>
      p.categorySlug === lower ||
      p.category.toLowerCase() === lower ||
      p.subcategorySlug === lower ||
      p.subcategory?.toLowerCase() === lower ||
      p.productTypeSlug === lower ||
      p.productType?.toLowerCase() === lower
  );
}

export function getFrenchPerfumes(): Product[] {
  const products = getAllProducts();
  return products.filter(
    (p) =>
      p.category === "French Perfumes" ||
      p.categorySlug === "french-perfumes" ||
      p.subcategory === "French Perfumes" ||
      p.subcategorySlug === "french-perfumes" ||
      p.customPerfumeType === "French Perfume"
  );
}

export function getArabicPerfumes(): Product[] {
  const products = getAllProducts();
  return products.filter(
    (p) =>
      p.category === "Arabic Perfumes" ||
      p.categorySlug === "arabic-perfumes" ||
      p.subcategory === "Arabic Perfumes" ||
      p.subcategorySlug === "arabic-perfumes" ||
      p.customPerfumeType === "Arabic Perfume"
  );
}

export function getCustomizedPerfumeSamples(): Product[] {
  const products = getAllProducts();
  return products.filter(
    (p) =>
      p.isCustomizable ||
      p.customPerfumeType ||
      p.category === "French Perfumes" ||
      p.category === "Arabic Perfumes" ||
      p.categorySlug === "customized-perfumes"
  );
}

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return { "Content-Type": "application/json" };
  const token = window.localStorage.getItem("sh_fragrance_auth_token_v1");
  return token
    ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
    : { "Content-Type": "application/json" };
}

let hasSyncedProducts = false;

export async function syncProductsFromServer(force = false): Promise<Product[]> {
  if (typeof window === "undefined") return INITIAL_PRODUCTS;
  if (hasSyncedProducts && !force) {
    return getAllProducts();
  }
  try {
    const res = await fetch("/api/products", { cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.success && Array.isArray(data.products) && data.products.length > 0) {
      hasSyncedProducts = true;
      setStorageItem(PRODUCTS_STORAGE_KEY, data.products);
      window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: data.products }));
      return data.products;
    }
  } catch (e) {
    console.warn("Product server sync note:", e);
  }
  return getAllProducts();
}

export async function saveProductToServer(product: Product): Promise<Product> {
  const res = await fetch("/api/products", {
    method: "POST",
    credentials: "same-origin",
    headers: getAuthHeaders(),
    body: JSON.stringify(product),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.product) {
    throw new Error(data?.error || `Failed to save product (HTTP ${res.status}).`);
  }
  const saved: Product = data.product;
  if (typeof window !== "undefined") {
    const products = getAllProducts();
    const idx = products.findIndex((p) => p.id === product.id || p.id === saved.id || p.slug === saved.slug);
    const updated =
      idx >= 0 ? products.map((p, i) => (i === idx ? saved : p)) : [saved, ...products];
    setStorageItem(PRODUCTS_STORAGE_KEY, updated);
    window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: updated }));
  }
  return saved;
}

export async function deleteProductFromServer(productId: string, slug?: string): Promise<void> {
  const params = new URLSearchParams({ id: productId });
  if (slug) params.set("slug", slug);
  const res = await fetch(`/api/products?${params.toString()}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to delete product (HTTP ${res.status}).`);
  }
  if (typeof window !== "undefined") {
    const filtered = getAllProducts().filter((p) => p.id !== productId && (!slug || p.slug !== slug));
    setStorageItem(PRODUCTS_STORAGE_KEY, filtered);
    window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: filtered }));
  }
}

export function saveProduct(product: Product): Product {
  const products = getAllProducts();
  const existingIndex = products.findIndex((p) => p.id === product.id);

  let updatedList: Product[];
  if (existingIndex >= 0) {
    updatedList = [...products];
    updatedList[existingIndex] = { ...product };
  } else {
    updatedList = [product, ...products];
  }

  setStorageItem(PRODUCTS_STORAGE_KEY, updatedList);

  // Notify active components immediately
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: updatedList }));

    // Sync to Backend & Supabase Database
    fetch("/api/products", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(product),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.product) {
          const synced = getAllProducts().map((p) =>
            p.id === product.id || p.slug === data.product.slug ? data.product : p
          );
          setStorageItem(PRODUCTS_STORAGE_KEY, synced);
          window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: synced }));
        }
      })
      .catch((e) => console.warn("Backend product sync note:", e));
  }

  return product;
}

export function deleteProduct(productId: string): boolean {
  const products = getAllProducts();
  const targetProduct = products.find((p) => p.id === productId);
  const filtered = products.filter((p) => p.id !== productId);
  setStorageItem(PRODUCTS_STORAGE_KEY, filtered);

  // Notify active components immediately
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: filtered }));

    // Sync delete to Backend & Supabase Database
    if (targetProduct) {
      fetch(`/api/products?id=${encodeURIComponent(productId)}&slug=${encodeURIComponent(targetProduct.slug)}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      }).catch((e) => console.warn("Backend product delete sync note:", e));
    }
  }

  return true;
}

export function resetProductsToDefault(): void {
  setStorageItem(PRODUCTS_STORAGE_KEY, INITIAL_PRODUCTS);
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SEED_FLAG_KEY);
    window.dispatchEvent(new CustomEvent("sh_products_updated", { detail: INITIAL_PRODUCTS }));
  }
}

// CATEGORIES REPOSITORY
export function getAllCategories(): Category[] {
  return CATEGORIES;
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug || c.id === slug);
}

// ORDER REPOSITORY
export function getAllOrders(): Order[] {
  return getStorageItem<Order[]>(ORDERS_STORAGE_KEY, INITIAL_ORDERS);
}

export function getOrderById(orderId: string): Order | undefined {
  const orders = getAllOrders();
  return orders.find((o) => o.id === orderId || o.orderNumber === orderId);
}

export async function saveOrderToServer(orderData: Omit<Order, "id" | "orderNumber" | "createdAt">): Promise<Order> {
  const orders = getAllOrders();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `SH-${new Date().getFullYear()}-${randomNum}`;

  const draftOrder: Order = {
    ...orderData,
    id: `ord-${Date.now()}`,
    orderNumber,
    createdAt: new Date().toISOString(),
  };

  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(draftOrder),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Order validation failed on server.");
  }

  const savedOrder: Order = data.order || draftOrder;
  const updatedOrders = [savedOrder, ...orders];
  setStorageItem(ORDERS_STORAGE_KEY, updatedOrders);
  // Refresh products cache after stock deduction
  syncProductsFromServer(true);
  return savedOrder;
}

export function saveOrder(orderData: Omit<Order, "id" | "orderNumber" | "createdAt">): Order {
  const orders = getAllOrders();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `SH-${new Date().getFullYear()}-${randomNum}`;

  const newOrder: Order = {
    ...orderData,
    id: `ord-${Date.now()}`,
    orderNumber,
    createdAt: new Date().toISOString(),
  };

  const updatedOrders = [newOrder, ...orders];
  setStorageItem(ORDERS_STORAGE_KEY, updatedOrders);

  // Sync order to Backend & Supabase Database
  if (typeof window !== "undefined") {
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newOrder),
    }).catch((e) => console.warn("Backend order sync note:", e));
  }

  return newOrder;
}

export function updateOrderStatus(orderId: string, status: OrderStatus): boolean {
  const orders = getAllOrders();
  const index = orders.findIndex((o) => o.id === orderId || o.orderNumber === orderId);
  if (index === -1) return false;

  orders[index].orderStatus = status;
  orders[index].updatedAt = new Date().toISOString();
  setStorageItem(ORDERS_STORAGE_KEY, [...orders]);
  return true;
}

// STORE SETTINGS REPOSITORY
export function getStoreSettings(): StoreSettings {
  return getStorageItem<StoreSettings>(SETTINGS_STORAGE_KEY, DEFAULT_STORE_SETTINGS);
}

export function saveStoreSettings(settings: StoreSettings): void {
  setStorageItem(SETTINGS_STORAGE_KEY, settings);
}

// CUSTOM PERFUME PRICING ENGINE (Strict business rules per Section 9)
export function calculateCustomPerfumePrice(
  fragranceType: "French Perfume" | "Arabic Perfume",
  bottleSize: "50 ML" | "100 ML",
  concentration: string
): number {
  const isArabic = fragranceType === "Arabic Perfume";

  if (bottleSize === "50 ML") {
    if (concentration === "12 ML Oil Concentration") {
      return isArabic ? 3600 : 3200;
    }
    // 24 ML Oil Concentration
    return isArabic ? 5200 : 4500;
  } else {
    // 100 ML Bottle
    if (concentration === "24 ML Oil Concentration") {
      return isArabic ? 6500 : 5800;
    }
    // 48 ML Oil Concentration
    return isArabic ? 9400 : 8200;
  }
}

// ========================================================
// CUSTOMER REVIEWS & RATINGS REPOSITORY
// ========================================================
export const INITIAL_REVIEWS: Review[] = [
  {
    id: "rev-01",
    productId: "prod-sample-fr-01",
    authorName: "Daniyal Qureshi",
    authorCity: "Karachi (Clifton)",
    rating: 5,
    title: "World-Class Parisian Quality",
    comment: "I visited their boutique in Ocean Mall and bought Élixir De Grasse. The projection and sillage are outstanding. Lasts easily 14+ hours on clothes. Worth every rupee!",
    createdAt: "2026-11-05T14:20:00.000Z",
    isVerifiedPurchase: true,
  },
  {
    id: "rev-02",
    productId: "prod-sample-fr-01",
    authorName: "Mahnoor Tariq",
    authorCity: "Lahore",
    rating: 5,
    title: "Elegant & Long-Lasting",
    comment: "The French rose and Grasse bergamot blend is intoxicating. Got so many compliments at a wedding dinner.",
    createdAt: "2026-11-08T09:15:00.000Z",
    isVerifiedPurchase: true,
  },
  {
    id: "rev-03",
    productId: "prod-sample-ar-01",
    authorName: "Sheikh Farooq",
    authorCity: "Karachi (DHA)",
    rating: 5,
    title: "Pure Royal Cambodi Oud",
    comment: "Very authentic agarwood depth without synthetic sharpness. Warm, rich ambergris drydown. Exactly what you expect from luxury Gulf perfumery.",
    createdAt: "2026-11-02T18:45:00.000Z",
    isVerifiedPurchase: true,
  },
  {
    id: "rev-04",
    productId: "prod-sample-ar-01",
    authorName: "Zeeshan Abbasi",
    authorCity: "Islamabad",
    rating: 5,
    title: "24+ Hour Longevity",
    comment: "Shipped in pristine packaging to Islamabad. The Cambodi oud oil concentration is very heavy and regal. 10/10.",
    createdAt: "2026-11-10T12:00:00.000Z",
    isVerifiedPurchase: true,
  },
  {
    id: "rev-05",
    productId: "prod-sample-ar-02",
    authorName: "Hira Salman",
    authorCity: "Karachi",
    rating: 5,
    title: "The Cleanest Musk Ever",
    comment: "Miskeen White Musk is celestial! Soft powdery, creamy, and soothing. Perfect daily signature scent.",
    createdAt: "2026-11-07T16:30:00.000Z",
    isVerifiedPurchase: true,
  },
  {
    id: "rev-06",
    productId: "prod-bak-01",
    authorName: "Babar Mehmood",
    authorCity: "Karachi",
    rating: 5,
    title: "Gorgeous Golden Burner",
    comment: "The gold filigree burner looks breathtaking in my living room. Heats up evenly and releases the bakhoor aroma smoothly without burning.",
    createdAt: "2026-11-04T20:10:00.000Z",
    isVerifiedPurchase: true,
  },
];

export function getAllReviews(): Review[] {
  return getStorageItem<Review[]>(REVIEWS_STORAGE_KEY, INITIAL_REVIEWS);
}

export function getReviewsByProductId(productId: string): Review[] {
  const all = getAllReviews();
  return all.filter((r) => r.productId === productId);
}

export function getProductRatingSummary(productId: string): ProductRatingSummary | null {
  const reviews = getReviewsByProductId(productId);
  if (reviews.length === 0) return null;

  const count = reviews.length;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const average = Number((sum / count).toFixed(1));

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    breakdown[star] = (breakdown[star] || 0) + 1;
  });

  return { average, count, breakdown };
}

export function saveProductReview(reviewData: Omit<Review, "id" | "createdAt">): Review {
  const reviews = getAllReviews();
  const newReview: Review = {
    ...reviewData,
    id: `rev-${Date.now()}`,
    createdAt: new Date().toISOString(),
    isVerifiedPurchase: reviewData.isVerifiedPurchase ?? true,
  };

  const updated = [newReview, ...reviews];
  setStorageItem(REVIEWS_STORAGE_KEY, updated);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sh_reviews_updated", { detail: newReview }));

    // Sync to backend Route Handler
    fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newReview),
    }).catch((e) => console.warn("Review sync note:", e));
  }

  return newReview;
}

// ========================================================
// PROMOTIONAL BANNERS REPOSITORY
// ========================================================
export function getAllBanners(): PromotionalBanner[] {
  const stored = getStorageItem<PromotionalBanner[]>(BANNERS_STORAGE_KEY, []);
  if (!stored || stored.length === 0) {
    setStorageItem(BANNERS_STORAGE_KEY, INITIAL_BANNERS);
    return INITIAL_BANNERS;
  }
  return [...stored].sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getActiveBanners(): PromotionalBanner[] {
  const banners = getAllBanners();
  const now = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  return banners.filter((b) => {
    if (!b.isActive) return false;
    if (b.startDate && b.startDate > now) return false;
    if (b.endDate && b.endDate < now) return false;
    return true;
  });
}

export async function saveBannerToServer(banner: PromotionalBanner): Promise<PromotionalBanner> {
  const res = await fetch("/api/banners", {
    method: "POST",
    credentials: "same-origin",
    headers: getAuthHeaders(),
    body: JSON.stringify(banner),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to save banner (HTTP ${res.status}).`);
  }
  const saved: PromotionalBanner = data.banner || banner;
  if (typeof window !== "undefined") {
    const banners = getAllBanners();
    const idx = banners.findIndex((b) => b.id === saved.id);
    const updated =
      idx >= 0 ? banners.map((b, i) => (i === idx ? saved : b)) : [...banners, saved];
    updated.sort((a, b) => a.displayOrder - b.displayOrder);
    setStorageItem(BANNERS_STORAGE_KEY, updated);
    window.dispatchEvent(new CustomEvent("sh_banners_updated", { detail: updated }));
  }
  return saved;
}

export async function deleteBannerFromServer(bannerId: string): Promise<void> {
  const res = await fetch(`/api/banners?id=${encodeURIComponent(bannerId)}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: getAuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `Failed to delete banner (HTTP ${res.status}).`);
  }
  if (typeof window !== "undefined") {
    const filtered = getAllBanners().filter((b) => b.id !== bannerId);
    setStorageItem(BANNERS_STORAGE_KEY, filtered);
    window.dispatchEvent(new CustomEvent("sh_banners_updated", { detail: filtered }));
  }
}

export function saveBanner(banner: PromotionalBanner): PromotionalBanner {
  const banners = getAllBanners();
  const existingIdx = banners.findIndex((b) => b.id === banner.id);
  let updated: PromotionalBanner[];
  if (existingIdx >= 0) {
    updated = [...banners];
    updated[existingIdx] = { ...banner };
  } else {
    updated = [...banners, banner];
  }
  // Re-sort by displayOrder
  updated.sort((a, b) => a.displayOrder - b.displayOrder);
  setStorageItem(BANNERS_STORAGE_KEY, updated);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sh_banners_updated", { detail: updated }));
    fetch("/api/banners", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(banner),
    }).catch((e) => console.warn("Banner sync note:", e));
  }
  return banner;
}

export function deleteBanner(bannerId: string): boolean {
  const banners = getAllBanners();
  const filtered = banners.filter((b) => b.id !== bannerId);
  setStorageItem(BANNERS_STORAGE_KEY, filtered);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sh_banners_updated", { detail: filtered }));
    fetch(`/api/banners?id=${bannerId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    }).catch((e) => console.warn("Banner delete note:", e));
  }
  return true;
}

export function reorderBanners(bannerId: string, direction: "up" | "down"): PromotionalBanner[] {
  const banners = getAllBanners();
  const idx = banners.findIndex((b) => b.id === bannerId);
  if (idx === -1) return banners;
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= banners.length) return banners;

  const temp = banners[idx];
  banners[idx] = banners[targetIdx];
  banners[targetIdx] = temp;

  banners.forEach((b, i) => {
    b.displayOrder = i + 1;
  });

  setStorageItem(BANNERS_STORAGE_KEY, banners);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sh_banners_updated", { detail: banners }));
    Promise.all(
      banners.map((b) =>
        fetch("/api/banners", {
          method: "POST",
          credentials: "same-origin",
          headers: getAuthHeaders(),
          body: JSON.stringify(b),
        })
      )
    ).catch((e) => console.warn("Banner reorder sync note:", e));
  }
  return banners;
}

