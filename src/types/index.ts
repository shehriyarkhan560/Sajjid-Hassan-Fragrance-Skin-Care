export type FragranceType = "French Perfume" | "Arabic Perfume";
export type BottleSize = string; // Dynamic e.g. "30 ML", "50 ML", "100 ML", "150 ML"
export type OilConcentration50 = "12 ML Oil Concentration" | "24 ML Oil Concentration";
export type OilConcentration100 = "24 ML Oil Concentration" | "48 ML Oil Concentration";
export type OilConcentration = string;

export interface OilConcentrationOption {
  id: string;
  sizeId: string;              // FK to PerfumeSizeOption.id
  sizeMl: number;              // e.g. 30, 50, 100
  name?: string;
  quantityMl: number;          // Exact ML: e.g. 6, 12, 18, 24, 38, 48, 72
  quantityLabel: string;       // e.g. "6 ML Concentrate", "12 ML Concentrate"
  concentrationLabel?: string; // Optional descriptor (not forced percentages)
  price: number;
  isAvailable: boolean;
  description?: string;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomPerfumeProduct {
  id: string;
  name: string;
  slug: string;
  mainImage: string;
  additionalImages: string[];
  description: string;
  brandName: string;
  originalPerfumeReference?: string;
  perfumeType: string; // "Arabic Perfume" | "French Perfume" | other
  fragranceFamily?: string;
  gender?: "Men" | "Women" | "Unisex" | string;
  price: number; // Product Price / Starting Price
  isAvailable: boolean;
  stockQuantity?: number;
  isFeatured: boolean;
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  fragranceCharacter?: string;
  scentDescription?: string;
  longevity?: string;
  sillage?: string;
  additionalInfo?: string;
  bottleSuggestions?: string[];
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PerfumeBottle {
  id: string;
  name: string;
  imageUrl: string;
  images?: string[];
  capacityMl: number;          // e.g. 50, 100, 150, 200
  capacityLabel: string;       // e.g. "100 ML"
  description?: string;
  additionalPrice: number;     // Extra bottle charge (0 if included)
  isAvailable: boolean;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PerfumeSizeOption {
  id: string;
  sizeMl: number;              // e.g. 30, 50, 100, 150, 200
  label: string;               // e.g. "50 ML"
  price: number;
  isAvailable: boolean;
  description?: string;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomPerfumePriceBreakdown {
  basePerfumePrice: number;
  sizeBasePrice?: number;
  oilPrice: number;
  bottlePrice: number;
  sizePrice: number;
  additionalCharges?: number;
}

export interface CustomPerfumeConfig {
  fragranceType: string;
  bottleSize: BottleSize;
  oilConcentration: OilConcentration;
  quantity: number;
  pricePerUnit: number;
  totalPrice: number;
  scentNotes?: string;
  bottleColor?: string;
  basePerfumeId?: string;
  basePerfumeName?: string;
  basePerfumeBrand?: string;
  basePerfumeImage?: string;
  basePerfumeFragranceFamily?: string;
  topNotes?: string[];
  middleNotes?: string[];
  baseNotes?: string[];
  perfumeReferenceNumber?: string;
  productType?: string;
  oilOptionId?: string;
  oilQuantityLabel?: string;
  oilConcentrationLabel?: string;
  oilPrice?: number;
  bottleId?: string;
  bottleName?: string;
  bottleCapacityMl?: number;
  bottleImage?: string;
  bottlePrice?: number;
  sizeOptionId?: string;
  sizeMl?: number;
  sizePrice?: number;
  basePerfumePrice?: number;
  priceBreakdown?: CustomPerfumePriceBreakdown;
  originalPrice?: number;
  discountPercentage?: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  size?: string;
  concentration?: string;
  shade?: string;
  price: number;
  compareAtPrice?: number;
  stockQuantity: number;
  sku?: string;
}

export interface FragranceNotes {
  topNotes?: string[];     // e.g. ["Bergamot", "Saffron"]
  heartNotes?: string[];   // e.g. ["Jasmine", "Rose"]
  baseNotes?: string[];    // e.g. ["Musk", "Cedarwood"]
  mainAccords?: string[];  // e.g. ["Floral", "Woody", "Fresh"]
  fragranceCharacter?: string; // e.g. "Fresh & Floral"
  season?: string;         // e.g. "Spring/Summer"
  occasion?: string;       // e.g. "Evening / Formal"
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  categorySlug: string;
  subcategory?: string;
  subcategorySlug?: string;
  productType?: string;
  productTypeSlug?: string;
  referenceNumber?: string;
  perfumeCollection?: string;
  originalBrandReference?: string;
  fragranceInspiration?: string;
  oilName?: string;
  oilConcentration?: string;
  oilStrength?: string;
  longevity?: string;
  sillage?: string;
  gender?: "Men" | "Women" | "Unisex" | string;
  additionalDetails?: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  discountPercentage?: number;
  customPerfumeType?: FragranceType;
  perfumeClassification?: "Arabic Perfume" | "French Perfume" | "Other";
  noteIds?: string[];              // Relational links to Admin-managed Fragrance Notes
  seasonIds?: string[];            // Relational links to Admin-managed Seasons
  isCustomizable?: boolean;
  isSignaturePerfume?: boolean;    // For Sajid Hassan Signature Collection
  signatureLaunchDate?: string;    // e.g. "2026-12-01"
  images: string[];
  stockQuantity: number;
  sku?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  isActive: boolean;
  displayOrder?: number;
  rating?: {
    average: number;
    count: number;
  };
  variants?: ProductVariant[];
  fragranceNotes?: FragranceNotes;  // Top/Heart/Base notes for fragrance products
  details?: {
    volume?: string;
    origin?: string;
    fragranceFamily?: string;
    concentration?: string;
    keyIngredients?: string[];
    usageInstructions?: string;
  };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  featured?: boolean;
  itemCount?: number;
  isActive?: boolean;
  displayOrder?: number;
  customLink?: string;
  badge?: string;
  badgeColor?: string;
}

export interface ProductTypeConfig {
  id: string;
  name: string;
  slug: string;
  subcategoryId?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface SubcategoryConfig {
  id: string;
  name: string;
  slug: string;
  parentId: string; // main category id or slug
  parentName?: string;
  description?: string;
  image?: string;
  displayOrder?: number;
  isActive?: boolean;
  itemCount?: number;
  productTypes?: ProductTypeConfig[];
}

export interface HierarchicalCategory extends Category {
  subcategories: SubcategoryConfig[];
}

export interface GiftBundleItem {
  productId: string;
  productName: string;
  productSlug?: string;
  productImage?: string;
  category?: string;
  unitPrice: number;
  quantity: number;
}

export interface GiftBundle {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  categorySlug: string;
  subcategory?: string;
  subcategorySlug?: string;
  coverImage: string;
  images: string[];
  items: GiftBundleItem[];
  originalCombinedPrice: number;
  bundlePrice: number;
  discountPercentage: number;
  stockQuantity: number;
  isAvailable: boolean;
  displayOrder?: number;
  giftPackagingInfo?: string;
  giftMessage?: string;
  packagingCharge?: number;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TesterSetItem {
  productId: string;
  productName: string;
  productSlug?: string;
  imageUrl?: string;
  sizeMl: number;
  sizeLabel: string; // e.g. "5 ML"
  quantity: number;
  unitPrice?: number;
}

export interface TesterSet {
  id: string;
  name: string;
  slug: string;
  description: string;
  collection: "Arabic Perfume" | "French Perfume" | "Mixed";
  coverImage: string;
  images: string[];
  items: TesterSetItem[];
  testerCount: number;
  bundlePrice: number;
  originalPrice?: number;
  stockQuantity: number;
  isAvailable: boolean;
  packagingDetails?: string;
  displayOrder?: number;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderBundleDetails {
  bundleId: string;
  bundleName: string;
  category: string;
  subcategory?: string;
  giftPackagingInfo?: string;
  giftMessage?: string;
  packagingCharge?: number;
  originalCombinedPrice: number;
  bundlePrice: number;
  items: GiftBundleItem[];
}

export interface OrderTesterSetDetails {
  testerSetId: string;
  testerSetName: string;
  collection: string;
  packagingDetails?: string;
  totalTesters: number;
  items: TesterSetItem[];
}

export interface CartItem {
  id: string; // unique item id (composite or uuid)
  itemType?: "product" | "custom_perfume" | "gift_bundle" | "tester_set";
  productId?: string;
  product?: Product;
  variantId?: string;
  variant?: ProductVariant;
  customPerfume?: CustomPerfumeConfig;
  isCustomPerfume?: boolean;
  giftBundle?: GiftBundle;
  testerSet?: TesterSet;
  giftMessage?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderItem {
  itemType?: "product" | "custom_perfume" | "gift_bundle" | "tester_set";
  productId?: string;
  productName: string;
  variantDetails?: string;
  customPerfumeDetails?: CustomPerfumeConfig;
  bundleDetails?: OrderBundleDetails;
  testerSetDetails?: OrderTesterSetDetails;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  imageUrl?: string;
}

export type OrderStatus =
  | "Pending"
  | "Payment Verification Pending"
  | "Confirmed"
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export type PaymentMethod = string;

export type PaymentVerificationStatus = "Unverified" | "Verified" | "Rejected" | "Receipt Requested";

export type CourierCompany = "TCS" | "Leopards" | "Trax" | "PostEx" | "Self-Delivery" | "Other";

export interface CourierInfo {
  company: CourierCompany;
  trackingNumber: string;
  trackingUrl: string;
  dispatchDate?: string;
  estimatedDelivery?: string;
  statusNotes?: string;
}

export interface PaymentDetails {
  methodId?: string;
  methodName?: string;
  transactionId?: string;
  receiptUrl?: string;
  paymentDate?: string;
  verificationStatus?: PaymentVerificationStatus;
  verifiedAt?: string;
  verifiedBy?: string;
  adminNotes?: string;
}

export interface OrderStatusHistoryItem {
  status: OrderStatus;
  timestamp: string;
  note?: string;
  updatedBy?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  customerWhatsapp?: string;
  deliveryAddress: string;
  city: string;
  orderNotes?: string;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus?: "Pending" | "Paid" | "Failed" | "Verification Pending";
  paymentDetails?: PaymentDetails;
  courierInfo?: CourierInfo;
  couponCode?: string;
  discountAmount?: number;
  internalNotes?: string;
  statusHistory?: OrderStatusHistoryItem[];
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PaymentMethodConfig {
  id: string;
  type: "cod" | "easypaisa" | "jazzcash" | "bank" | "gateway" | "custom";
  name: string;
  accountTitle?: string;
  accountNumber?: string;
  bankName?: string;
  iban?: string;
  branchName?: string;
  instructions?: string;
  isActive: boolean;
  displayOrder: number;
  gatewayConfig?: {
    provider?: "payfast" | "safepay" | "other";
    merchantId?: string;
    securedKeyMasked?: string;
    testMode?: boolean;
  };
}

export interface Coupon {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderValue: number;
  maxDiscountLimit?: number;
  usageLimit?: number;
  usedCount: number;
  expiryDate: string;
  isActive: boolean;
  categoryRestrictions?: string[];
  productRestrictions?: string[];
  createdAt?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  changeType: "sale" | "restock" | "cancellation_restore" | "return_restore" | "manual_adjustment";
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  reason: string;
  orderId?: string;
  timestamp: string;
}

export interface AbandonedCart {
  id: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  items: CartItem[];
  subtotal: number;
  abandonedAt: string;
  recovered: boolean;
  recoveryAttempted?: boolean;
  recoveryNotes?: string;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  trigger: "order_received" | "order_confirmed" | "payment_confirmed" | "order_dispatched" | "order_delivered" | "order_cancelled";
  content: string;
  isActive: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  whatsapp?: string;
  role: "customer" | "admin";
  emailVerified?: boolean;
  isActive?: boolean;
  addresses?: Array<{
    id: string;
    recipientName: string;
    phone: string;
    addressLine: string;
    city: string;
    isDefault: boolean;
  }>;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsapp: string;
  phoneDisplay: string;
  address: string;
  city: string;
  currency: string;
  shippingFeeKarachi: number;
  shippingFeeNationwide: number;
  freeShippingThreshold: number;
  businessHours: string;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    youtube?: string;
  };
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  authorEmail?: string;
  authorCity?: string;
  rating: number; // 1 to 5
  title?: string;
  comment: string;
  createdAt: string;
  isVerifiedPurchase?: boolean;
  isApproved?: boolean;
}

export interface ProductRatingSummary {
  average: number;
  count: number;
  breakdown: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface PromotionalBanner {
  id: string;
  title: string;
  subtitle?: string;
  desktopImageUrl: string;
  mobileImageUrl?: string;
  buttonText?: string;
  buttonLink?: string;
  badge?: string;
  isActive: boolean;
  displayOrder: number;
  startDate?: string;
  endDate?: string;
  autoSlideDuration?: number; // in seconds or milliseconds
  createdAt?: string;
}

export interface BrandShowcaseItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  productIds: string[];
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface GenderCollectionItem {
  id: string;
  title: string;
  slug: string; // "men" | "women" | "unisex"
  image: string;
  productIds: string[];
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface FragranceNoteItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  keywords?: string[];
  productIds: string[];
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface SeasonCollectionItem {
  id: string;
  name: string; // "Autumn" | "Summer" | "Winter" | "Spring"
  slug: string; // "autumn" | "summer" | "winter" | "spring"
  image: string;
  productIds: string[];
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface HomepageCollectionConfig {
  isEnabled: boolean;
  productIds: string[];
}

export interface HomepageSectionMeta {
  key: string;
  heading: string;
  description?: string;
  isVisible: boolean;
  displayOrder: number;
}

export interface HomepageSectionsConfig {
  brands: BrandShowcaseItem[];
  genders: GenderCollectionItem[];
  notes: FragranceNoteItem[];
  seasons: SeasonCollectionItem[];
  bestSellerProductIds: string[];
  hairCare?: HomepageCollectionConfig;
  skinCare?: HomepageCollectionConfig;
  sectionMeta?: Record<string, HomepageSectionMeta>;
  updatedAt?: string;
}

export type AnnouncementIconType =
  | "none"
  | "sparkles"
  | "truck"
  | "map-pin"
  | "clock"
  | "gift"
  | "tag"
  | "star";

export interface AnnouncementItem {
  id: string;
  text: string;
  icon?: AnnouncementIconType;
  link?: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AnnouncementBarSettings {
  isEnabled: boolean;
  direction: "ltr" | "rtl";
  speedSeconds: number; // Duration for one full cycle (lower = faster)
  pauseOnHover: boolean;
}

export interface AnnouncementsPayload {
  items: AnnouncementItem[];
  settings: AnnouncementBarSettings;
  updatedAt?: string;
}

export interface AdminAuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  metadata?: Record<string, any>;
  createdAt: string;
}
