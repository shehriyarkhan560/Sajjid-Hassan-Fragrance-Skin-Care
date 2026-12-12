"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Gift,
  Plus,
  Edit,
  Trash2,
  Search,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
  ToggleLeft,
  ToggleRight,
  Package,
} from "lucide-react";
import { GiftBundle, GiftBundleItem, HierarchicalCategory, Product } from "@/types";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { INITIAL_HIERARCHICAL_CATEGORIES } from "@/lib/data/hierarchical-categories";
import { adminFetch, uploadAdminImages } from "@/lib/admin-fetch";
import { formatPrice } from "@/lib/utils";

const BUNDLE_CATEGORIES = [
  { label: "Skin Care", slug: "skin-care", title: "Skin Care Gift Bundles" },
  { label: "Hair Care", slug: "hair-care", title: "Hair Care Gift Bundles" },
  { label: "Fragrances", slug: "imported-perfumes", title: "Perfume Gift Sets" },
  { label: "Bakhoor & Burners", slug: "bakhoor-and-burners", title: "Bakhoor Gift Bundles" },
  { label: "Home Fragrance", slug: "home-fragrance", title: "Home Fragrance Gift Sets" },
  { label: "French Perfumes", slug: "french-perfumes", title: "French Perfume Gift Sets" },
  { label: "Arabic Perfumes", slug: "arabic-perfumes", title: "Arabic Perfume Gift Sets" },
];

export function AdminGiftBundlesTab() {
  const [bundles, setBundles] = useState<Array<GiftBundle & { stockStatus?: any }>>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<HierarchicalCategory[]>(INITIAL_HIERARCHICAL_CATEGORIES);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBundle, setEditingBundle] = useState<GiftBundle | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Skin Care");
  const [categorySlug, setCategorySlug] = useState("skin-care");
  const [subcategory, setSubcategory] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [items, setItems] = useState<GiftBundleItem[]>([]);
  const [origCombinedPrice, setOrigCombinedPrice] = useState<number>(0);
  const [bundlePrice, setBundlePrice] = useState<number>(0);
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [stockQty, setStockQty] = useState<number>(15);
  const [isAvailable, setIsAvailable] = useState(true);
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [giftPackagingInfo, setGiftPackagingInfo] = useState("Signature Sajid Hassan Black & Gold Luxury Gift Box");
  const [giftMessage, setGiftMessage] = useState("");
  const [packagingCharge, setPackagingCharge] = useState<number>(0);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);

  // Product picker search inside modal
  const [pickerSearch, setPickerSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadBundles = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/gift-bundles", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setBundles(data.bundles || []);
      }
    } catch (e) {
      console.error("Load bundles error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setProducts(getAllProducts());
    syncProductsFromServer(true).then(setProducts);
    loadBundles();

    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.categories)) setCategories(d.categories);
      })
      .catch(() => {});
  }, []);

  const recomputePricingFromItems = (nextItems: GiftBundleItem[], keepBundlePrice?: number) => {
    const combined = nextItems.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
    setOrigCombinedPrice(combined);
    const bp = keepBundlePrice !== undefined ? keepBundlePrice : Math.round(combined * 0.9);
    setBundlePrice(bp);
    setDiscountPct(combined > bp && combined > 0 ? Math.round(((combined - bp) / combined) * 100) : 0);
  };

  const openAddBundle = (defaultCat?: string) => {
    const cat = defaultCat || (categoryFilter !== "ALL" ? categoryFilter : "Skin Care");
    const catMeta = BUNDLE_CATEGORIES.find((c) => c.label === cat || c.slug === cat);
    setEditingBundle(null);
    setName("");
    setDescription("");
    setCategory(catMeta?.label || cat);
    setCategorySlug(catMeta?.slug || cat.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    setSubcategory("Gift Bundles & Sets");
    setImages([]);
    setItems([]);
    setOrigCombinedPrice(0);
    setBundlePrice(0);
    setDiscountPct(0);
    setStockQty(15);
    setIsAvailable(true);
    setDisplayOrder(bundles.length + 1);
    setGiftPackagingInfo("Signature Sajid Hassan Black & Gold Luxury Gift Box");
    setGiftMessage("");
    setPackagingCharge(0);
    setIsFeatured(false);
    setIsBestSeller(false);
    setPickerSearch("");
    setIsModalOpen(true);
  };

  const openEditBundle = (b: GiftBundle) => {
    setEditingBundle(b);
    setName(b.name);
    setDescription(b.description || "");
    setCategory(b.category);
    setCategorySlug(b.categorySlug);
    setSubcategory(b.subcategory || "");
    setImages(b.images?.length ? [...b.images] : b.coverImage ? [b.coverImage] : []);
    setItems(b.items ? [...b.items] : []);
    setOrigCombinedPrice(b.originalCombinedPrice);
    setBundlePrice(b.bundlePrice);
    setDiscountPct(b.discountPercentage);
    setStockQty(b.stockQuantity);
    setIsAvailable(b.isAvailable);
    setDisplayOrder(b.displayOrder ?? 1);
    setGiftPackagingInfo(b.giftPackagingInfo || "");
    setGiftMessage(b.giftMessage || "");
    setPackagingCharge(b.packagingCharge ?? 0);
    setIsFeatured(Boolean(b.isFeatured));
    setIsBestSeller(Boolean(b.isBestSeller));
    setPickerSearch("");
    setIsModalOpen(true);
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls = await uploadAdminImages(files, "bundles");
      setImages((prev) => [...prev, ...urls]);
    } catch (err: any) {
      showNotice(err?.message || "Failed to upload bundle image(s).", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddProductToBundle = (p: Product) => {
    const existingIdx = items.findIndex((it) => it.productId === p.id);
    let nextItems: GiftBundleItem[];
    if (existingIdx >= 0) {
      nextItems = items.map((it, idx) =>
        idx === existingIdx ? { ...it, quantity: it.quantity + 1 } : it
      );
    } else {
      nextItems = [
        ...items,
        {
          productId: p.id,
          productSlug: p.slug,
          productName: p.name,
          productImage: p.images?.[0],
          category: p.category,
          unitPrice: p.price,
          quantity: 1,
        },
      ];
    }
    setItems(nextItems);
    recomputePricingFromItems(nextItems);
  };

  const handleItemQtyChange = (productId: string, qty: number) => {
    if (qty <= 0) {
      const next = items.filter((it) => it.productId !== productId);
      setItems(next);
      recomputePricingFromItems(next);
      return;
    }
    const next = items.map((it) => (it.productId === productId ? { ...it, quantity: qty } : it));
    setItems(next);
    recomputePricingFromItems(next);
  };

  const handleBundlePriceChange = (val: number) => {
    setBundlePrice(val);
    setDiscountPct(
      origCombinedPrice > val && origCombinedPrice > 0
        ? Math.round(((origCombinedPrice - val) / origCombinedPrice) * 100)
        : 0
    );
  };

  const handleSaveBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showNotice("Bundle name is required.", "error");
      return;
    }
    if (items.length === 0) {
      showNotice("Please select at least one existing product to include in this bundle.", "error");
      return;
    }

    try {
      const cover = images[0] || items[0]?.productImage || "/images/products/skincare-set.jpg";
      const payload: Partial<GiftBundle> = {
        id: editingBundle?.id,
        slug: editingBundle?.slug,
        name: name.trim(),
        description: description.trim(),
        category,
        categorySlug,
        subcategory: subcategory.trim() || undefined,
        coverImage: cover,
        images: images.length > 0 ? images : [cover],
        items,
        originalCombinedPrice: origCombinedPrice,
        bundlePrice,
        discountPercentage: discountPct,
        stockQuantity: stockQty,
        isAvailable,
        displayOrder,
        giftPackagingInfo: giftPackagingInfo.trim() || undefined,
        giftMessage: giftMessage.trim() || undefined,
        packagingCharge,
        isFeatured,
        isBestSeller,
      };

      const res = await adminFetch("/api/gift-bundles", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      setIsModalOpen(false);
      await loadBundles();
      showNotice(`Gift Bundle "${name.trim()}" saved!`);
    } catch (err: any) {
      showNotice(err?.message || "Failed to save gift bundle.", "error");
    }
  };

  const handleDeleteBundle = async (b: GiftBundle) => {
    if (!confirm(`Delete gift bundle "${b.name}"?`)) return;
    const res = await adminFetch(`/api/gift-bundles?id=${encodeURIComponent(b.id)}`, { method: "DELETE" });
    if (res.ok) {
      await loadBundles();
      showNotice(`Gift Bundle "${b.name}" deleted.`);
    }
  };

  const handleToggleBundleActive = async (b: GiftBundle) => {
    const res = await adminFetch("/api/gift-bundles", {
      method: "POST",
      body: JSON.stringify({ ...b, isAvailable: !b.isAvailable }),
    });
    if (res.ok) {
      await loadBundles();
      showNotice(`"${b.name}" is now ${!b.isAvailable ? "Active" : "Inactive"}.`);
    }
  };

  const filteredBundles = bundles.filter((b) => {
    if (categoryFilter !== "ALL") {
      const target = categoryFilter.toLowerCase();
      const match =
        b.category.toLowerCase() === target ||
        b.categorySlug.toLowerCase() === target ||
        b.categorySlug.toLowerCase().includes(target);
      if (!match) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.items.some((it) => it.productName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const pickerProducts = products.filter((p) => {
    if (!pickerSearch.trim()) return true;
    const q = pickerSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Category-Based Gift Sets
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black flex items-center gap-2">
            <Gift className="w-5 h-5 text-brand-gold" /> Gift Bundle Management
          </h3>
          <p className="text-xs text-brand-espresso/70 mt-1">
            Combine existing website products into category-specific Gift Bundles (Skin Care, Hair Care, Perfumes, Bakhoor, Home Fragrance). Individual product prices remain unchanged.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddBundle()}
          className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-5 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-2 self-start lg:self-auto"
        >
          <Plus className="w-4 h-4" /> Create Gift Bundle
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
              : "bg-rose-50 border-rose-300 text-rose-800"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-brand-ivory-light p-2 rounded-2xl border border-brand-beige/60 text-xs">
        <button
          type="button"
          onClick={() => setCategoryFilter("ALL")}
          className={`px-3 py-1.5 rounded-xl font-bold ${
            categoryFilter === "ALL" ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-white"
          }`}
        >
          All Bundles ({bundles.length})
        </button>
        {BUNDLE_CATEGORIES.map((c) => {
          const count = bundles.filter(
            (b) => b.category === c.label || b.categorySlug === c.slug
          ).length;
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategoryFilter(c.label)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                categoryFilter === c.label ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-white"
              }`}
            >
              {c.title} ({count})
            </button>
          );
        })}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-brand-espresso/40 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search gift bundles by bundle name, category, or included product..."
          className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-brand-gold"
        />
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-brand-espresso/60">Loading gift bundles...</div>
      ) : filteredBundles.length === 0 ? (
        <div className="py-12 text-center bg-brand-ivory-light/40 rounded-2xl border border-dashed border-brand-beige space-y-3">
          <Gift className="w-8 h-8 text-brand-gold-dark mx-auto" />
          <p className="font-serif font-bold text-base text-brand-black">No Gift Bundles Yet</p>
          <p className="text-xs text-brand-espresso/70 max-w-md mx-auto">
            Create your first gift bundle by selecting existing products from your catalog and setting a special bundle price.
          </p>
          <button
            type="button"
            onClick={() => openAddBundle()}
            className="bg-brand-black text-brand-gold px-5 py-2.5 rounded-xl text-xs font-bold uppercase"
          >
            + Create First Gift Bundle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBundles.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-brand-beige/60 overflow-hidden bg-white shadow-sm flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-brand-ivory-light">
                <Image src={b.coverImage} alt={b.name} fill className="object-cover" />
                <span className="absolute top-3 left-3 bg-brand-black text-brand-gold text-[10px] font-bold px-2.5 py-1 rounded-full">
                  {b.category}
                </span>
                {b.discountPercentage > 0 && (
                  <span className="absolute top-3 right-3 bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                    -{b.discountPercentage}% OFF
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <h4 className="font-serif font-bold text-base text-brand-black">{b.name}</h4>
                  <p className="text-xs text-brand-espresso/70 line-clamp-2">{b.description}</p>

                  <div className="pt-1 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-brand-gold-dark block">
                      Includes ({b.items.length} products):
                    </span>
                    <ul className="text-[11px] text-brand-espresso/80 space-y-0.5 max-h-24 overflow-y-auto">
                      {b.items.map((it) => (
                        <li key={it.productId} className="truncate">
                          • {it.quantity}× {it.productName}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {b.stockStatus && !b.stockStatus.canPurchase && (
                    <p className="text-[10px] text-rose-700 font-semibold bg-rose-50 px-2 py-1 rounded">
                      ⚠ {b.stockStatus.reason}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-brand-beige/40 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="font-sans font-bold text-lg text-brand-black">
                        {formatPrice(b.bundlePrice)}
                      </span>
                      {b.originalCombinedPrice > b.bundlePrice && (
                        <span className="text-xs text-brand-espresso/45 line-through ml-2">
                          {formatPrice(b.originalCombinedPrice)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-brand-espresso/70">Stock: {b.stockQuantity}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleBundleActive(b)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border ${
                        b.isAvailable
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-rose-50 text-rose-800 border-rose-200"
                      }`}
                    >
                      {b.isAvailable ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                      {b.isAvailable ? "Active" : "Inactive"}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditBundle(b)}
                        className="p-1.5 rounded-lg hover:bg-brand-ivory-light text-brand-espresso/70 hover:text-brand-gold-dark"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBundle(b)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-brand-espresso/70 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT GIFT BUNDLE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div>
                  <h3 className="font-serif font-bold text-xl text-brand-black">
                    {editingBundle ? `Edit Gift Bundle: ${editingBundle.name}` : "Create New Gift Bundle"}
                  </h3>
                  <p className="text-xs text-brand-espresso/70">
                    Select existing products from your store, set quantities, and configure special bundle pricing.
                  </p>
                </div>
                <button type="button" onClick={() => setIsModalOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveBundle} className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
                {/* Left: Bundle Info */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="font-bold uppercase block mb-1">Bundle Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Complete Skin Care Radiance Gift Set"
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>

                    <div>
                      <label className="font-bold uppercase block mb-1">Website Category *</label>
                      <select
                        value={category}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCategory(val);
                          const match =
                            categories.find((c) => c.name === val) ||
                            BUNDLE_CATEGORIES.find((c) => c.label === val);
                          setCategorySlug(
                            (match as any)?.slug || val.toLowerCase().replace(/[^a-z0-9]+/g, "-")
                          );
                        }}
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-semibold"
                      >
                        {BUNDLE_CATEGORIES.map((c) => (
                          <option key={c.slug} value={c.label}>
                            {c.label}
                          </option>
                        ))}
                        {categories
                          .filter((c) => !BUNDLE_CATEGORIES.some((bc) => bc.label === c.name))
                          .map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold uppercase block mb-1">Subcategory (Optional)</label>
                      <input
                        type="text"
                        value={subcategory}
                        onChange={(e) => setSubcategory(e.target.value)}
                        placeholder="e.g. Gift Bundles & Sets"
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="font-bold uppercase block mb-1">Bundle Description</label>
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe what makes this gift bundle special..."
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                  </div>

                  {/* Bundle Images */}
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-brand-gold/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold uppercase text-[11px]">
                        Bundle Cover & Gallery Images ({images.length})
                      </span>
                      <div>
                        <input
                          ref={fileRef}
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleUploadImages}
                        />
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          disabled={uploading}
                          className="bg-brand-black text-brand-gold px-3 py-1.5 rounded-lg font-bold flex items-center gap-1"
                        >
                          <Upload className="w-3.5 h-3.5" /> {uploading ? "Uploading..." : "Upload Bundle Images"}
                        </button>
                      </div>
                    </div>
                    {images.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {images.map((img, i) => (
                          <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-brand-gold/40">
                            <Image src={img} alt="Bundle" fill className="object-cover" />
                            {i === 0 && (
                              <span className="absolute bottom-0 inset-x-0 bg-brand-gold text-brand-black text-[8px] font-bold text-center">
                                Cover
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                              className="absolute top-0.5 right-0.5 bg-rose-600 text-white rounded-full w-4 h-4 text-[10px]"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pricing & Packaging */}
                  <div className="p-4 rounded-2xl bg-brand-ivory-light/60 border border-brand-beige/60 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Original Combined (PKR)</label>
                      <input
                        type="number"
                        min={0}
                        value={origCombinedPrice}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setOrigCombinedPrice(v);
                          setDiscountPct(v > bundlePrice && v > 0 ? Math.round(((v - bundlePrice) / v) * 100) : 0);
                        }}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Special Bundle Price *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={bundlePrice}
                        onChange={(e) => handleBundlePriceChange(Number(e.target.value))}
                        className="w-full bg-emerald-50 border border-emerald-400 rounded-xl p-2 font-bold text-emerald-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Discount %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={discountPct}
                        onChange={(e) => setDiscountPct(Number(e.target.value))}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2 font-bold text-red-700"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Bundle Stock *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={stockQty}
                        onChange={(e) => setStockQty(Number(e.target.value))}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Packaging Charge</label>
                      <input
                        type="number"
                        min={0}
                        value={packagingCharge}
                        onChange={(e) => setPackagingCharge(Number(e.target.value))}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Display Order</label>
                      <input
                        type="number"
                        value={displayOrder}
                        onChange={(e) => setDisplayOrder(Number(e.target.value))}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2"
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-3">
                      <label className="font-bold uppercase text-[10px] block mb-1">Gift Packaging Details</label>
                      <input
                        type="text"
                        value={giftPackagingInfo}
                        onChange={(e) => setGiftPackagingInfo(e.target.value)}
                        placeholder="e.g. Luxury magnetic ribbon box + tissue wrap"
                        className="w-full bg-white border border-brand-beige rounded-xl p-2"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <label className="font-bold uppercase text-[10px] block mb-1">Default Gift Card Message (Optional)</label>
                      <input
                        type="text"
                        value={giftMessage}
                        onChange={(e) => setGiftMessage(e.target.value)}
                        placeholder="Optional complimentary card note"
                        className="w-full bg-white border border-brand-beige rounded-xl p-2"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-3 flex flex-wrap gap-4 pt-1">
                      <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                        <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
                        Active & Available
                      </label>
                      <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                        <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                        Featured Bundle
                      </label>
                      <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                        <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} />
                        Best Seller
                      </label>
                    </div>
                  </div>
                </div>

                {/* Right: Product Picker & Included Items */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-4 rounded-2xl border border-brand-gold/40 bg-[#FAF8F5] space-y-3">
                    <h4 className="font-serif font-bold text-sm text-brand-black flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-brand-gold-dark" /> Select Existing Products ({items.length} added)
                    </h4>

                    {/* Included items list */}
                    {items.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {items.map((it) => (
                          <div
                            key={it.productId}
                            className="p-2.5 rounded-xl bg-white border border-brand-beige/60 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-brand-black truncate">{it.productName}</p>
                              <p className="text-[10px] text-brand-espresso/60">{formatPrice(it.unitPrice)} each</p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleItemQtyChange(it.productId, it.quantity - 1)}
                                className="w-6 h-6 rounded bg-brand-ivory-light font-bold"
                              >
                                -
                              </button>
                              <span className="w-5 text-center font-bold">{it.quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleItemQtyChange(it.productId, it.quantity + 1)}
                                className="w-6 h-6 rounded bg-brand-ivory-light font-bold"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Search catalog */}
                    <div className="relative pt-2 border-t border-brand-beige/40">
                      <Search className="w-3.5 h-3.5 text-brand-espresso/40 absolute left-3 top-5" />
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder="Search products to add..."
                        className="w-full bg-white border border-brand-beige rounded-xl pl-8 pr-3 py-2 text-xs"
                      />
                    </div>

                    <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                      {pickerProducts.slice(0, 40).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleAddProductToBundle(p)}
                          className="w-full flex items-center justify-between gap-2 p-2 rounded-xl bg-white hover:bg-brand-gold/10 border border-brand-beige/40 text-left transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-brand-black truncate">{p.name}</p>
                            <p className="text-[10px] text-brand-espresso/60">
                              {p.category} • {formatPrice(p.price)} • Stock: {p.stockQuantity}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold bg-brand-black text-brand-gold px-2 py-1 rounded-lg">
                            + Add
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl border border-brand-beige font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-7 py-2.5 rounded-xl font-serif font-bold uppercase tracking-wider"
                    >
                      Save Gift Bundle
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
