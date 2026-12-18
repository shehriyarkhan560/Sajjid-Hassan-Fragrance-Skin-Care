"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  ShoppingBag,
  DollarSign,
  Clock,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sliders,
  Settings,
  Store,
  Sparkles,
  ArrowRight,
  Search,
  Filter,
  Save,
  RefreshCw,
  LogOut,
  Shield,
  Layers,
  Phone,
  MapPin,
  Upload,
  Image as ImageIcon,
  Percent,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Calendar,
  ToggleLeft,
  ToggleRight,
  CreditCard,
  ShieldCheck,
  Truck,
  Tag,
  Star,
  ShoppingCart,
  BarChart3,
  MessageCircle,
  Gift,
  FlaskConical,
  Download,
  Megaphone,
} from "lucide-react";
import { AdminCustomPerfumeTab } from "@/components/admin/AdminCustomPerfumeTab";
import { AdminGiftBundlesTab } from "@/components/admin/AdminGiftBundlesTab";
import { AdminTesterSetsTab } from "@/components/admin/AdminTesterSetsTab";
import { adminFetch } from "@/lib/admin-fetch";
import { AdminPaymentsTab } from "@/components/admin/AdminPaymentsTab";
import { AdminVerificationTab } from "@/components/admin/AdminVerificationTab";
import { AdminOrdersTab } from "@/components/admin/AdminOrdersTab";
import { AdminShippingTab } from "@/components/admin/AdminShippingTab";
import { AdminInventoryTab } from "@/components/admin/AdminInventoryTab";
import { AdminCouponsTab } from "@/components/admin/AdminCouponsTab";
import { AdminReviewsTab } from "@/components/admin/AdminReviewsTab";
import { AdminAbandonedCartsTab } from "@/components/admin/AdminAbandonedCartsTab";
import { AdminAnalyticsTab } from "@/components/admin/AdminAnalyticsTab";
import { AdminWhatsAppTab } from "@/components/admin/AdminWhatsAppTab";
import { AdminCategoriesTab } from "@/components/admin/AdminCategoriesTab";
import { AdminHomepageSectionsTab } from "@/components/admin/AdminHomepageSectionsTab";
import { AdminAnnouncementsTab } from "@/components/admin/AdminAnnouncementsTab";
import { AdminCollectionManagerTab } from "@/components/admin/AdminCollectionManagerTab";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import {
  getAllProducts,
  saveProduct,
  deleteProduct,
  resetProductsToDefault,
  getAllOrders,
  updateOrderStatus,
  getAllCategories,
  getStoreSettings,
  saveStoreSettings,
  getAllBanners,
  saveBanner,
  deleteBanner,
  reorderBanners,
} from "@/lib/store";
import {
  Product,
  Order,
  OrderStatus,
  Category,
  HierarchicalCategory,
  StoreSettings,
  FragranceType,
  PromotionalBanner,
} from "@/types";
import { INITIAL_HIERARCHICAL_CATEGORIES } from "@/lib/data/hierarchical-categories";
import { formatPrice } from "@/lib/utils";

// Comprehensive catalog categories covering all sections of the boutique
const ALL_ADMIN_CATEGORIES = [
  "French Perfumes",
  "Arabic Perfumes",
  "Customized Perfumes",
  "Imported Perfumes",
  "Perfume Oils & Attar",
  "Bakhoor & Burners",
  "Scented Candles",
  "Stick Diffusers",
  "Home Fragrance",
  "Body Sprays",
  "Skin Care",
  "Hair Care",
  "Cosmetics",
];

const CATEGORY_SLUG_MAP: Record<string, string> = {
  "French Perfumes": "french-perfumes",
  "Arabic Perfumes": "arabic-perfumes",
  "Customized Perfumes": "customized-perfumes",
  "Imported Perfumes": "imported-perfumes",
  "Perfume Oils & Attar": "perfume-oils-and-attar",
  "Bakhoor & Burners": "bakhoor-and-burners",
  "Scented Candles": "scented-candles",
  "Stick Diffusers": "stick-diffusers",
  "Home Fragrance": "home-fragrance",
  "Body Sprays": "body-sprays",
  "Skin Care": "skin-care",
  "Hair Care": "hair-care",
  "Cosmetics": "cosmetics",
};

// Quick sample image presets for fast selection if desired
const SAMPLE_IMAGE_PRESETS = [
  { label: "French 1 (Élixir)", url: "/images/products/french-perfume-1.jpg", category: "French Perfumes" },
  { label: "French 2 (Bleu)", url: "/images/products/french-perfume-2.jpg", category: "French Perfumes" },
  { label: "French 3 (Floral)", url: "/images/products/french-perfume-3.jpg", category: "French Perfumes" },
  { label: "Arabic 1 (Cambodi Oud)", url: "/images/products/arabic-perfume-1.jpg", category: "Arabic Perfumes" },
  { label: "Arabic 2 (White Musk)", url: "/images/products/arabic-perfume-2.jpg", category: "Arabic Perfumes" },
  { label: "Arabic 3 (Mukhallat)", url: "/images/products/arabic-perfume-3.jpg", category: "Arabic Perfumes" },
  { label: "Electric Burner", url: "/images/products/bakhoor-burner.jpg", category: "Bakhoor & Burners" },
  { label: "Attar Decanter", url: "/images/products/attar-oil.jpg", category: "Perfume Oils & Attar" },
  { label: "Scented Candle", url: "/images/products/scented-candle.jpg", category: "Scented Candles" },
  { label: "Reed Diffuser", url: "/images/products/stick-diffuser.jpg", category: "Stick Diffusers" },
  { label: "Skincare Set", url: "/images/products/skincare-set.jpg", category: "Skin Care" },
  { label: "Hair Serum", url: "/images/products/hair-serum.jpg", category: "Hair Care" },
  { label: "Beauty Cosmetics", url: "/images/products/mascara.jpg", category: "Cosmetics" },
];

export default function AdminDashboardPage() {
  const { user, isAdmin, loginAsAdmin, logout } = useAuth();

  const [passcode, setPasscode] = useState("");
  const [passcodeError, setPasscodeError] = useState("");
  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "products"
    | "custom-perfume"
    | "gift-bundles"
    | "tester-sets"
    | "banners"
    | "announcements"
    | "homepage-sections"
    | "hair-care"
    | "skin-care"
    | "orders"
    | "categories"
    | "settings"
    | "payments"
    | "verification"
    | "shipping"
    | "inventory"
    | "coupons"
    | "reviews"
    | "abandoned"
    | "analytics"
    | "whatsapp"
  >("products");

  // Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<PromotionalBanner[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(getStoreSettings());

  // Search & Category Filter
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>("ALL");
  const [orderFilterStatus, setOrderFilterStatus] = useState<string>("ALL");

  // Modal / Form state for Add/Edit Product
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // HOMEPAGE BANNER SLIDER STATE
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<PromotionalBanner | null>(null);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerBadge, setBannerBadge] = useState("");
  const [bannerDesktopImg, setBannerDesktopImg] = useState("");
  const [bannerMobileImg, setBannerMobileImg] = useState("");
  const [bannerButtonText, setBannerButtonText] = useState("Shop Now");
  const [bannerButtonLink, setBannerButtonLink] = useState("/products");
  const [bannerIsActive, setBannerIsActive] = useState(true);
  const [bannerDisplayOrder, setBannerDisplayOrder] = useState<number>(1);
  const [bannerStartDate, setBannerStartDate] = useState("");
  const [bannerEndDate, setBannerEndDate] = useState("");
  const [bannerDuration, setBannerDuration] = useState<number>(5);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingMobileBanner, setIsUploadingMobileBanner] = useState(false);
  const [bannerUploadError, setBannerUploadError] = useState("");

  const desktopBannerFileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileBannerFileInputRef = useRef<HTMLInputElement | null>(null);

  // Form Fields & Hierarchical Categories
  const [hierarchicalCategories, setHierarchicalCategories] = useState<HierarchicalCategory[]>(INITIAL_HIERARCHICAL_CATEGORIES);
  const [prodName, setProdName] = useState("");
  const [prodBrand, setProdBrand] = useState("Sajid Hassan French Collection");
  const [prodCategory, setProdCategory] = useState("French Perfumes");
  const [prodCategorySlug, setProdCategorySlug] = useState("french-perfumes");
  const [prodSubcategory, setProdSubcategory] = useState("French Perfumes");
  const [prodSubcategorySlug, setProdSubcategorySlug] = useState("french-perfumes");
  const [prodProductType, setProdProductType] = useState("");
  const [prodProductTypeSlug, setProdProductTypeSlug] = useState("");
  const [productSubcategoryFilter, setProductSubcategoryFilter] = useState<string>("ALL");
  const [prodCustomType, setProdCustomType] = useState<"French Perfume" | "Arabic Perfume" | "None">("French Perfume");
  const [prodIsCustomizable, setProdIsCustomizable] = useState(true);
  const [prodComparePrice, setProdComparePrice] = useState<number>(7500); // Original price
  const [prodDiscountPercent, setProdDiscountPercent] = useState<number>(20); // Discount percentage
  const [prodPrice, setProdPrice] = useState<number>(6000); // Final discounted price
  const [prodStock, setProdStock] = useState<number>(20);
  const [prodShortDesc, setProdShortDesc] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodDisplayOrder, setProdDisplayOrder] = useState<number>(1);
  const [prodIsBestSeller, setProdIsBestSeller] = useState(false);
  const [prodIsNewArrival, setProdIsNewArrival] = useState(true);
  const [prodIsFeatured, setProdIsFeatured] = useState(true);
  const [prodIsActive, setProdIsActive] = useState(true);

  // MULTI-IMAGE MANAGEMENT STATE
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [uploadStatusMessage, setUploadStatusMessage] = useState("");
  const [customImageUrlInput, setCustomImageUrlInput] = useState("");
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);

  // File Input References
  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const singleReplaceInputRef = useRef<HTMLInputElement | null>(null);

  // Fragrance Notes Fields (for Custom Perfume Builder integration)
  const [prodTopNotes, setProdTopNotes] = useState("");
  const [prodHeartNotes, setProdHeartNotes] = useState("");
  const [prodBaseNotes, setProdBaseNotes] = useState("");
  const [prodMainAccords, setProdMainAccords] = useState("");
  const [prodFragranceCharacter, setProdFragranceCharacter] = useState("");
  const [prodSeason, setProdSeason] = useState("");
  const [prodGender, setProdGender] = useState("");
  const [prodOccasion, setProdOccasion] = useState("");
  const [prodIsSignature, setProdIsSignature] = useState(false);
  const [prodSignatureLaunchDate, setProdSignatureLaunchDate] = useState("");

  // Settings Feedback
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) {
      refreshData();
    }

    // Listen to live updates across windows or tabs
    const handleUpdate = () => {
      setProducts(getAllProducts());
      setOrders(getAllOrders());
      setBanners(getAllBanners());
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    window.addEventListener("sh_banners_updated", handleUpdate);
    return () => {
      window.removeEventListener("sh_products_updated", handleUpdate);
      window.removeEventListener("sh_banners_updated", handleUpdate);
    };
  }, [isAdmin]);

  const refreshData = () => {
    setProducts(getAllProducts());
    setBanners(getAllBanners());
    setOrders(getAllOrders());
    setCategories(getAllCategories());
    setSettings(getStoreSettings());

    fetch("/api/products", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.products)) {
          setProducts(data.products);
        }
      })
      .catch(() => {});

    if (typeof window !== "undefined" && window.localStorage.getItem("sh_fragrance_auth_token_v1")) {
      adminFetch("/api/orders")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.orders)) {
            setOrders(data.orders);
          }
        })
        .catch(() => {});
    }

    fetch("/api/banners", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.banners)) {
          setBanners(data.banners);
        }
      })
      .catch(() => {});

    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});

    fetch("/api/categories", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.categories)) {
          setHierarchicalCategories(data.categories);
          setCategories(data.categories);
        }
      })
      .catch(() => {});
  };

  const showSuccessNotice = (msg: string) => {
    setActionSuccessNotice(msg);
    setTimeout(() => setActionSuccessNotice(null), 3500);
  };

  // ========================================================
  // BANNER SLIDER ACTION HANDLERS
  // ========================================================
  const handleOpenAddBanner = () => {
    setEditingBanner(null);
    setBannerTitle("");
    setBannerSubtitle("");
    setBannerBadge("EID SPECIAL OFFER");
    setBannerDesktopImg("/images/brand/store-interior-shelves.jpg");
    setBannerMobileImg("");
    setBannerButtonText("Shop Now");
    setBannerButtonLink("/products");
    setBannerIsActive(true);
    setBannerDisplayOrder(banners.length + 1);
    setBannerStartDate("");
    setBannerEndDate("");
    setBannerDuration(5);
    setBannerUploadError("");
    setIsBannerModalOpen(true);
  };

  const handleOpenEditBanner = (b: PromotionalBanner) => {
    setEditingBanner(b);
    setBannerTitle(b.title);
    setBannerSubtitle(b.subtitle || "");
    setBannerBadge(b.badge || "");
    setBannerDesktopImg(b.desktopImageUrl);
    setBannerMobileImg(b.mobileImageUrl || "");
    setBannerButtonText(b.buttonText || "Shop Now");
    setBannerButtonLink(b.buttonLink || "/products");
    setBannerIsActive(b.isActive);
    setBannerDisplayOrder(b.displayOrder);
    setBannerStartDate(b.startDate || "");
    setBannerEndDate(b.endDate || "");
    setBannerDuration(b.autoSlideDuration || 5);
    setBannerUploadError("");
    setIsBannerModalOpen(true);
  };

  const handleUploadDesktopPoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingBanner(true);
    setBannerUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "banners");
      const res = await adminFetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        setBannerDesktopImg(data.url);
        showSuccessNotice("Desktop promotional poster uploaded successfully!");
      } else {
        setBannerUploadError(data.error || "Failed to upload poster image");
      }
    } catch (err: any) {
      setBannerUploadError(err.message || "Upload network error");
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleUploadMobilePoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMobileBanner(true);
    setBannerUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "banners");
      const res = await adminFetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        setBannerMobileImg(data.url);
        showSuccessNotice("Mobile-specific poster uploaded successfully!");
      } else {
        setBannerUploadError(data.error || "Failed to upload mobile poster");
      }
    } catch (err: any) {
      setBannerUploadError(err.message || "Upload network error");
    } finally {
      setIsUploadingMobileBanner(false);
    }
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim() || !bannerDesktopImg) {
      setBannerUploadError("Campaign title and desktop poster image are required.");
      return;
    }

    const bannerObj: PromotionalBanner = {
      id: editingBanner?.id || `banner-${Date.now()}`,
      title: bannerTitle.trim(),
      subtitle: bannerSubtitle.trim() || undefined,
      badge: bannerBadge.trim() || undefined,
      desktopImageUrl: bannerDesktopImg,
      mobileImageUrl: bannerMobileImg.trim() || undefined,
      buttonText: bannerButtonText.trim() || undefined,
      buttonLink: bannerButtonLink.trim() || undefined,
      isActive: bannerIsActive,
      displayOrder: Number(bannerDisplayOrder) || 1,
      startDate: bannerStartDate || undefined,
      endDate: bannerEndDate || undefined,
      autoSlideDuration: Number(bannerDuration) || 5,
      createdAt: editingBanner?.createdAt || new Date().toISOString(),
    };

    saveBanner(bannerObj);
    setBanners(getAllBanners());
    setIsBannerModalOpen(false);
    showSuccessNotice(editingBanner ? "Promotional banner updated!" : "New promotional banner published to Homepage!");
  };

  const handleDeleteBanner = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete the promotional banner "${title}"?`)) {
      deleteBanner(id);
      setBanners(getAllBanners());
      showSuccessNotice("Promotional banner deleted.");
    }
  };

  const handleToggleBannerActive = (b: PromotionalBanner) => {
    const updated = { ...b, isActive: !b.isActive };
    saveBanner(updated);
    setBanners(getAllBanners());
    showSuccessNotice(`Banner "${b.title}" set to ${updated.isActive ? "ACTIVE (Live on Homepage)" : "INACTIVE (Hidden)"}.`);
  };

  const handleReorderBanner = (id: string, direction: "up" | "down") => {
    const updated = reorderBanners(id, direction);
    setBanners(updated);
  };

  // ========================================================
  // AUTOMATIC BI-DIRECTIONAL DISCOUNT PRICING ENGINE
  // ========================================================
  const handleOriginalPriceChange = (original: number) => {
    setProdComparePrice(original);
    if (prodDiscountPercent > 0) {
      const discounted = Math.round(original * (1 - prodDiscountPercent / 100));
      setProdPrice(discounted);
    } else {
      setProdPrice(original);
    }
  };

  const handleDiscountPercentChange = (percent: number) => {
    const clamped = Math.max(0, Math.min(100, percent));
    setProdDiscountPercent(clamped);
    if (prodComparePrice > 0) {
      const discounted = Math.round(prodComparePrice * (1 - clamped / 100));
      setProdPrice(discounted);
    }
  };

  const handleDiscountedPriceChange = (discounted: number) => {
    setProdPrice(discounted);
    if (prodComparePrice > discounted && prodComparePrice > 0) {
      const calculatedPercent = Math.round(((prodComparePrice - discounted) / prodComparePrice) * 100);
      setProdDiscountPercent(calculatedPercent);
    } else if (discounted >= prodComparePrice) {
      setProdDiscountPercent(0);
    }
  };

  // ========================================================
  // MULTI-IMAGE UPLOAD & EDITING HANDLERS
  // ========================================================
  // 1. Upload multiple images at once from device
  const handleMultipleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingImages(true);
    setUploadStatusMessage(`Uploading ${files.length} image(s)...`);

    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
      }

      const res = await adminFetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success && Array.isArray(data.urls) && data.urls.length > 0) {
        setProdImages((prev) => [...prev, ...data.urls]);
        setUploadStatusMessage(`Successfully uploaded ${data.urls.length} image(s)!`);
      } else {
        // Fallback: Read client-side as base64 Data URLs
        const newUrls: string[] = [];
        for (let i = 0; i < files.length; i++) {
          const reader = new FileReader();
          await new Promise<void>((resolve) => {
            reader.onload = () => {
              if (reader.result) newUrls.push(reader.result as string);
              resolve();
            };
            reader.readAsDataURL(files[i]);
          });
        }
        setProdImages((prev) => [...prev, ...newUrls]);
        setUploadStatusMessage(`Added ${newUrls.length} image(s) via offline preview.`);
      }
    } catch (err: any) {
      console.warn("Upload network error, fallback to FileReader:", err);
      const newUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const reader = new FileReader();
        await new Promise<void>((resolve) => {
          reader.onload = () => {
            if (reader.result) newUrls.push(reader.result as string);
            resolve();
          };
          reader.readAsDataURL(files[i]);
        });
      }
      setProdImages((prev) => [...prev, ...newUrls]);
    } finally {
      setIsUploadingImages(false);
      if (e.target) e.target.value = "";
      setTimeout(() => setUploadStatusMessage(""), 4000);
    }
  };

  // 2. Replace a specific image at index
  const handleTriggerReplaceImage = (index: number) => {
    setReplacingIndex(index);
    if (singleReplaceInputRef.current) {
      singleReplaceInputRef.current.click();
    }
  };

  const handleExecuteReplaceImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replacingIndex === null) return;

    setIsUploadingImages(true);
    setUploadStatusMessage(`Replacing image #${replacingIndex + 1}...`);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await adminFetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      const newUrl = data.success && data.url ? data.url : await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      setProdImages((prev) => {
        const copy = [...prev];
        copy[replacingIndex] = newUrl;
        return copy;
      });
      setUploadStatusMessage(`Image #${replacingIndex + 1} replaced successfully!`);
    } catch (err) {
      console.error("Replace image error:", err);
    } finally {
      setIsUploadingImages(false);
      setReplacingIndex(null);
      if (e.target) e.target.value = "";
      setTimeout(() => setUploadStatusMessage(""), 4000);
    }
  };

  // 3. Delete an unwanted image from the list
  const handleDeleteImage = (index: number) => {
    setProdImages((prev) => prev.filter((_, i) => i !== index));
  };

  // 4. Set an image as the Main / Primary cover image (index 0)
  const handleSetPrimaryCoverImage = (index: number) => {
    if (index === 0) return;
    setProdImages((prev) => {
      const target = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [target, ...rest];
    });
  };

  // 5. Change order: Move left or right
  const handleMoveImage = (index: number, direction: "left" | "right") => {
    const targetIdx = direction === "left" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= prodImages.length) return;

    setProdImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  // 6. Add image URL manually
  const handleAddImageUrl = () => {
    const trimmed = customImageUrlInput.trim();
    if (!trimmed) return;
    setProdImages((prev) => [...prev, trimmed]);
    setCustomImageUrlInput("");
  };

  // 7. Add preset image
  const handleAddPresetImage = (url: string) => {
    if (!prodImages.includes(url)) {
      setProdImages((prev) => [...prev, url]);
    }
  };

  // 8. Clear all images to start clean with personal photos
  const handleClearAllImages = () => {
    if (confirm("Remove all current pictures for this product? You can then upload your own.")) {
      setProdImages([]);
    }
  };

  // ========================================================
  // GATE CHECK FOR ADMIN ACCESS
  // ========================================================
  if (!isAdmin) {
    const handleAdminPasscode = async (e: React.FormEvent) => {
      e.preventDefault();
      const success = await loginAsAdmin(passcode);
      if (success) {
        setPasscodeError("");
        refreshData();
      } else {
        setPasscodeError("Invalid administrator passcode. (Default: admin123 or sajid2026)");
      }
    };

    return (
      <div className="min-h-screen bg-brand-black flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 text-brand-ivory">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <BrandLogo variant="light" size="lg" className="justify-center mb-6" />
          <h2 className="font-serif text-2xl font-bold tracking-tight text-white">
            ADMINISTRATOR PORTAL
          </h2>
          <p className="mt-2 text-xs text-brand-gold-light">
            Please enter your management passcode to manage products, categories, pictures, and pricing.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-[#141418] py-8 px-6 sm:px-10 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-6">
            {passcodeError && (
              <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{passcodeError}</span>
              </div>
            )}

            <form onSubmit={handleAdminPasscode} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1">
                  Master Passcode
                </label>
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full bg-black/60 border border-brand-gold/40 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-brand-gold"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold"
              >
                UNLOCK ADMIN PANEL
              </button>
            </form>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={async () => {
                  const ok = await loginAsAdmin("admin123");
                  if (ok) refreshData();
                }}
                className="text-[11px] text-brand-gold hover:underline"
              >
                Click for Quick One-Click Admin Access (Demo Mode)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Calculate Metrics
  const totalRevenue = orders.reduce((sum, o) => sum + (o.orderStatus !== "Cancelled" ? o.totalAmount : 0), 0);
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === "Pending" || o.orderStatus === "Confirmed").length;
  const completedOrdersCount = orders.filter((o) => o.orderStatus === "Delivered").length;

  // Filtered Products by search & category
  const filteredProducts = products.filter((p) => {
    const search = productSearch.toLowerCase().trim();
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search) ||
      p.brand.toLowerCase().includes(search) ||
      p.category.toLowerCase().includes(search) ||
      (p.subcategory && p.subcategory.toLowerCase().includes(search)) ||
      (p.shortDescription && p.shortDescription.toLowerCase().includes(search));

    if (!matchesSearch) return false;

    if (productCategoryFilter !== "ALL") {
      if (productCategoryFilter === "French Perfumes") {
        const matchesFrench =
          p.category === "French Perfumes" ||
          p.categorySlug === "french-perfumes" ||
          p.subcategorySlug === "french-perfumes" ||
          p.subcategory === "French Perfumes" ||
          p.customPerfumeType === "French Perfume";
        if (!matchesFrench) return false;
      } else if (productCategoryFilter === "Arabic Perfumes") {
        const matchesArabic =
          p.category === "Arabic Perfumes" ||
          p.categorySlug === "arabic-perfumes" ||
          p.subcategorySlug === "arabic-perfumes" ||
          p.subcategory === "Arabic Perfumes" ||
          p.customPerfumeType === "Arabic Perfume";
        if (!matchesArabic) return false;
      } else if (productCategoryFilter === "Customized Perfumes") {
        const matchesCustom =
          p.isCustomizable ||
          p.customPerfumeType !== undefined ||
          p.categorySlug === "customized-perfumes" ||
          p.category === "Customized Perfumes";
        if (!matchesCustom) return false;
      } else {
        const filterSlug = CATEGORY_SLUG_MAP[productCategoryFilter] || productCategoryFilter.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const matchesCat =
          p.category === productCategoryFilter ||
          p.categorySlug === filterSlug ||
          p.subcategory === productCategoryFilter ||
          p.subcategorySlug === filterSlug;
        if (!matchesCat) return false;
      }
    }

    if (productSubcategoryFilter !== "ALL") {
      const subLower = productSubcategoryFilter.toLowerCase();
      const matchesSub =
        p.subcategory?.toLowerCase() === subLower ||
        p.subcategorySlug?.toLowerCase() === subLower ||
        p.productType?.toLowerCase() === subLower ||
        p.productTypeSlug?.toLowerCase() === subLower;
      if (!matchesSub) return false;
    }

    return true;
  });

  // Filtered Orders
  const filteredOrders = orders.filter((o) => {
    if (orderFilterStatus === "ALL") return true;
    return o.orderStatus === orderFilterStatus;
  });

  // Modal Handlers
  const handleOpenAddModal = (presetCategory?: string) => {
    setEditingProduct(null);
    const cat = presetCategory || "French Perfumes";
    const foundMain = hierarchicalCategories.find((c) => c.name === cat || c.slug === cat) || hierarchicalCategories[0];
    const catName = foundMain ? foundMain.name : cat;
    const catSlug = foundMain ? foundMain.slug : cat.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const firstSub = foundMain?.subcategories?.[0];
    const subName = firstSub ? firstSub.name : catName;
    const subSlug = firstSub ? firstSub.slug : catSlug;

    setProdName("");
    setProdBrand(
      catName.includes("Arabic")
        ? "Sajid Hassan Arabic Collection"
        : catName.includes("French")
        ? "Sajid Hassan French Collection"
        : "Sajid Hassan Signature"
    );
    setProdCategory(catName);
    setProdCategorySlug(catSlug);
    setProdSubcategory(subName);
    setProdSubcategorySlug(subSlug);
    setProdProductType("");
    setProdProductTypeSlug("");

    const isArabic = catName === "Arabic Perfumes" || catSlug.includes("arabic");
    const isFrench = catName === "French Perfumes" || catSlug.includes("french");

    setProdCustomType(isArabic ? "Arabic Perfume" : isFrench ? "French Perfume" : "None");
    setProdIsCustomizable(isArabic || isFrench);

    const orig = isArabic ? 9000 : isFrench ? 7500 : 4500;
    const disc = 20;
    setProdComparePrice(orig);
    setProdDiscountPercent(disc);
    setProdPrice(Math.round(orig * (1 - disc / 100)));
    setProdStock(15);
    setProdShortDesc("");
    setProdDesc("");
    setProdDisplayOrder(products.length + 1);

    // Initial imagery
    if (isArabic) {
      setProdImages(["/images/products/arabic-perfume-1.jpg", "/images/products/arabic-perfume.jpg"]);
    } else if (isFrench) {
      setProdImages(["/images/products/french-perfume-1.jpg", "/images/products/french-perfume.jpg"]);
    } else {
      setProdImages(["/images/products/imported-perfume.jpg"]);
    }

    setProdIsBestSeller(false);
    setProdIsNewArrival(true);
    setProdIsFeatured(true);
    setProdIsActive(true);
    // Reset fragrance notes fields
    setProdTopNotes("");
    setProdHeartNotes("");
    setProdBaseNotes("");
    setProdMainAccords("");
    setProdFragranceCharacter("");
    setProdSeason("");
    setProdGender("");
    setProdOccasion("");
    setProdIsSignature(false);
    setProdSignatureLaunchDate("");
    setIsProductModalOpen(true);
  };

  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdBrand(p.brand);
    setProdCategory(p.category);
    setProdCategorySlug(p.categorySlug || "");
    setProdSubcategory(p.subcategory || p.category);
    setProdSubcategorySlug(p.subcategorySlug || p.categorySlug || "");
    setProdProductType(p.productType || "");
    setProdProductTypeSlug(p.productTypeSlug || "");

    const isArabic =
      p.customPerfumeType === "Arabic Perfume" ||
      p.category.toLowerCase().includes("arabic") ||
      p.categorySlug.includes("arabic");

    const isFrench =
      p.customPerfumeType === "French Perfume" ||
      p.category.toLowerCase().includes("french") ||
      p.categorySlug.includes("french");

    setProdCustomType(isArabic ? "Arabic Perfume" : isFrench ? "French Perfume" : "None");
    setProdIsCustomizable(Boolean(p.isCustomizable || p.customPerfumeType));

    const origPrice = p.compareAtPrice && p.compareAtPrice > 0 ? p.compareAtPrice : p.price;
    const discPrice = p.price;
    const discPercent =
      p.discountPercentage !== undefined
        ? p.discountPercentage
        : origPrice > discPrice
        ? Math.round(((origPrice - discPrice) / origPrice) * 100)
        : 0;

    setProdComparePrice(origPrice);
    setProdDiscountPercent(discPercent);
    setProdPrice(discPrice);

    setProdStock(p.stockQuantity);
    setProdShortDesc(p.shortDescription);
    setProdDesc(p.description);
    setProdDisplayOrder(p.displayOrder ?? 1);

    // Load all product images
    if (Array.isArray(p.images) && p.images.length > 0) {
      setProdImages([...p.images]);
    } else {
      setProdImages(["/images/products/imported-perfume.jpg"]);
    }

    setProdIsBestSeller(Boolean(p.isBestSeller));
    setProdIsNewArrival(Boolean(p.isNewArrival));
    setProdIsFeatured(Boolean(p.isFeatured ?? true));
    setProdIsActive(p.isActive !== false);
    // Load fragrance notes
    setProdTopNotes(p.fragranceNotes?.topNotes?.join(", ") || "");
    setProdHeartNotes(p.fragranceNotes?.heartNotes?.join(", ") || "");
    setProdBaseNotes(p.fragranceNotes?.baseNotes?.join(", ") || "");
    setProdMainAccords(p.fragranceNotes?.mainAccords?.join(", ") || "");
    setProdFragranceCharacter(p.fragranceNotes?.fragranceCharacter || "");
    setProdSeason(p.fragranceNotes?.season || "");
    setProdGender(p.gender || "");
    setProdOccasion(p.fragranceNotes?.occasion || "");
    setProdIsSignature(Boolean(p.isSignaturePerfume));
    setProdSignatureLaunchDate(p.signatureLaunchDate || "");
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) {
      alert("Please provide a product name.");
      return;
    }

    const slug =
      editingProduct?.slug ||
      prodName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    const categorySlug =
      prodCategorySlug ||
      CATEGORY_SLUG_MAP[prodCategory] ||
      prodCategory.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const subcategorySlug =
      prodSubcategorySlug ||
      (prodSubcategory ? prodSubcategory.toLowerCase().replace(/[^a-z0-9]+/g, "-") : categorySlug);

    const customType =
      prodCustomType !== "None"
        ? prodCustomType
        : prodCategory === "French Perfumes"
        ? "French Perfume"
        : prodCategory === "Arabic Perfumes"
        ? "Arabic Perfume"
        : undefined;

    // Ensure at least one image is saved
    const finalImages = prodImages.length > 0 ? prodImages : ["/images/products/imported-perfume.jpg"];

    // Build fragranceNotes object from comma-separated inputs
    const parseNotes = (val: string): string[] | undefined => {
      const arr = val.split(",").map((s) => s.trim()).filter(Boolean);
      return arr.length > 0 ? arr : undefined;
    };
    const fragranceNotes =
      prodTopNotes || prodHeartNotes || prodBaseNotes || prodMainAccords ||
      prodFragranceCharacter || prodSeason || prodOccasion
        ? {
            topNotes: parseNotes(prodTopNotes),
            heartNotes: parseNotes(prodHeartNotes),
            baseNotes: parseNotes(prodBaseNotes),
            mainAccords: parseNotes(prodMainAccords),
            fragranceCharacter: prodFragranceCharacter.trim() || undefined,
            season: prodSeason.trim() || undefined,
            occasion: prodOccasion.trim() || undefined,
          }
        : undefined;

    const newProd: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      name: prodName.trim(),
      slug,
      brand: prodBrand.trim() || "Sajid Hassan Signature",
      category: prodCategory,
      categorySlug,
      subcategory: prodSubcategory.trim() || prodCategory,
      subcategorySlug,
      productType: prodProductType.trim() || undefined,
      productTypeSlug: prodProductTypeSlug.trim() || undefined,
      customPerfumeType: customType,
      isCustomizable: Boolean(prodIsCustomizable || customType),
      price: prodPrice,
      compareAtPrice: prodComparePrice > 0 ? prodComparePrice : prodPrice,
      discountPercentage: prodDiscountPercent,
      stockQuantity: prodStock,
      shortDescription: prodShortDesc.trim() || prodName.trim(),
      description: prodDesc.trim() || prodShortDesc.trim() || prodName.trim(),
      images: finalImages,
      displayOrder: prodDisplayOrder,
      isBestSeller: prodIsBestSeller,
      isNewArrival: prodIsNewArrival,
      isFeatured: prodIsFeatured,
      isActive: prodIsActive,
      gender: prodGender.trim() || undefined,
      fragranceNotes,
      isSignaturePerfume: prodIsSignature || undefined,
      signatureLaunchDate: prodSignatureLaunchDate.trim() || undefined,
      details: editingProduct?.details || {
        origin: prodCategory.includes("French")
          ? "France / Ocean Mall Studio"
          : prodCategory.includes("Arabic")
          ? "Dubai / Ocean Mall Studio"
          : "Karachi Luxury Studio",
        concentration: customType
          ? "Extrait / Eau de Parfum (Customizable)"
          : "Eau de Parfum",
      },
    };

    saveProduct(newProd);
    setIsProductModalOpen(false);
    refreshData();
    showSuccessNotice(`Product "${newProd.name}" saved successfully!`);
  };

  const handleDeleteProduct = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}"? This product will be permanently removed.`)) {
      deleteProduct(id);
      refreshData();
      showSuccessNotice(`Product "${name}" was deleted.`);
    }
  };

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    updateOrderStatus(orderId, newStatus);
    refreshData();
    showSuccessNotice(`Order status updated to ${newStatus}.`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    saveStoreSettings(settings);
    try {
      const res = await adminFetch("/api/settings", {
        method: "POST",
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.settings) {
        setSettings(data.settings);
        saveStoreSettings(data.settings);
        window.dispatchEvent(new Event("sh_settings_updated"));
        setSettingsSaved(true);
        setTimeout(() => setSettingsSaved(false), 3000);
        showSuccessNotice("Store settings saved to database!");
      } else {
        alert(data.error || "Failed to save store settings.");
      }
    } catch (err: any) {
      alert(err?.message || "Failed to save store settings.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-brand-black flex flex-col font-sans">
      {/* Hidden single replace file input */}
      <input
        type="file"
        ref={singleReplaceInputRef}
        accept="image/jpeg,image/png,image/webp,image/jpg"
        className="hidden"
        onChange={handleExecuteReplaceImage}
      />

      {/* Global Success Banner */}
      {actionSuccessNotice && (
        <div className="fixed top-5 right-5 z-50 bg-brand-black text-brand-gold border border-brand-gold/50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-fade-in text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{actionSuccessNotice}</span>
        </div>
      )}

      {/* Top Admin Header Bar */}
      <header className="bg-brand-black border-b border-brand-gold/30 text-white px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-4">
          <BrandLogo variant="light" size="sm" />
          <span className="hidden sm:inline-block bg-brand-gold text-brand-black text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
            Control Management System
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="text-xs text-brand-ivory hover:text-brand-gold flex items-center gap-1.5 transition-colors border border-brand-gold/40 px-3.5 py-1.5 rounded-xl hover:border-brand-gold"
          >
            <Store className="w-3.5 h-3.5" /> View Live Store
          </Link>
          <button
            onClick={logout}
            className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 p-2 rounded-xl border border-rose-500/30 hover:border-rose-400"
            title="Log out of admin"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto gap-2 border-b border-brand-beige/50 pb-2">
          {[
            { id: "products", label: `Products (${products.length})`, icon: Package },
            { id: "custom-perfume", label: "Customize Your Perfume Management", icon: Sparkles },
            { id: "gift-bundles", label: "Gift Bundles", icon: Gift },
            { id: "tester-sets", label: "Tester Sets", icon: FlaskConical },
            { id: "orders", label: `Orders (${orders.length})`, icon: ShoppingBag },
            { id: "payments", label: "Payment Accounts", icon: CreditCard },
            { id: "verification", label: "Payment Verification", icon: ShieldCheck },
            { id: "shipping", label: "Shipping & Couriers", icon: Truck },
            { id: "inventory", label: "Inventory & Stock", icon: Layers },
            { id: "coupons", label: "Discounts & Coupons", icon: Tag },
            { id: "reviews", label: "Customer Reviews", icon: Star },
            { id: "abandoned", label: "Abandoned Carts", icon: ShoppingCart },
            { id: "analytics", label: "Executive Analytics", icon: BarChart3 },
            { id: "whatsapp", label: "WhatsApp Templates", icon: MessageCircle },
            { id: "banners", label: `Banners (${banners.length})`, icon: ImageIcon },
            { id: "announcements", label: "Top Marquee", icon: Megaphone },
            { id: "homepage-sections", label: "Homepage Sections", icon: Sparkles },
            { id: "hair-care", label: "Hair Care", icon: Sparkles },
            { id: "skin-care", label: "Skin Care", icon: ShieldCheck },
            { id: "categories", label: "Categories", icon: Sliders },
            { id: "settings", label: "Store Settings", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-brand-black text-brand-gold shadow-md"
                    : "text-brand-espresso/70 hover:bg-white hover:text-brand-black"
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PRODUCT MANAGEMENT (PRIMARY) */}
        {activeTab === "products" && (
          <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
            {/* Header + Action Buttons */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
              <div>
                <h3 className="font-serif font-bold text-2xl text-brand-black">
                  Dynamic Product Management
                </h3>
                <p className="text-xs text-brand-espresso/70 mt-1 max-w-2xl">
                  Manage all boutique products, upload multiple pictures from your computer, set original prices, and let discounts calculate automatically in real time.
                </p>
              </div>

              {/* Quick Add Product Action Group */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAddModal("French Perfumes")}
                  className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-3.5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add French Perfume
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddModal("Arabic Perfumes")}
                  className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-3.5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Arabic Perfume
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddModal("Bakhoor & Burners")}
                  className="bg-brand-espresso text-brand-gold hover:bg-brand-gold hover:text-brand-black px-3.5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Bakhoor
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddModal("Skin Care")}
                  className="bg-brand-espresso text-brand-gold hover:bg-brand-gold hover:text-brand-black px-3.5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Skincare
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddModal()}
                  className="bg-brand-gold text-brand-black hover:bg-brand-gold-light px-4 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-gold"
                >
                  <Plus className="w-4 h-4 stroke-[3]" /> Add Any Product
                </button>
                <button
                  type="button"
                  onClick={resetProductsToDefault}
                  title="Restore initial authentic sample products"
                  className="text-xs bg-brand-ivory-light border border-brand-beige hover:border-brand-gold px-3 py-2.5 rounded-xl font-semibold flex items-center gap-1.5 text-brand-espresso/70 hover:text-brand-black"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-brand-gold-dark" /> Reset Samples
                </button>
              </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className="space-y-3">
              {/* Category Pills (Covering ALL Website Categories) */}
              <div className="flex flex-wrap gap-1.5 bg-brand-ivory-light p-2 rounded-2xl border border-brand-beige/60 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setProductCategoryFilter("ALL");
                    setProductSubcategoryFilter("ALL");
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                    productCategoryFilter === "ALL"
                      ? "bg-brand-black text-brand-gold shadow-sm"
                      : "text-brand-espresso/70 hover:text-brand-black hover:bg-white"
                  }`}
                >
                  All Products ({products.length})
                </button>

                {ALL_ADMIN_CATEGORIES.map((catName) => {
                  const filterSlug = CATEGORY_SLUG_MAP[catName] || catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                  const count = products.filter((p) => {
                    if (catName === "French Perfumes") {
                      return (
                        p.category === "French Perfumes" ||
                        p.categorySlug === "french-perfumes" ||
                        p.subcategorySlug === "french-perfumes" ||
                        p.subcategory === "French Perfumes" ||
                        p.customPerfumeType === "French Perfume"
                      );
                    }
                    if (catName === "Arabic Perfumes") {
                      return (
                        p.category === "Arabic Perfumes" ||
                        p.categorySlug === "arabic-perfumes" ||
                        p.subcategorySlug === "arabic-perfumes" ||
                        p.subcategory === "Arabic Perfumes" ||
                        p.customPerfumeType === "Arabic Perfume"
                      );
                    }
                    if (catName === "Customized Perfumes") {
                      return (
                        p.isCustomizable ||
                        p.customPerfumeType !== undefined ||
                        p.categorySlug === "customized-perfumes" ||
                        p.category === "Customized Perfumes"
                      );
                    }
                    return (
                      p.category === catName ||
                      p.categorySlug === filterSlug ||
                      p.subcategory === catName ||
                      p.subcategorySlug === filterSlug
                    );
                  }).length;

                  return (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => {
                        setProductCategoryFilter(catName);
                        setProductSubcategoryFilter("ALL");
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                        productCategoryFilter === catName
                          ? "bg-brand-black text-brand-gold shadow-sm"
                          : "text-brand-espresso/70 hover:text-brand-black hover:bg-white"
                      }`}
                    >
                      {catName} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Subcategory Filter Pills if main category selected */}
              {(() => {
                if (productCategoryFilter === "ALL") return null;
                const catObj = hierarchicalCategories.find(
                  (c) => c.name === productCategoryFilter || c.slug === CATEGORY_SLUG_MAP[productCategoryFilter]
                );
                const subcategories = catObj?.subcategories || [];
                if (subcategories.length === 0) return null;

                return (
                  <div className="flex flex-wrap items-center gap-1.5 p-2 bg-brand-gold/10 rounded-xl border border-brand-gold/30 text-[11px] animate-fadeIn">
                    <span className="font-bold text-brand-black px-2 uppercase text-[10px] tracking-wider">
                      {catObj?.name} Subcategories:
                    </span>
                    <button
                      type="button"
                      onClick={() => setProductSubcategoryFilter("ALL")}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                        productSubcategoryFilter === "ALL"
                          ? "bg-brand-gold text-brand-black font-bold shadow-xs"
                          : "text-brand-espresso/70 hover:bg-white"
                      }`}
                    >
                      All
                    </button>
                    {subcategories.map((sub) => {
                      const count = products.filter(
                        (p) =>
                          p.subcategory === sub.name ||
                          p.subcategorySlug === sub.slug ||
                          p.categorySlug === sub.slug
                      ).length;

                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setProductSubcategoryFilter(sub.name)}
                          className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                            productSubcategoryFilter === sub.name
                              ? "bg-brand-gold text-brand-black font-bold shadow-xs"
                              : "text-brand-espresso/70 hover:bg-white"
                          }`}
                        >
                          {sub.name} ({count})
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Live Search Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 text-brand-espresso/40 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search by perfume name, category, brand, subcategory, or notes..."
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-brand-gold font-medium"
                />
                {productSearch && (
                  <button
                    onClick={() => setProductSearch("")}
                    className="absolute right-3 top-3 text-brand-espresso/50 hover:text-brand-black text-xs"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Products Table */}
            <div className="overflow-x-auto rounded-2xl border border-brand-beige/40">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-brand-ivory-light/80 border-b border-brand-beige/40 text-brand-espresso/70 uppercase font-bold text-[11px]">
                    <th className="py-3.5 px-4">Image(s)</th>
                    <th className="py-3.5 px-3">Product Name & Notes</th>
                    <th className="py-3.5 px-3">Category</th>
                    <th className="py-3.5 px-3">Original Price</th>
                    <th className="py-3.5 px-3">Discount</th>
                    <th className="py-3.5 px-3">Discounted Price</th>
                    <th className="py-3.5 px-3">Availability</th>
                    <th className="py-3.5 px-3">Badges</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-beige/30">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-brand-espresso/60">
                        <Package className="w-8 h-8 text-brand-beige mx-auto mb-2" />
                        <p className="font-semibold text-sm">No products found matching your filter.</p>
                        <p className="text-xs mt-1">Try switching categories or clicking "Add Any Product".</p>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const origPrice = p.compareAtPrice && p.compareAtPrice > 0 ? p.compareAtPrice : p.price;
                      const discPrice = p.price;
                      const discount =
                        p.discountPercentage !== undefined
                          ? p.discountPercentage
                          : origPrice > discPrice
                          ? Math.round(((origPrice - discPrice) / origPrice) * 100)
                          : 0;

                      const isInStock = p.stockQuantity > 0;
                      const imageCount = p.images?.length || 1;

                      return (
                        <tr key={p.id} className="hover:bg-brand-ivory-light/40 transition-colors">
                          {/* Image Thumbnail + Count Badge */}
                          <td className="py-3 px-4">
                            <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-brand-ivory-light border border-brand-beige/50 group">
                              <Image
                                src={p.images?.[0] || "/images/products/imported-perfume.jpg"}
                                alt={p.name}
                                fill
                                className="object-cover"
                              />
                              {imageCount > 1 && (
                                <span className="absolute bottom-1 right-1 bg-brand-black/85 text-brand-gold text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                                  {imageCount}📷
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Name & Short Description */}
                          <td className="py-3 px-3 max-w-xs">
                            <p className="font-serif font-bold text-brand-black text-sm">{p.name}</p>
                            <p className="text-[11px] text-brand-espresso/60 line-clamp-1 mt-0.5">{p.shortDescription}</p>
                            <span className="text-[10px] text-brand-gold-dark font-semibold uppercase">{p.brand}</span>
                          </td>

                          {/* Category & Subcategory */}
                          <td className="py-3 px-3">
                            <span className="font-semibold text-brand-black block">{p.category}</span>
                            {p.subcategory && p.subcategory !== p.category && (
                              <span className="text-[11px] text-brand-espresso/60 block">{p.subcategory}</span>
                            )}
                            {p.customPerfumeType && (
                              <span className="text-[10px] text-brand-gold-dark font-semibold inline-flex items-center gap-1 mt-0.5">
                                <Sparkles className="w-2.5 h-2.5" /> {p.customPerfumeType}
                              </span>
                            )}
                          </td>

                          {/* Original Price */}
                          <td className="py-3 px-3 text-brand-espresso/60">
                            {origPrice > discPrice ? (
                              <span className="line-through">{formatPrice(origPrice)}</span>
                            ) : (
                              formatPrice(origPrice)
                            )}
                          </td>

                          {/* Discount % */}
                          <td className="py-3 px-3">
                            {discount > 0 ? (
                              <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full inline-block">
                                -{discount}%
                              </span>
                            ) : (
                              <span className="text-brand-espresso/40">—</span>
                            )}
                          </td>

                          {/* Discounted Final Price */}
                          <td className="py-3 px-3 font-bold text-brand-black text-sm">
                            {formatPrice(discPrice)}
                          </td>

                          {/* Availability */}
                          <td className="py-3 px-3">
                            <span
                              className={`font-semibold text-[11px] px-2.5 py-1 rounded-full inline-block ${
                                isInStock
                                  ? "text-emerald-800 bg-emerald-50 border border-emerald-200"
                                  : "text-rose-800 bg-rose-50 border border-rose-200"
                              }`}
                            >
                              {isInStock ? `In Stock (${p.stockQuantity})` : "Sold Out"}
                            </span>
                          </td>

                          {/* Badges */}
                          <td className="py-3 px-3 space-y-1">
                            {p.isCustomizable && (
                              <span className="text-[9px] bg-brand-black text-brand-gold px-1.5 py-0.5 rounded font-bold block w-fit">
                                Bespoke Studio
                              </span>
                            )}
                            {p.isBestSeller && (
                              <span className="text-[9px] bg-brand-gold-dark text-white px-1.5 py-0.5 rounded font-bold block w-fit">
                                Best Seller
                              </span>
                            )}
                            {p.isNewArrival && (
                              <span className="text-[9px] bg-brand-gold text-brand-black px-1.5 py-0.5 rounded font-bold block w-fit">
                                New Arrival
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(p)}
                                className="p-2 text-brand-espresso/70 hover:text-brand-gold-dark hover:bg-brand-ivory-light rounded-lg transition-colors"
                                title="Edit Product, Images & Price"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id, p.name)}
                                className="p-2 text-brand-espresso/70 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Delete Product"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: HOMEPAGE PROMOTIONAL BANNER SLIDER */}
        {activeTab === "banners" && (
          <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
            {/* Header + Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/15 text-brand-gold-dark text-[10px] uppercase font-bold tracking-widest mb-1.5">
                  <Sparkles className="w-3 h-3 text-brand-gold" /> Homepage Promotion Management
                </div>
                <h3 className="font-serif font-bold text-2xl text-brand-black">Homepage Banner Slider</h3>
                <p className="text-xs text-brand-espresso/70 mt-1 max-w-2xl">
                  Upload, schedule, and reorder promotional posters for Eid, Ramadan, seasonal discounts, and fragrance campaigns.
                  These banners appear directly below the main navigation bar on your Homepage.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddBanner}
                className="bg-brand-black hover:bg-brand-gold hover:text-brand-black text-brand-gold px-6 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" /> Upload New Banner
              </button>
            </div>

            {/* Quick Stats Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/40">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-espresso/60 block">Total Posters</span>
                <span className="font-serif font-bold text-2xl text-brand-black">{banners.length}</span>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Live on Homepage</span>
                <span className="font-serif font-bold text-2xl text-emerald-900">
                  {banners.filter((b) => b.isActive).length}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/40">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-espresso/60 block">Hidden / Drafts</span>
                <span className="font-serif font-bold text-2xl text-brand-espresso">
                  {banners.filter((b) => !b.isActive).length}
                </span>
              </div>
            </div>

            {/* Banners List */}
            <div className="space-y-4 pt-2">
              {banners.length > 0 ? (
                banners.map((b, idx) => {
                  return (
                    <div
                      key={b.id}
                      className="group p-5 rounded-2xl border border-brand-beige/60 bg-white hover:border-brand-gold/60 transition-all shadow-sm flex flex-col lg:flex-row gap-5 items-start lg:items-center justify-between"
                    >
                      {/* Left: Reorder Buttons + Poster Preview */}
                      <div className="flex items-center gap-4 w-full lg:w-auto">
                        {/* Reorder Arrows */}
                        <div className="flex flex-col gap-1 items-center">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleReorderBanner(b.id, "up")}
                            title="Move Up in Slider"
                            className="p-1 rounded-md bg-brand-ivory-light hover:bg-brand-gold hover:text-brand-black disabled:opacity-30 disabled:pointer-events-none transition-all"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[10px] font-bold text-brand-espresso/60">#{idx + 1}</span>
                          <button
                            type="button"
                            disabled={idx === banners.length - 1}
                            onClick={() => handleReorderBanner(b.id, "down")}
                            title="Move Down in Slider"
                            className="p-1 rounded-md bg-brand-ivory-light hover:bg-brand-gold hover:text-brand-black disabled:opacity-30 disabled:pointer-events-none transition-all"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Desktop Poster Preview */}
                        <div className="relative w-36 sm:w-48 h-20 sm:h-24 rounded-xl overflow-hidden bg-brand-black border border-brand-beige/60 flex-shrink-0 shadow-inner">
                          <Image
                            src={b.desktopImageUrl || "/images/brand/store-interior-shelves.jpg"}
                            alt={b.title}
                            fill
                            className="object-cover"
                          />
                          <span className="absolute bottom-1 right-1 bg-black/80 text-[8px] text-white px-1.5 py-0.5 rounded font-mono">
                            Desktop
                          </span>
                        </div>

                        {/* Mobile Poster Preview (if provided) */}
                        {b.mobileImageUrl ? (
                          <div className="relative w-16 h-20 sm:h-24 rounded-xl overflow-hidden bg-brand-black border border-brand-beige/60 flex-shrink-0 shadow-inner hidden sm:block">
                            <Image
                              src={b.mobileImageUrl}
                              alt={`${b.title} Mobile`}
                              fill
                              className="object-cover"
                            />
                            <span className="absolute bottom-1 right-1 bg-black/80 text-[8px] text-brand-gold px-1 py-0.5 rounded font-mono">
                              Mobile
                            </span>
                          </div>
                        ) : (
                          <div className="hidden sm:flex w-16 h-20 sm:h-24 rounded-xl border border-dashed border-brand-beige/70 items-center justify-center text-center p-1 text-[8px] text-brand-espresso/50">
                            Auto Mobile
                          </div>
                        )}
                      </div>

                      {/* Middle: Details & Campaign Information */}
                      <div className="flex-1 space-y-1.5 w-full">
                        <div className="flex flex-wrap items-center gap-2">
                          {b.badge && (
                            <span className="bg-brand-gold/20 text-brand-gold-dark text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-brand-gold/40">
                              {b.badge}
                            </span>
                          )}
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              b.isActive
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : "bg-rose-100 text-rose-800 border border-rose-300"
                            }`}
                          >
                            {b.isActive ? "● Live on Website" : "○ Inactive / Hidden"}
                          </span>
                          {(b.startDate || b.endDate) && (
                            <span className="text-[10px] text-brand-espresso/60 flex items-center gap-1 font-mono">
                              <Calendar className="w-3 h-3" />
                              {b.startDate || "Any"} → {b.endDate || "Ongoing"}
                            </span>
                          )}
                        </div>

                        <h4 className="font-serif font-bold text-base text-brand-black leading-snug">
                          {b.title}
                        </h4>

                        {b.subtitle && (
                          <p className="text-xs text-brand-espresso/70 line-clamp-1 font-sans">
                            {b.subtitle}
                          </p>
                        )}

                        {b.buttonText && (
                          <div className="text-[11px] text-brand-espresso/60 flex items-center gap-2 pt-0.5">
                            <span className="font-semibold text-brand-black">Button: &quot;{b.buttonText}&quot;</span>
                            <span>→</span>
                            <span className="font-mono text-brand-gold-dark">{b.buttonLink || "/products"}</span>
                          </div>
                        )}
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 w-full lg:w-auto justify-end border-t lg:border-t-0 pt-3 lg:pt-0 border-brand-beige/40">
                        {/* 1-Click Active Toggle */}
                        <button
                          type="button"
                          onClick={() => handleToggleBannerActive(b)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                            b.isActive
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                              : "bg-brand-ivory-light hover:bg-brand-beige/50 text-brand-espresso"
                          }`}
                          title={b.isActive ? "Click to deactivate" : "Click to activate"}
                        >
                          {b.isActive ? (
                            <>
                              <ToggleRight className="w-4 h-4" /> Live
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="w-4 h-4 text-brand-espresso/50" /> Enable
                            </>
                          )}
                        </button>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditBanner(b)}
                          className="p-2.5 rounded-xl border border-brand-beige hover:border-brand-gold text-brand-black hover:text-brand-gold transition-colors"
                          title="Edit Banner Details & Replace Poster"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteBanner(b.id, b.title)}
                          className="p-2.5 rounded-xl border border-brand-beige hover:border-rose-500 text-brand-espresso hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Banner"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-brand-beige/70 rounded-3xl p-8 space-y-3">
                  <ImageIcon className="w-12 h-12 text-brand-beige mx-auto" />
                  <h4 className="font-serif font-bold text-lg text-brand-black">No Promotional Banners Yet</h4>
                  <p className="text-xs text-brand-espresso/70 max-w-md mx-auto">
                    Create your first promotional poster for Eid Sale, seasonal discounts, or perfume launches.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenAddBanner}
                    className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-gold"
                  >
                    + Upload First Poster
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: ORDERS */}
        {activeTab === "orders" && <AdminOrdersTab />}

        {/* TAB: PAYMENTS */}
        {activeTab === "payments" && <AdminPaymentsTab />}

        {/* TAB: VERIFICATION */}
        {activeTab === "verification" && <AdminVerificationTab />}

        {/* TAB: SHIPPING */}
        {activeTab === "shipping" && <AdminShippingTab />}

        {/* TAB: INVENTORY */}
        {activeTab === "inventory" && <AdminInventoryTab />}

        {/* TAB: COUPONS */}
        {activeTab === "coupons" && <AdminCouponsTab />}

        {/* TAB: REVIEWS */}
        {activeTab === "reviews" && <AdminReviewsTab />}

        {/* TAB: ABANDONED */}
        {activeTab === "abandoned" && <AdminAbandonedCartsTab />}

        {/* TAB: ANALYTICS & OVERVIEW */}
        {(activeTab === "analytics" || activeTab === "overview") && <AdminAnalyticsTab />}

        {/* TAB: WHATSAPP */}
        {activeTab === "whatsapp" && <AdminWhatsAppTab />}

        {/* TAB: TOP NAVBAR MARQUEE ANNOUNCEMENTS */}
        {activeTab === "announcements" && <AdminAnnouncementsTab />}

        {/* TAB: HOMEPAGE SECTIONS */}
        {activeTab === "homepage-sections" && <AdminHomepageSectionsTab />}

        {/* TAB: HAIR CARE COLLECTION MANAGEMENT */}
        {activeTab === "hair-care" && (
          <AdminCollectionManagerTab
            collectionType="hair-care"
            onProductsChanged={refreshData}
          />
        )}

        {/* TAB: SKIN CARE COLLECTION MANAGEMENT */}
        {activeTab === "skin-care" && (
          <AdminCollectionManagerTab
            collectionType="skin-care"
            onProductsChanged={refreshData}
          />
        )}

        {/* TAB 4: CATEGORY & SUBCATEGORY MANAGEMENT */}
        {activeTab === "categories" && (
          <AdminCategoriesTab onCategoryUpdated={refreshData} />
        )}

        {/* TAB: CUSTOMIZE YOUR PERFUME STUDIO MANAGEMENT */}
        {activeTab === "custom-perfume" && <AdminCustomPerfumeTab />}

        {/* TAB: GIFT BUNDLE MANAGEMENT */}
        {activeTab === "gift-bundles" && <AdminGiftBundlesTab />}

        {/* TAB: TESTER SET MANAGEMENT */}
        {activeTab === "tester-sets" && <AdminTesterSetsTab />}

        {/* TAB 5: WEBSITE SETTINGS */}
        {activeTab === "settings" && (
          <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="border-b border-brand-beige/40 pb-4">
              <h3 className="font-serif font-bold text-xl text-brand-black">Store Configuration & Contact</h3>
              <p className="text-xs text-brand-espresso/70">
                Update store location, phone numbers, delivery fees, and business hours.
              </p>
            </div>

            {settingsSaved && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Store settings saved successfully!</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Official Store Name</label>
                <input
                  type="text"
                  value={settings.storeName}
                  onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Brand Tagline</label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">WhatsApp Number (International)</label>
                <input
                  type="text"
                  value={settings.whatsapp}
                  onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Phone Display (e.g. 0321-2378401)</label>
                <input
                  type="text"
                  value={settings.phoneDisplay}
                  onChange={(e) => setSettings({ ...settings, phoneDisplay: e.target.value })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Physical Store Address</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Karachi Delivery Fee (PKR)</label>
                <input
                  type="number"
                  value={settings.shippingFeeKarachi}
                  onChange={(e) => setSettings({ ...settings, shippingFeeKarachi: Number(e.target.value) })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Nationwide Delivery Fee (PKR)</label>
                <input
                  type="number"
                  value={settings.shippingFeeNationwide}
                  onChange={(e) => setSettings({ ...settings, shippingFeeNationwide: Number(e.target.value) })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Free Shipping Threshold (PKR)</label>
                <input
                  type="number"
                  value={settings.freeShippingThreshold}
                  onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Instagram URL</label>
                <input
                  type="url"
                  value={settings.socialLinks?.instagram || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, instagram: e.target.value },
                    })
                  }
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Facebook URL</label>
                <input
                  type="url"
                  value={settings.socialLinks?.facebook || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      socialLinks: { ...settings.socialLinks, facebook: e.target.value },
                    })
                  }
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold uppercase tracking-wider text-brand-black">Business Hours</label>
                <input
                  type="text"
                  value={settings.businessHours}
                  onChange={(e) => setSettings({ ...settings, businessHours: e.target.value })}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="sm:col-span-2 pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Save Settings
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await adminFetch("/api/backup");
                        if (!res.ok) throw new Error("Failed to export backup");
                        const blob = await res.blob();
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `sajid-hassan-backup-${new Date().toISOString().split("T")[0]}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                        showSuccessNotice("Full store backup downloaded!");
                      } catch (err: any) {
                        alert(err?.message || "Backup download failed.");
                      }
                    }}
                    className="border border-brand-gold text-brand-gold-dark hover:bg-brand-gold/10 px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Export Full JSON Backup
                  </button>

                  <label className="border border-brand-black text-brand-black hover:bg-brand-black hover:text-brand-gold px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" /> Restore JSON Backup
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const parsed = JSON.parse(text);
                          const res = await adminFetch("/api/backup", {
                            method: "POST",
                            body: JSON.stringify(parsed),
                          });
                          const data = await res.json();
                          if (!res.ok || !data.success) {
                            throw new Error(data.error || "Restore failed");
                          }
                          refreshData();
                          window.dispatchEvent(new Event("sh_homepage_sections_updated"));
                          window.dispatchEvent(new Event("sh_announcements_updated"));
                          window.dispatchEvent(new Event("sh_settings_updated"));
                          showSuccessNotice(`Backup restored: ${(data.restored || []).join(", ")}`);
                        } catch (err: any) {
                          alert(err?.message || "Failed to restore JSON backup.");
                        } finally {
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* ========================================================
          ADD / EDIT PRODUCT MODAL (COMPLETE DYNAMIC MANAGEMENT)
          ======================================================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsProductModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              {/* Modal Top Header */}
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div>
                  <h3 className="font-serif font-bold text-2xl text-brand-black">
                    {editingProduct ? `Edit Product: ${editingProduct.name}` : "Add New Product"}
                  </h3>
                  <p className="text-xs text-brand-espresso/70 mt-0.5">
                    Manage product information, multi-photo gallery, category assignment, and real-time discounted pricing.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-brand-ivory-light hover:bg-brand-beige/40 flex items-center justify-center text-brand-espresso/70 hover:text-brand-black transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                {/* 1. PRODUCT NAME */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Product / Perfume Name *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Élixir De Grasse Eau De Parfum or Royal Cambodi Oud"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* 2. BRAND & COLLECTION */}
                <div className="space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Brand / Collection *</label>
                  <input
                    type="text"
                    required
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    placeholder="e.g. Sajid Hassan French Collection"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* CASCADING MULTI-LEVEL CATEGORY SELECTION */}
                {(() => {
                  const currentMainCat = hierarchicalCategories.find(
                    (c) => c.name === prodCategory || c.slug === prodCategorySlug || c.slug === prodCategory
                  ) || hierarchicalCategories[0];
                  const availableSubs = currentMainCat?.subcategories || [];
                  const currentSub = availableSubs.find(
                    (s) => s.name === prodSubcategory || s.slug === prodSubcategorySlug || s.slug === prodSubcategory
                  );
                  const availableProductTypes = currentSub?.productTypes || [];

                  return (
                    <div className="sm:col-span-2 p-4 rounded-2xl bg-brand-ivory-light/90 border border-brand-gold/40 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-brand-beige/50 pb-2.5 gap-1">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold-dark block">
                            Hierarchical Classification
                          </span>
                          <h4 className="font-serif font-bold text-sm text-brand-black">
                            Category & Subcategory Selection *
                          </h4>
                        </div>
                        <span className="text-[10px] text-brand-espresso/60 italic">
                          Products automatically appear on corresponding frontend pages
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        {/* STEP 1: MAIN CATEGORY */}
                        <div className="space-y-1.5">
                          <label className="font-bold uppercase tracking-wider text-brand-black text-[11px] flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-gold text-brand-black text-[10px] flex items-center justify-center font-bold">
                              1
                            </span>
                            <span>Main Category *</span>
                          </label>
                          <select
                            value={prodCategory}
                            onChange={(e) => {
                              const newCatName = e.target.value;
                              const targetCat = hierarchicalCategories.find((c) => c.name === newCatName);
                              setProdCategory(newCatName);
                              setProdCategorySlug(targetCat?.slug || newCatName.toLowerCase().replace(/[^a-z0-9]+/g, "-"));

                              // Cascade reset: set subcategory to first available, reset product type
                              const firstSub = targetCat?.subcategories?.[0];
                              if (firstSub) {
                                setProdSubcategory(firstSub.name);
                                setProdSubcategorySlug(firstSub.slug);
                              } else {
                                setProdSubcategory(newCatName);
                                setProdSubcategorySlug(targetCat?.slug || "");
                              }
                              setProdProductType("");
                              setProdProductTypeSlug("");

                              // Auto-preset perfume custom type
                              if (newCatName === "French Perfumes" || targetCat?.slug === "french-perfumes") {
                                setProdCustomType("French Perfume");
                                setProdIsCustomizable(true);
                              } else if (newCatName === "Arabic Perfumes" || targetCat?.slug === "arabic-perfumes") {
                                setProdCustomType("Arabic Perfume");
                                setProdIsCustomizable(true);
                              } else if (newCatName === "Customized Perfumes") {
                                setProdIsCustomizable(true);
                              }
                            }}
                            className="w-full bg-white border border-brand-beige rounded-xl p-2.5 text-xs focus:outline-none focus:border-brand-gold font-medium"
                          >
                            {hierarchicalCategories.map((cat) => (
                              <option key={cat.id} value={cat.name}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* STEP 2: SUBCATEGORY */}
                        <div className="space-y-1.5">
                          <label className="font-bold uppercase tracking-wider text-brand-black text-[11px] flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-gold text-brand-black text-[10px] flex items-center justify-center font-bold">
                              2
                            </span>
                            <span>Subcategory *</span>
                          </label>
                          <select
                            value={prodSubcategory}
                            onChange={(e) => {
                              const newSubName = e.target.value;
                              const targetSub = availableSubs.find((s) => s.name === newSubName);
                              setProdSubcategory(newSubName);
                              setProdSubcategorySlug(targetSub?.slug || newSubName.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                              // Reset 3rd level product type
                              setProdProductType("");
                              setProdProductTypeSlug("");
                            }}
                            className="w-full bg-white border border-brand-beige rounded-xl p-2.5 text-xs focus:outline-none focus:border-brand-gold font-medium"
                          >
                            {availableSubs.length > 0 ? (
                              availableSubs.map((sub) => (
                                <option key={sub.id} value={sub.name}>
                                  {sub.name}
                                </option>
                              ))
                            ) : (
                              <option value={prodCategory}>{prodCategory}</option>
                            )}
                          </select>
                        </div>

                        {/* STEP 3: PRODUCT TYPE (OPTIONAL 3RD LEVEL) */}
                        <div className="space-y-1.5">
                          <label className="font-bold uppercase tracking-wider text-brand-black text-[11px] flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-full bg-brand-beige text-brand-espresso text-[10px] flex items-center justify-center font-bold">
                              3
                            </span>
                            <span>Product Type (Optional)</span>
                          </label>
                          <input
                            type="text"
                            value={prodProductType}
                            onChange={(e) => {
                              const val = e.target.value;
                              setProdProductType(val);
                              setProdProductTypeSlug(
                                val.trim()
                                  ? val
                                      .trim()
                                      .toLowerCase()
                                      .replace(/[^a-z0-9]+/g, "-")
                                      .replace(/(^-|-$)/g, "")
                                  : ""
                              );
                            }}
                            placeholder="e.g. Crystal Glass Burner, Imported Attar, Oud Perfume..."
                            className="w-full bg-white border border-brand-beige rounded-xl p-2.5 text-xs focus:outline-none focus:border-brand-gold font-medium"
                          />
                        </div>
                      </div>

                      {/* Live Breadcrumb Route Preview */}
                      <div className="text-[11px] bg-white p-2.5 rounded-xl border border-brand-beige/60 text-brand-espresso/80 flex items-center gap-2">
                        <span className="font-bold text-brand-black">Frontend Navigation Route:</span>
                        <span className="text-brand-gold-dark font-semibold">
                          {prodCategory} → {prodSubcategory} {prodProductType ? `→ ${prodProductType}` : ""}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* 5. DISPLAY ORDER */}
                <div className="space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Display Order</label>
                  <input
                    type="number"
                    value={prodDisplayOrder}
                    onChange={(e) => setProdDisplayOrder(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* 6. MULTI-IMAGE MANAGEMENT STUDIO (EXTREMELY IMPORTANT) */}
                <div className="sm:col-span-2 bg-[#FAF8F5] p-5 rounded-2xl border border-brand-gold/40 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-beige/50 pb-3">
                    <div>
                      <span className="font-serif font-bold text-sm text-brand-black flex items-center gap-1.5 uppercase">
                        <ImageIcon className="w-4 h-4 text-brand-gold-dark" />
                        Multi-Photo Image Studio ({prodImages.length} image{prodImages.length === 1 ? "" : "s"})
                      </span>
                      <p className="text-[11px] text-brand-espresso/70 mt-0.5">
                        Image #1 is the primary cover image. Additional images appear in the interactive product detail gallery.
                      </p>
                    </div>

                    {/* Action buttons: Upload Multiple & Clear */}
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        ref={multiFileInputRef}
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/jpg"
                        className="hidden"
                        onChange={handleMultipleFilesSelected}
                      />
                      <button
                        type="button"
                        onClick={() => multiFileInputRef.current?.click()}
                        disabled={isUploadingImages}
                        className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isUploadingImages ? "Uploading..." : "+ Upload Pictures"}</span>
                      </button>

                      {prodImages.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAllImages}
                          className="text-[11px] text-rose-600 hover:text-rose-800 border border-rose-200 hover:border-rose-300 px-2.5 py-2 rounded-xl transition-colors"
                        >
                          Clear All
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Status Banner */}
                  {uploadStatusMessage && (
                    <div className="p-3 bg-brand-gold/15 border border-brand-gold/40 text-brand-gold-dark text-xs font-semibold rounded-xl flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-brand-gold animate-spin" />
                      <span>{uploadStatusMessage}</span>
                    </div>
                  )}

                  {/* Image Cards Grid with Controls */}
                  {prodImages.length === 0 ? (
                    <div className="p-8 text-center border-2 border-dashed border-brand-beige rounded-2xl bg-white space-y-3">
                      <Upload className="w-8 h-8 text-brand-espresso/30 mx-auto" />
                      <p className="text-xs font-semibold text-brand-espresso/70">
                        No product pictures added yet. Upload high-res photos from your device or pick a preset below.
                      </p>
                      <button
                        type="button"
                        onClick={() => multiFileInputRef.current?.click()}
                        className="bg-brand-gold text-brand-black px-4 py-2 rounded-xl font-bold text-xs uppercase shadow-sm hover:bg-brand-gold-light"
                      >
                        Choose Files from Computer
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                      {prodImages.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className={`group relative bg-white rounded-xl overflow-hidden border p-1.5 flex flex-col space-y-1.5 shadow-sm transition-all ${
                            idx === 0
                              ? "border-brand-gold ring-2 ring-brand-gold/40 shadow-gold"
                              : "border-brand-beige/70 hover:border-brand-gold/60"
                          }`}
                        >
                          {/* Image Box */}
                          <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-brand-ivory-light">
                            <Image src={imgUrl} alt={`Product ${idx + 1}`} fill className="object-cover" />

                            {/* Position indicator */}
                            <span className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                              #{idx + 1}
                            </span>

                            {/* Main Cover Tag */}
                            {idx === 0 && (
                              <span className="absolute top-1.5 right-1.5 bg-brand-gold text-brand-black text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-md">
                                ★ Main Cover
                              </span>
                            )}
                          </div>

                          {/* Control Buttons */}
                          <div className="flex items-center justify-between gap-1 pt-1">
                            {/* Move Left / Right */}
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveImage(idx, "left")}
                                className="p-1 rounded bg-brand-ivory-light hover:bg-brand-beige/50 disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Move Earlier"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === prodImages.length - 1}
                                onClick={() => handleMoveImage(idx, "right")}
                                className="p-1 rounded bg-brand-ivory-light hover:bg-brand-beige/50 disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Move Later"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Make Cover Button if not index 0 */}
                            {idx !== 0 && (
                              <button
                                type="button"
                                onClick={() => handleSetPrimaryCoverImage(idx)}
                                className="text-[10px] text-brand-gold-dark hover:underline font-bold"
                                title="Set as Main Cover Image"
                              >
                                Set Cover
                              </button>
                            )}

                            {/* Actions: Replace & Delete */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleTriggerReplaceImage(idx)}
                                className="text-[10px] text-brand-espresso/70 hover:text-brand-black p-1 hover:bg-brand-ivory-light rounded"
                                title="Replace with another file"
                              >
                                Replace
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteImage(idx)}
                                className="text-rose-600 hover:text-rose-800 p-1 hover:bg-rose-50 rounded"
                                title="Delete Image"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Direct URL input */}
                  <div className="pt-2 flex gap-2">
                    <input
                      type="text"
                      value={customImageUrlInput}
                      onChange={(e) => setCustomImageUrlInput(e.target.value)}
                      placeholder="Paste image URL (e.g. /images/products/french-perfume-1.jpg or https://...)"
                      className="flex-1 bg-white border border-brand-beige rounded-xl px-3 py-2 text-xs text-brand-espresso font-mono focus:outline-none focus:border-brand-gold"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-4 py-2 rounded-xl font-bold text-xs uppercase"
                    >
                      + Add URL
                    </button>
                  </div>

                  {/* Quick Pick Presets */}
                  <div className="space-y-1.5 pt-2 border-t border-brand-beige/40">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-espresso/60 block">
                      Quick Pick Preset Store Photos:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {SAMPLE_IMAGE_PRESETS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => handleAddPresetImage(preset.url)}
                          className={`text-[10px] px-2.5 py-1 rounded-lg border font-semibold transition-all ${
                            prodImages.includes(preset.url)
                              ? "bg-brand-black text-brand-gold border-brand-gold"
                              : "bg-white text-brand-espresso/70 border-brand-beige hover:border-brand-gold"
                          }`}
                        >
                          + {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 7. PRICING & REAL-TIME AUTOMATIC DISCOUNT ENGINE */}
                <div className="sm:col-span-2 bg-[#FAF8F5] p-5 rounded-2xl border border-brand-gold/30 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-sm text-brand-black flex items-center gap-1.5 uppercase">
                      <DollarSign className="w-4 h-4 text-emerald-600" />
                      PRICING & REAL-TIME AUTOMATIC DISCOUNT ENGINE
                    </span>
                    <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      Auto-Calculated in Real Time
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Field 1: Original Price */}
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black flex items-center gap-1">
                        Original Price (PKR) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-3 font-semibold text-brand-espresso/50">Rs.</span>
                        <input
                          type="number"
                          required
                          min={0}
                          value={prodComparePrice}
                          onChange={(e) => handleOriginalPriceChange(Number(e.target.value))}
                          placeholder="e.g. 7500"
                          className="w-full bg-white border border-brand-beige rounded-xl pl-10 pr-3 py-2.5 text-xs font-bold text-brand-black focus:outline-none focus:border-brand-gold"
                        />
                      </div>
                      <p className="text-[10px] text-brand-espresso/50">Displayed with strikethrough</p>
                    </div>

                    {/* Field 2: Discount % */}
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black flex items-center gap-1">
                        Discount % *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={prodDiscountPercent}
                          onChange={(e) => handleDiscountPercentChange(Number(e.target.value))}
                          placeholder="e.g. 20"
                          className="w-full bg-white border border-brand-beige rounded-xl px-3 py-2.5 text-xs font-bold text-red-700 focus:outline-none focus:border-brand-gold"
                        />
                        <span className="absolute right-3 top-3 font-bold text-red-600">%</span>
                      </div>
                      <p className="text-[10px] text-brand-espresso/50">Discount percentage badge</p>
                    </div>

                    {/* Field 3: Final Discounted Price */}
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black flex items-center gap-1">
                        Final Discounted Price (PKR) *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-3 font-semibold text-brand-espresso/50">Rs.</span>
                        <input
                          type="number"
                          required
                          min={0}
                          value={prodPrice}
                          onChange={(e) => handleDiscountedPriceChange(Number(e.target.value))}
                          placeholder="e.g. 6000"
                          className="w-full bg-emerald-50/70 border border-emerald-400 rounded-xl pl-10 pr-3 py-2.5 text-xs font-bold text-emerald-900 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                      <p className="text-[10px] text-emerald-700 font-semibold">Customer pays this final price</p>
                    </div>
                  </div>

                  {/* Real-time formula display */}
                  <div className="p-3 bg-white rounded-xl border border-brand-beige/80 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span className="text-brand-espresso/80 font-sans">
                        <strong>Live Calculation:</strong> Original Rs. {prodComparePrice.toLocaleString()} − {prodDiscountPercent}% ={" "}
                        <strong className="text-emerald-800">Rs. {prodPrice.toLocaleString()}</strong>
                      </span>
                    </div>
                    {prodComparePrice > prodPrice && (
                      <span className="font-bold text-emerald-700 hidden sm:inline">
                        Customer Saves Rs. {(prodComparePrice - prodPrice).toLocaleString()} ({prodDiscountPercent}% OFF)
                      </span>
                    )}
                  </div>
                </div>

                {/* 8. STOCK QUANTITY & AVAILABILITY STATUS */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="font-bold uppercase tracking-wider text-brand-black">Stock Quantity *</label>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        prodStock > 0 ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-rose-50 text-rose-800 border border-rose-200"
                      }`}
                    >
                      {prodStock > 0 ? `● In Stock (${prodStock})` : "● Out of Stock"}
                    </span>
                  </div>
                  <input
                    type="number"
                    required
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* 9. PUBLISHED STATUS TOGGLE */}
                <div className="space-y-1.5 flex flex-col justify-end">
                  <label className="flex items-center gap-2.5 cursor-pointer font-bold uppercase tracking-wider text-xs p-3 bg-brand-ivory-light rounded-xl border border-brand-beige">
                    <input
                      type="checkbox"
                      checked={prodIsActive}
                      onChange={(e) => setProdIsActive(e.target.checked)}
                      className="w-4 h-4 accent-brand-gold rounded"
                    />
                    <span>Active & Visible in Store</span>
                  </label>
                </div>

                {/* 10. CUSTOMIZED PERFUME STUDIO INTEGRATION */}
                <div className="sm:col-span-2 bg-brand-ivory-light/70 p-4 rounded-2xl border border-brand-beige/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-brand-gold-dark text-[11px] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-brand-gold" /> Customized Perfume Studio Integration
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-[11px]">
                      <input
                        type="checkbox"
                        checked={prodIsCustomizable}
                        onChange={(e) => setProdIsCustomizable(e.target.checked)}
                        className="accent-brand-gold"
                      />
                      Enable in Customized Studio
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { id: "French Perfume", label: "French Perfume Formulation" },
                      { id: "Arabic Perfume", label: "Arabic Perfume Formulation" },
                      { id: "None", label: "Standard Catalog Only" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setProdCustomType(opt.id as any);
                          if (opt.id !== "None") {
                            setProdIsCustomizable(true);
                            if (opt.id === "French Perfume") setProdCategory("French Perfumes");
                            if (opt.id === "Arabic Perfume") setProdCategory("Arabic Perfumes");
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-center transition-all ${
                          prodCustomType === opt.id
                            ? "bg-brand-black text-brand-gold border-brand-gold font-bold shadow-sm"
                            : "bg-white text-brand-espresso/70 border-brand-beige/60 hover:border-brand-gold/50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 11. SHORT TEASER DESCRIPTION */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Short Description (Card Teaser) *</label>
                  <input
                    type="text"
                    required
                    value={prodShortDesc}
                    onChange={(e) => setProdShortDesc(e.target.value)}
                    placeholder="Brief 1-line key notes (e.g. Grasse bergamot, velvet rose, Florentine iris, and vanilla)"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* 12. DETAILED DESCRIPTION */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Detailed Description & Olfactory Notes</label>
                  <textarea
                    rows={3}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Full olfactory profile, opening top notes, heart notes, dry down base notes, and longevity..."
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* 13. BADGES & PROMOTIONAL FLAGS */}
                <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="checkbox"
                      checked={prodIsBestSeller}
                      onChange={(e) => setProdIsBestSeller(e.target.checked)}
                      className="accent-brand-gold"
                    />
                    Mark as "Best Seller" Badge
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="checkbox"
                      checked={prodIsNewArrival}
                      onChange={(e) => setProdIsNewArrival(e.target.checked)}
                      className="accent-brand-gold"
                    />
                    Mark as "New Arrival" Badge
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="checkbox"
                      checked={prodIsFeatured}
                      onChange={(e) => setProdIsFeatured(e.target.checked)}
                      className="accent-brand-gold"
                    />
                    Feature on Homepage Showcase
                  </label>
                </div>

                {/* 14. FRAGRANCE NOTES & PROFILE (for Custom Perfume Builder) */}
                <div className="sm:col-span-2 bg-brand-black/5 p-5 rounded-2xl border border-brand-gold/20 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-brand-beige/40">
                    <Sparkles className="w-4 h-4 text-brand-gold" />
                    <span className="font-serif font-bold text-sm text-brand-black uppercase tracking-wide">
                      Fragrance Notes &amp; Profile
                    </span>
                    <span className="text-[10px] text-brand-espresso/50 ml-auto">Optional — enhances Custom Perfume Builder</span>
                  </div>
                  <p className="text-[11px] text-brand-espresso/60 leading-relaxed">
                    Enter comma-separated notes (e.g. <em>Bergamot, Saffron, Black Pepper</em>). These display on the Custom Perfume Builder when a customer selects this fragrance.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Top Notes</label>
                      <input
                        type="text"
                        value={prodTopNotes}
                        onChange={(e) => setProdTopNotes(e.target.value)}
                        placeholder="Bergamot, Saffron, Pepper"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                      <p className="text-[10px] text-brand-espresso/50">Opening scents (first 15 min)</p>
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Heart Notes</label>
                      <input
                        type="text"
                        value={prodHeartNotes}
                        onChange={(e) => setProdHeartNotes(e.target.value)}
                        placeholder="Rose, Jasmine, Iris"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                      <p className="text-[10px] text-brand-espresso/50">Middle/core character</p>
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Base Notes</label>
                      <input
                        type="text"
                        value={prodBaseNotes}
                        onChange={(e) => setProdBaseNotes(e.target.value)}
                        placeholder="Musk, Oud, Sandalwood"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                      <p className="text-[10px] text-brand-espresso/50">Long-lasting dry-down</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Main Accords</label>
                      <input
                        type="text"
                        value={prodMainAccords}
                        onChange={(e) => setProdMainAccords(e.target.value)}
                        placeholder="Floral, Woody, Fresh"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Fragrance Character</label>
                      <input
                        type="text"
                        value={prodFragranceCharacter}
                        onChange={(e) => setProdFragranceCharacter(e.target.value)}
                        placeholder="e.g. Warm & Sensual"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Season</label>
                      <input
                        type="text"
                        value={prodSeason}
                        onChange={(e) => setProdSeason(e.target.value)}
                        placeholder="e.g. All Year / Fall & Winter"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Occasion</label>
                      <input
                        type="text"
                        value={prodOccasion}
                        onChange={(e) => setProdOccasion(e.target.value)}
                        placeholder="e.g. Evening / Formal"
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">Gender</label>
                      <select
                        value={prodGender}
                        onChange={(e) => setProdGender(e.target.value)}
                        className="w-full bg-white border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                      >
                        <option value="">Not Specified</option>
                        <option value="Men">Men</option>
                        <option value="Women">Women</option>
                        <option value="Unisex">Unisex</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 15. SIGNATURE COLLECTION */}
                <div className="sm:col-span-2 bg-brand-black p-5 rounded-2xl border border-brand-gold/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-sm text-brand-gold flex items-center gap-2 uppercase">
                      <Sparkles className="w-4 h-4" /> Sajid Hassan Signature Collection
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs text-white">
                      <input
                        type="checkbox"
                        checked={prodIsSignature}
                        onChange={(e) => setProdIsSignature(e.target.checked)}
                        className="accent-brand-gold"
                      />
                      Mark as Original Signature Perfume
                    </label>
                  </div>
                  {prodIsSignature && (
                    <div className="space-y-1.5">
                      <label className="font-bold uppercase tracking-wider text-brand-gold/80 text-[11px]">Launch Date (optional)</label>
                      <input
                        type="date"
                        value={prodSignatureLaunchDate}
                        onChange={(e) => setProdSignatureLaunchDate(e.target.value)}
                        className="w-full bg-white/10 border border-brand-gold/30 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand-gold"
                      />
                      <p className="text-[10px] text-brand-gold/50">This product will appear on the Signature Collection page at /signature-collection</p>
                    </div>
                  )}
                </div>

                {/* MODAL ACTIONS */}
                <div className="sm:col-span-2 flex justify-end gap-3 pt-4 border-t border-brand-beige/40">
                  <button
                    type="button"
                    onClick={() => setIsProductModalOpen(false)}
                    className="px-6 py-3 rounded-xl border border-brand-beige font-semibold hover:bg-brand-ivory-light transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-8 py-3 rounded-xl font-serif font-bold uppercase tracking-wider transition-all shadow-md flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> Save Product & Update Catalog
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          ADD / EDIT PROMOTIONAL BANNER MODAL
          ======================================================== */}
      {isBannerModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsBannerModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              {/* Modal Top Header */}
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div>
                  <h3 className="font-serif font-bold text-2xl text-brand-black">
                    {editingBanner ? `Edit Banner: ${editingBanner.title}` : "Upload New Promotional Banner"}
                  </h3>
                  <p className="text-xs text-brand-espresso/70 mt-0.5">
                    Configure promotional posters, campaign discounts, badges, CTA button link, and scheduling.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsBannerModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-brand-ivory-light hover:bg-brand-beige/40 flex items-center justify-center text-brand-espresso/70 hover:text-brand-black transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {bannerUploadError && (
                <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{bannerUploadError}</span>
                </div>
              )}

              <form onSubmit={handleSaveBanner} className="space-y-5 text-xs">
                {/* 1. CAMPAIGN TITLE */}
                <div className="space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">
                    Campaign / Banner Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="e.g. Eid-ul-Fitr Grand Celebration – 30% OFF or Ramadan Majlis Special"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                  />
                </div>

                {/* 2. PROMOTIONAL BADGE & SUBTITLE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Promotional Tag / Badge
                    </label>
                    <input
                      type="text"
                      value={bannerBadge}
                      onChange={(e) => setBannerBadge(e.target.value)}
                      placeholder="e.g. EID SPECIAL, RAMADAN OFFER, BUY 1 GET 1"
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Slide Auto-Rotation Duration (seconds)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      value={bannerDuration}
                      onChange={(e) => setBannerDuration(Number(e.target.value))}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold uppercase tracking-wider text-brand-black">
                    Promotional Subtitle / Description
                  </label>
                  <textarea
                    rows={2}
                    value={bannerSubtitle}
                    onChange={(e) => setBannerSubtitle(e.target.value)}
                    placeholder="e.g. Up to 30% off on all French and Arabic luxury perfume concentrations across Karachi & Pakistan."
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium leading-relaxed"
                  />
                </div>

                {/* 3. POSTER UPLOAD SECTION (DESKTOP & OPTIONAL MOBILE) */}
                <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 space-y-4">
                  <h4 className="font-serif font-bold text-sm text-brand-black flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-brand-gold" /> Upload Promotional Posters from PC
                  </h4>

                  {/* Hidden File Inputs */}
                  <input
                    ref={desktopBannerFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="hidden"
                    onChange={handleUploadDesktopPoster}
                  />
                  <input
                    ref={mobileBannerFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="hidden"
                    onChange={handleUploadMobilePoster}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Desktop Poster */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">
                          1. Desktop Poster * (Widescreen)
                        </label>
                        <span className="text-[10px] text-brand-espresso/50">JPG, PNG, WEBP</span>
                      </div>

                      {bannerDesktopImg ? (
                        <div className="relative aspect-[16/7] w-full rounded-xl overflow-hidden bg-brand-black border border-brand-gold/40 shadow-sm group">
                          <Image src={bannerDesktopImg} alt="Desktop Poster" fill className="object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => desktopBannerFileInputRef.current?.click()}
                              className="bg-brand-gold text-brand-black px-3 py-1.5 rounded-lg text-xs font-bold"
                            >
                              Replace Poster
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => desktopBannerFileInputRef.current?.click()}
                          className="aspect-[16/7] w-full rounded-xl border-2 border-dashed border-brand-beige/80 hover:border-brand-gold flex flex-col items-center justify-center cursor-pointer transition-colors bg-white p-4 text-center"
                        >
                          <Upload className="w-6 h-6 text-brand-gold mb-1" />
                          <span className="font-bold text-brand-black text-xs">Choose Desktop Poster</span>
                          <span className="text-[10px] text-brand-espresso/60 mt-0.5">Click to browse your computer</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => desktopBannerFileInputRef.current?.click()}
                        disabled={isUploadingBanner}
                        className="w-full bg-brand-black hover:bg-brand-gold hover:text-brand-black text-brand-gold py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploadingBanner ? "Uploading..." : bannerDesktopImg ? "Replace Desktop Poster" : "Upload Poster from Computer"}
                      </button>
                    </div>

                    {/* Mobile Poster (Optional) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold uppercase tracking-wider text-brand-black text-[11px]">
                          2. Mobile Poster (Optional)
                        </label>
                        <span className="text-[10px] text-brand-espresso/50">Vertical or Compact</span>
                      </div>

                      {bannerMobileImg ? (
                        <div className="relative aspect-[16/7] sm:aspect-square w-full rounded-xl overflow-hidden bg-brand-black border border-brand-gold/40 shadow-sm group">
                          <Image src={bannerMobileImg} alt="Mobile Poster" fill className="object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => mobileBannerFileInputRef.current?.click()}
                              className="bg-brand-gold text-brand-black px-3 py-1.5 rounded-lg text-xs font-bold"
                            >
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={() => setBannerMobileImg("")}
                              className="bg-rose-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => mobileBannerFileInputRef.current?.click()}
                          className="aspect-[16/7] sm:aspect-square w-full rounded-xl border-2 border-dashed border-brand-beige/80 hover:border-brand-gold flex flex-col items-center justify-center cursor-pointer transition-colors bg-white p-4 text-center"
                        >
                          <Upload className="w-6 h-6 text-brand-espresso/50 mb-1" />
                          <span className="font-bold text-brand-black text-xs">Mobile-Specific Poster</span>
                          <span className="text-[10px] text-brand-espresso/60 mt-0.5">Optional for smartphone view</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => mobileBannerFileInputRef.current?.click()}
                        disabled={isUploadingMobileBanner}
                        className="w-full bg-white hover:bg-brand-ivory border border-brand-beige text-brand-black py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploadingMobileBanner ? "Uploading..." : bannerMobileImg ? "Replace Mobile Poster" : "Upload Mobile Poster"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. BUTTON TEXT & DESTINATION LINK */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Call to Action Button Text
                    </label>
                    <input
                      type="text"
                      value={bannerButtonText}
                      onChange={(e) => setBannerButtonText(e.target.value)}
                      placeholder="e.g. Shop Eid Collection or Buy 1 Get 1"
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Destination Link
                    </label>
                    <input
                      type="text"
                      value={bannerButtonLink}
                      onChange={(e) => setBannerButtonLink(e.target.value)}
                      placeholder="e.g. /products or /categories/bakhoor-and-burners"
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium font-mono"
                    />
                  </div>
                </div>

                {/* 5. DISPLAY ORDER & SCHEDULING (START & END DATES) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Display Order (#)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={bannerDisplayOrder}
                      onChange={(e) => setBannerDisplayOrder(Number(e.target.value))}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-bold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Start Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={bannerStartDate}
                      onChange={(e) => setBannerStartDate(e.target.value)}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      End Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={bannerEndDate}
                      onChange={(e) => setBannerEndDate(e.target.value)}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold text-xs"
                    />
                  </div>
                </div>

                {/* 6. STATUS CHECKBOX */}
                <div className="pt-2">
                  <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs text-brand-black">
                    <input
                      type="checkbox"
                      checked={bannerIsActive}
                      onChange={(e) => setBannerIsActive(e.target.checked)}
                      className="w-4 h-4 accent-brand-gold rounded"
                    />
                    <span>Active: Show this promotional banner live on the Homepage slider</span>
                  </label>
                </div>

                {/* MODAL ACTIONS */}
                <div className="flex justify-end gap-3 pt-4 border-t border-brand-beige/40">
                  <button
                    type="button"
                    onClick={() => setIsBannerModalOpen(false)}
                    className="px-6 py-3 rounded-xl border border-brand-beige font-semibold hover:bg-brand-ivory-light transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-8 py-3 rounded-xl font-serif font-bold uppercase tracking-wider transition-all shadow-gold flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> Save & Publish Banner
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
