"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  Upload,
  Save,
  ArrowUp,
  ArrowDown,
  Search,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Package,
  RefreshCw,
  X,
  Sparkles,
} from "lucide-react";
import {
  HomepageCollectionConfig,
  HomepageSectionsConfig,
  Product,
} from "@/types";
import { adminFetch, uploadAdminImages } from "@/lib/admin-fetch";
import { getAllProducts, saveProduct, syncProductsFromServer } from "@/lib/store";
import { formatPrice } from "@/lib/utils";
import { slugifyValue } from "@/lib/homepage-matching";

interface AdminCollectionManagerTabProps {
  collectionType: "hair-care" | "skin-care";
  onProductsChanged?: () => void;
}

const COLLECTION_META = {
  "hair-care": {
    title: "Hair Care Collection Management",
    subtitle:
      "Add new Hair Care products, pick existing products from the database, upload images, reorder the homepage carousel, and control visibility.",
    categoryName: "Hair Care",
    categorySlug: "hair-care",
    defaultBrand: "Sajid Hassan Hair Care",
    defaultSubcategory: "Hair Serums & Oils",
    defaultImage: "/images/sections/categories/hair-care.jpg",
    configKey: "hairCare" as const,
  },
  "skin-care": {
    title: "Skin Care Collection Management",
    subtitle:
      "Add new Skin Care products, pick existing products from the database, upload images, reorder the homepage carousel, and control visibility.",
    categoryName: "Skin Care",
    categorySlug: "skin-care",
    defaultBrand: "Sajid Hassan Skin Care",
    defaultSubcategory: "Face Wash",
    defaultImage: "/images/sections/categories/skin-care.jpg",
    configKey: "skinCare" as const,
  },
};

export function AdminCollectionManagerTab({
  collectionType,
  onProductsChanged,
}: AdminCollectionManagerTabProps) {
  const meta = COLLECTION_META[collectionType];

  const [config, setConfig] = useState<HomepageSectionsConfig | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [searchExisting, setSearchExisting] = useState("");

  // Create / Edit Product Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodBrand, setProdBrand] = useState(meta.defaultBrand);
  const [prodSubcategory, setProdSubcategory] = useState(meta.defaultSubcategory);
  const [prodPrice, setProdPrice] = useState<number>(1500);
  const [prodComparePrice, setProdComparePrice] = useState<number>(1800);
  const [prodStock, setProdStock] = useState<number>(20);
  const [prodShortDesc, setProdShortDesc] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodImages, setProdImages] = useState<string[]>([meta.defaultImage]);
  const [prodIsActive, setProdIsActive] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [secRes, prodRes] = await Promise.all([
        fetch("/api/homepage-sections", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/products", { cache: "no-store" }).then((r) => r.json()),
      ]);
      if (secRes.success && secRes.config) {
        setConfig(secRes.config);
      }
      if (prodRes.success && Array.isArray(prodRes.products)) {
        setProducts(prodRes.products);
      } else {
        setProducts(getAllProducts());
      }
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to load collection." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [collectionType]);

  const collectionConfig: HomepageCollectionConfig = useMemo(() => {
    const raw = config?.[meta.configKey];
    if (raw) {
      return {
        isEnabled: raw.isEnabled !== false,
        productIds: Array.isArray(raw.productIds) ? raw.productIds : [],
      };
    }
    const defaultIds = products
      .filter((p) => p.categorySlug === meta.categorySlug && p.isActive !== false)
      .map((p) => p.id);
    return { isEnabled: true, productIds: defaultIds };
  }, [config, meta.configKey, meta.categorySlug, products]);

  const assignedProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return collectionConfig.productIds
      .map((id) => map.get(id))
      .filter((p): p is Product => Boolean(p));
  }, [collectionConfig.productIds, products]);

  const availableDatabaseProducts = useMemo(() => {
    const assignedSet = new Set(collectionConfig.productIds);
    const q = searchExisting.toLowerCase().trim();
    return products
      .filter((p) => !assignedSet.has(p.id))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aSame = a.categorySlug === meta.categorySlug ? 0 : 1;
        const bSame = b.categorySlug === meta.categorySlug ? 0 : 1;
        return aSame - bSame || a.name.localeCompare(b.name);
      });
  }, [products, collectionConfig.productIds, searchExisting, meta.categorySlug]);

  const persistCollection = async (
    nextCollection: HomepageCollectionConfig,
    notice = `${meta.categoryName} homepage collection saved!`
  ) => {
    if (!config) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const nextPayload: HomepageSectionsConfig = {
        ...config,
        [meta.configKey]: nextCollection,
      };
      const res = await adminFetch("/api/homepage-sections", {
        method: "POST",
        body: JSON.stringify(nextPayload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save collection.");
      }
      setConfig(data.config);
      setStatusMsg({ type: "ok", text: notice });
      window.dispatchEvent(new Event("sh_homepage_sections_updated"));
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to save collection." });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSectionVisible = () => {
    persistCollection(
      { ...collectionConfig, isEnabled: !collectionConfig.isEnabled },
      !collectionConfig.isEnabled
        ? `${meta.categoryName} section enabled on homepage.`
        : `${meta.categoryName} section hidden from homepage.`
    );
  };

  const handleMove = (idx: number, dir: "up" | "down") => {
    const target = dir === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= collectionConfig.productIds.length) return;
    const nextIds = [...collectionConfig.productIds];
    [nextIds[idx], nextIds[target]] = [nextIds[target], nextIds[idx]];
    persistCollection(
      { ...collectionConfig, productIds: nextIds },
      `${meta.categoryName} display order updated.`
    );
  };

  const handleRemoveFromSection = (productId: string, name: string) => {
    const nextIds = collectionConfig.productIds.filter((id) => id !== productId);
    persistCollection(
      { ...collectionConfig, productIds: nextIds },
      `Removed "${name}" from the ${meta.categoryName} homepage carousel.`
    );
  };

  const handleAddExistingProduct = (product: Product) => {
    if (collectionConfig.productIds.includes(product.id)) return;
    const nextIds = [...collectionConfig.productIds, product.id];
    persistCollection(
      { ...collectionConfig, productIds: nextIds },
      `Added "${product.name}" to ${meta.categoryName} homepage carousel.`
    );
  };

  const handleToggleProductActive = async (prod: Product) => {
    const updatedProd: Product = { ...prod, isActive: prod.isActive === false };
    try {
      const res = await adminFetch("/api/products", {
        method: "POST",
        body: JSON.stringify(updatedProd),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update product availability.");
      }
      const savedProd: Product = data.product || updatedProd;
      saveProduct(savedProd);
      await syncProductsFromServer(true);
      setProducts((prev) => prev.map((p) => (p.id === prod.id ? savedProd : p)));
      onProductsChanged?.();
      window.dispatchEvent(new Event("sh_homepage_sections_updated"));
      setStatusMsg({
        type: "ok",
        text: `"${savedProd.name}" is now ${savedProd.isActive ? "Active & Visible" : "Disabled"}.`,
      });
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to update product." });
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setProdName("");
    setProdBrand(meta.defaultBrand);
    setProdSubcategory(meta.defaultSubcategory);
    setProdPrice(1500);
    setProdComparePrice(1800);
    setProdStock(20);
    setProdShortDesc("");
    setProdDesc("");
    setProdImages([meta.defaultImage]);
    setProdIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdBrand(prod.brand || meta.defaultBrand);
    setProdSubcategory(prod.subcategory || meta.defaultSubcategory);
    setProdPrice(prod.price);
    setProdComparePrice(prod.compareAtPrice || prod.price);
    setProdStock(prod.stockQuantity ?? 10);
    setProdShortDesc(prod.shortDescription || "");
    setProdDesc(prod.description || "");
    setProdImages(
      Array.isArray(prod.images) && prod.images.length > 0 ? [...prod.images] : [meta.defaultImage]
    );
    setProdIsActive(prod.isActive !== false);
    setIsModalOpen(true);
  };

  const handleUploadModalImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const urls = await uploadAdminImages(files, "products");
      if (urls.length > 0) {
        setProdImages((prev) => {
          const cleaned = prev.filter((u) => u !== meta.defaultImage);
          return [...urls, ...cleaned];
        });
      }
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Image upload failed." });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProductModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;

    setIsSavingProduct(true);
    setStatusMsg(null);
    try {
      const priceNum = Math.max(0, Number(prodPrice) || 0);
      const compareNum = Math.max(priceNum, Number(prodComparePrice) || priceNum);
      const discountPercent =
        compareNum > priceNum
          ? Math.round(((compareNum - priceNum) / compareNum) * 100)
          : 0;

      const payload: Product = {
        ...(editingProduct || {}),
        id: editingProduct?.id || `prod-${meta.categorySlug}-${Date.now()}`,
        name: prodName.trim(),
        slug: editingProduct?.slug || `${slugifyValue(prodName)}-${Date.now().toString().slice(-4)}`,
        brand: prodBrand.trim() || meta.defaultBrand,
        category: editingProduct ? editingProduct.category : meta.categoryName,
        categorySlug: editingProduct ? editingProduct.categorySlug : meta.categorySlug,
        subcategory: prodSubcategory.trim() || meta.defaultSubcategory,
        subcategorySlug: slugifyValue(prodSubcategory || meta.defaultSubcategory),
        price: priceNum,
        compareAtPrice: compareNum > priceNum ? compareNum : undefined,
        discountPercentage: discountPercent > 0 ? discountPercent : undefined,
        stockQuantity: Math.max(0, Number(prodStock) || 0),
        shortDescription: prodShortDesc.trim() || prodName.trim(),
        description: prodDesc.trim() || prodShortDesc.trim() || prodName.trim(),
        images: prodImages.length > 0 ? prodImages : [meta.defaultImage],
        isActive: prodIsActive,
        // Never automatically mark Hair Care / Skin Care as Best Seller
        isBestSeller: editingProduct?.isBestSeller ?? false,
        displayOrder: editingProduct?.displayOrder ?? assignedProducts.length + 1,
      };

      const res = await adminFetch("/api/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.product) {
        throw new Error(data.error || "Failed to save product.");
      }

      const savedProd: Product = data.product;
      saveProduct(savedProd);
      await syncProductsFromServer(true);

      setProducts((prev) => {
        const exists = prev.some((p) => p.id === savedProd.id);
        return exists
          ? prev.map((p) => (p.id === savedProd.id ? savedProd : p))
          : [savedProd, ...prev];
      });

      if (!collectionConfig.productIds.includes(savedProd.id)) {
        await persistCollection(
          {
            ...collectionConfig,
            productIds: [...collectionConfig.productIds, savedProd.id],
          },
          `Created "${savedProd.name}" and added to ${meta.categoryName} homepage carousel!`
        );
      } else {
        setStatusMsg({ type: "ok", text: `Updated "${savedProd.name}" successfully!` });
        window.dispatchEvent(new Event("sh_homepage_sections_updated"));
      }

      onProductsChanged?.();
      setIsModalOpen(false);
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to save product." });
    } finally {
      setIsSavingProduct(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-brand-beige/50 p-10 text-center text-xs text-brand-espresso/70">
        Loading {meta.title}...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-black flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-gold" /> {meta.title}
          </h2>
          <p className="text-xs text-brand-espresso/70 mt-1 max-w-2xl">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={handleToggleSectionVisible}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border flex items-center gap-1.5 transition-colors ${
              collectionConfig.isEnabled
                ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                : "bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100"
            }`}
          >
            {collectionConfig.isEnabled ? (
              <>
                <Eye className="w-3.5 h-3.5" /> Visible on Homepage
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" /> Hidden from Homepage
              </>
            )}
          </button>

          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2.5 rounded-xl border border-brand-beige text-xs font-bold text-brand-espresso hover:border-brand-gold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add {meta.categoryName} Product
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusMsg.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Two-Column Manager: Left = Homepage Carousel Order, Right = Pick Existing Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
        {/* Left: Active Homepage Carousel Products */}
        <div className="lg:col-span-7 p-5 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-base text-brand-black">
              Homepage {meta.categoryName} Carousel ({assignedProducts.length})
            </h3>
            <span className="text-[11px] text-brand-espresso/60">
              Use arrows to set display order
            </span>
          </div>

          {assignedProducts.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-white border border-dashed border-brand-beige text-brand-espresso/60">
              No products assigned to the {meta.categoryName} carousel yet. Create a new product or pick an existing one on the right.
            </div>
          ) : (
            <div className="space-y-2.5">
              {assignedProducts.map((prod, idx) => (
                <div
                  key={prod.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-3 rounded-xl bg-white border border-brand-beige/60"
                >
                  <span className="w-6 h-6 rounded-full bg-brand-black text-brand-gold font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                    {idx + 1}
                  </span>

                  <img
                    src={prod.images?.[0] || meta.defaultImage}
                    alt={prod.name}
                    className="w-12 h-12 rounded-lg object-cover border border-brand-beige/40 flex-shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-brand-black truncate">{prod.name}</p>
                      {prod.isActive === false && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-brand-espresso/65 truncate">
                      {prod.brand} • {formatPrice(prod.price)} • Stock: {prod.stockQuantity}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      disabled={idx === 0 || saving}
                      onClick={() => handleMove(idx, "up")}
                      className="p-1.5 rounded-lg border border-brand-beige hover:border-brand-gold disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === assignedProducts.length - 1 || saving}
                      onClick={() => handleMove(idx, "down")}
                      className="p-1.5 rounded-lg border border-brand-beige hover:border-brand-gold disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleProductActive(prod)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold text-[10px] uppercase border ${
                        prod.isActive !== false
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                          : "bg-neutral-100 border-neutral-300 text-neutral-600 hover:bg-neutral-200"
                      }`}
                      title={prod.isActive !== false ? "Disable product" : "Enable product"}
                    >
                      {prod.isActive !== false ? "Enabled" : "Disabled"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(prod)}
                      className="p-1.5 rounded-lg border border-brand-beige hover:border-brand-gold text-brand-black"
                      title="Edit Product"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleRemoveFromSection(prod.id, prod.name)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title={`Remove from ${meta.categoryName} section`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Select Existing Products from Database */}
        <div className="lg:col-span-5 p-5 rounded-2xl border border-brand-beige/60 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-base text-brand-black flex items-center gap-1.5">
              <Package className="w-4 h-4 text-brand-gold-dark" /> Select Existing Products
            </h3>
            <span className="text-[11px] text-brand-espresso/60">
              {availableDatabaseProducts.length} available
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-brand-espresso/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchExisting}
              onChange={(e) => setSearchExisting(e.target.value)}
              placeholder="Search database products..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-brand-beige bg-brand-ivory-light focus:outline-none focus:border-brand-gold"
            />
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {availableDatabaseProducts.map((prod) => (
              <div
                key={prod.id}
                className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-brand-beige/50 hover:bg-brand-ivory-light/50"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={prod.images?.[0] || meta.defaultImage}
                    alt={prod.name}
                    className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border border-brand-beige/40"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-brand-black truncate">{prod.name}</p>
                    <p className="text-[10px] text-brand-espresso/60 truncate">
                      {prod.category} • {formatPrice(prod.price)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAddExistingProduct(prod)}
                  className="px-3 py-1.5 rounded-lg bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-bold text-[11px] flex-shrink-0 transition-colors"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-xl w-full p-6 sm:p-8 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute right-5 top-5 text-brand-espresso/50 hover:text-brand-black"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="font-serif font-bold text-xl text-brand-black">
                {editingProduct
                  ? `Edit ${meta.categoryName} Product`
                  : `Add New ${meta.categoryName} Product`}
              </h3>
              <p className="text-xs text-brand-espresso/65 mt-0.5">
                Saved directly to the product database and linked to the {meta.categoryName} carousel.
              </p>
            </div>

            <form onSubmit={handleSaveProductModal} className="space-y-4 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder={`e.g. ${
                    collectionType === "hair-care"
                      ? "Moroccan Argan Repair Serum (100 ML)"
                      : "24K Gold Brightening Facial Serum (50 ML)"
                  }`}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Subcategory
                  </label>
                  <input
                    type="text"
                    value={prodSubcategory}
                    onChange={(e) => setProdSubcategory(e.target.value)}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Sale Price (PKR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Original Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={prodComparePrice}
                    onChange={(e) => setProdComparePrice(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1.5">
                  Product Image *
                </label>
                <div className="flex items-center gap-3">
                  <img
                    src={prodImages[0] || meta.defaultImage}
                    alt="Product preview"
                    className="w-16 h-16 rounded-xl object-cover border border-brand-beige bg-brand-ivory-light flex-shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-bold uppercase tracking-wider cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploading ? "Uploading..." : "Upload Product Image"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleUploadModalImages(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={prodImages[0] || ""}
                      onChange={(e) => setProdImages([e.target.value, ...prodImages.slice(1)])}
                      placeholder="/images/products/..."
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  value={prodShortDesc}
                  onChange={(e) => setProdShortDesc(e.target.value)}
                  placeholder="Key ingredients and benefits..."
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Full Description
                </label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Detailed product overview and usage..."
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none font-semibold text-brand-black">
                <input
                  type="checkbox"
                  checked={prodIsActive}
                  onChange={(e) => setProdIsActive(e.target.checked)}
                  className="accent-brand-gold rounded"
                />
                <span>Product Active (Visible on Storefront)</span>
              </label>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="flex-1 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {isSavingProduct
                    ? "Saving..."
                    : editingProduct
                    ? "Save Changes"
                    : `Create ${meta.categoryName} Product`}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-3 bg-brand-ivory-light text-brand-espresso rounded-xl font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
