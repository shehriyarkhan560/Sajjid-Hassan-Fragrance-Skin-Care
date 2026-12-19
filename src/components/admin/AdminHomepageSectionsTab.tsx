"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Upload,
  Save,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowUp,
  ArrowDown,
  X,
  Sparkles,
  Package,
  RefreshCw,
} from "lucide-react";
import {
  BrandShowcaseItem,
  FragranceNoteItem,
  GenderCollectionItem,
  HomepageSectionsConfig,
  Product,
  SeasonCollectionItem,
} from "@/types";
import { adminFetch, uploadAdminImages } from "@/lib/admin-fetch";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import {
  getBestSellerProducts,
  getBrandMatchedProducts,
  getGenderMatchedProducts,
  getNoteMatchedProducts,
  getSeasonMatchedProducts,
  slugifyValue,
} from "@/lib/homepage-matching";

type SectionSubTab = "brands" | "genders" | "best-sellers" | "notes" | "seasons" | "layout";

const SECTION_META_DEFAULTS: Array<{ key: string; label: string; defaultHeading: string }> = [
  { key: "categories", label: "Shop by Category", defaultHeading: "Shop by Category" },
  { key: "brands", label: "Shop by Brands", defaultHeading: "Shop by Brands" },
  { key: "genders", label: "Shop by Gender", defaultHeading: "Shop by Gender" },
  { key: "bestSellers", label: "Our Best Sellers", defaultHeading: "Our Best Sellers" },
  { key: "hairCare", label: "Hair Care", defaultHeading: "Hair Care" },
  { key: "skinCare", label: "Skin Care", defaultHeading: "Skin Care" },
  { key: "notes", label: "Shop by Notes", defaultHeading: "Shop by Notes" },
  { key: "seasons", label: "Scent by Season", defaultHeading: "Scent by Season" },
];

interface ProductPickerTarget {
  type: "brand" | "gender" | "note" | "season";
  id: string;
  label: string;
  selectedIds: string[];
}

export function AdminHomepageSectionsTab() {
  const [subTab, setSubTab] = useState<SectionSubTab>("brands");
  const [config, setConfig] = useState<HomepageSectionsConfig | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [pickerTarget, setPickerTarget] = useState<ProductPickerTarget | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [bestSellerSearch, setBestSellerSearch] = useState("");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [secRes, prodList] = await Promise.all([
        fetch("/api/homepage-sections", { cache: "no-store" }).then((r) => r.json()),
        syncProductsFromServer(true),
      ]);
      if (secRes.success && secRes.config) {
        setConfig(secRes.config);
      }
      setProducts((prodList.length > 0 ? prodList : getAllProducts()).filter((p) => p.isActive !== false));
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to load sections." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const persistConfig = async (nextConfig: HomepageSectionsConfig, message = "Saved successfully!") => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await adminFetch("/api/homepage-sections", {
        method: "POST",
        body: JSON.stringify(nextConfig),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save changes.");
      }
      setConfig(data.config);
      setStatusMsg({ type: "ok", text: message });
      window.dispatchEvent(new Event("sh_homepage_sections_updated"));
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Save failed." });
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    files: FileList | null,
    folder: string,
    key: string,
    onUrl: (url: string) => void
  ) => {
    if (!files || files.length === 0) return;
    setUploadingKey(key);
    setStatusMsg(null);
    try {
      const urls = await uploadAdminImages(files, folder);
      if (urls[0]) onUrl(urls[0]);
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Image upload failed." });
    } finally {
      setUploadingKey(null);
    }
  };

  const filteredPickerProducts = useMemo(() => {
    const q = pickerSearch.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, pickerSearch]);

  const applyPickerSelection = () => {
    if (!config || !pickerTarget) return;
    const ids = pickerTarget.selectedIds;
    let next: HomepageSectionsConfig = config;
    if (pickerTarget.type === "brand") {
      next = {
        ...config,
        brands: config.brands.map((b) => (b.id === pickerTarget.id ? { ...b, productIds: ids } : b)),
      };
    } else if (pickerTarget.type === "gender") {
      next = {
        ...config,
        genders: config.genders.map((g) => (g.id === pickerTarget.id ? { ...g, productIds: ids } : g)),
      };
    } else if (pickerTarget.type === "note") {
      next = {
        ...config,
        notes: config.notes.map((n) => (n.id === pickerTarget.id ? { ...n, productIds: ids } : n)),
      };
    } else if (pickerTarget.type === "season") {
      next = {
        ...config,
        seasons: config.seasons.map((s) => (s.id === pickerTarget.id ? { ...s, productIds: ids } : s)),
      };
    }
    setConfig(next);
    setPickerTarget(null);
  };

  if (loading || !config) {
    return (
      <div className="bg-white rounded-3xl border border-brand-beige/50 p-10 text-center text-xs text-brand-espresso/70">
        Loading Homepage Sections configuration...
      </div>
    );
  }

  const currentBestSellers = getBestSellerProducts(config, products);
  const filteredBestSellerCandidates = products.filter((p) => {
    const q = bestSellerSearch.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
  });

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-black flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-gold" /> Homepage Sections Manager
          </h2>
          <p className="text-xs text-brand-espresso/70 mt-1">
            Manage Brand showcase bottles, Gender campaigns, Best Sellers row, Fragrance Notes, and Seasonal ovals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadAll}
            className="px-3.5 py-2.5 rounded-xl border border-brand-beige text-xs font-bold text-brand-espresso hover:border-brand-gold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => persistConfig(config, "All homepage section changes saved!")}
            className="px-5 py-2.5 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save All Changes"}
          </button>
        </div>
      </div>

      {/* Feedback */}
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

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "brands", label: `Brands (${config.brands.length})` },
            { id: "genders", label: `Gender (${config.genders.length})` },
            { id: "best-sellers", label: `Best Sellers (${currentBestSellers.length})` },
            { id: "notes", label: `Fragrance Notes (${config.notes.length})` },
            { id: "seasons", label: `Seasons (${config.seasons.length})` },
            { id: "layout", label: "Headings & Visibility" },
          ] as { id: SectionSubTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              subTab === t.id
                ? "bg-brand-black text-brand-gold shadow-sm"
                : "bg-brand-ivory-light text-brand-espresso hover:bg-brand-ivory border border-brand-beige/50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── 1. BRANDS MANAGEMENT ──────────────────────────────────── */}
      {subTab === "brands" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-brand-espresso/75">
              Each brand displays its own dedicated bottle group showcase image, brand name, and calculated perfume count.
            </p>
            <button
              type="button"
              onClick={() => {
                const newBrand: BrandShowcaseItem = {
                  id: `brand-${Date.now()}`,
                  name: "New Brand",
                  slug: `new-brand-${Date.now()}`,
                  image: "/images/sections/brands/sajid-hassan.png",
                  productIds: [],
                  displayOrder: config.brands.length + 1,
                  isActive: true,
                };
                setConfig({ ...config, brands: [...config.brands, newBrand] });
              }}
              className="px-4 py-2 rounded-xl bg-brand-gold hover:bg-brand-gold-dark text-brand-black hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Brand
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.brands.map((brand, idx) => {
              const matchedCount = getBrandMatchedProducts(brand, products).length;
              return (
                <div
                  key={brand.id}
                  className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 space-y-3"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-24 h-24 rounded-xl bg-white border border-brand-beige/50 flex items-center justify-center p-2 flex-shrink-0">
                      <img
                        src={brand.image || "/images/sections/brands/sajid-hassan.png"}
                        alt={brand.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="flex-1 space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={brand.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setConfig({
                              ...config,
                              brands: config.brands.map((b) =>
                                b.id === brand.id ? { ...b, name: val, slug: slugifyValue(val) } : b
                              ),
                            });
                          }}
                          placeholder="Brand Name"
                          className="flex-1 bg-white border border-brand-beige rounded-lg px-2.5 py-1.5 font-bold text-brand-black focus:outline-none focus:border-brand-gold"
                        />
                        <input
                          type="number"
                          min={1}
                          value={brand.displayOrder}
                          onChange={(e) => {
                            const order = Number(e.target.value) || idx + 1;
                            setConfig({
                              ...config,
                              brands: config.brands.map((b) =>
                                b.id === brand.id ? { ...b, displayOrder: order } : b
                              ),
                            });
                          }}
                          className="w-14 bg-white border border-brand-beige rounded-lg px-2 py-1.5 text-center font-mono"
                          title="Display Order"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-black text-brand-gold font-bold cursor-pointer hover:bg-brand-gold hover:text-brand-black transition-colors">
                          <Upload className="w-3 h-3" />
                          <span>
                            {uploadingKey === brand.id ? "Uploading..." : "Upload Image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageUpload(e.target.files, "brands", brand.id, (url) => {
                                setConfig((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        brands: prev.brands.map((b) =>
                                          b.id === brand.id ? { ...b, image: url } : b
                                        ),
                                      }
                                    : prev
                                );
                              })
                            }
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            setPickerSearch("");
                            setPickerTarget({
                              type: "brand",
                              id: brand.id,
                              label: brand.name,
                              selectedIds: [...(brand.productIds || [])],
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-brand-beige hover:border-brand-gold font-semibold text-brand-black flex items-center gap-1"
                        >
                          <Package className="w-3 h-3 text-brand-gold-dark" />
                          Products ({matchedCount})
                        </button>

                        <label className="flex items-center gap-1 cursor-pointer select-none ml-auto">
                          <input
                            type="checkbox"
                            checked={brand.isActive !== false}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                brands: config.brands.map((b) =>
                                  b.id === brand.id ? { ...b, isActive: e.target.checked } : b
                                ),
                              })
                            }
                            className="accent-brand-gold"
                          />
                          <span>Active</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            if (!confirm(`Delete brand "${brand.name}"?`)) return;
                            setConfig({
                              ...config,
                              brands: config.brands.filter((b) => b.id !== brand.id),
                            });
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete Brand"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={brand.image}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            brands: config.brands.map((b) =>
                              b.id === brand.id ? { ...b, image: e.target.value } : b
                            ),
                          })
                        }
                        placeholder="Image URL"
                        className="w-full bg-white border border-brand-beige/70 rounded-lg px-2.5 py-1 font-mono text-[11px] text-brand-espresso/80"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 2. GENDER MANAGEMENT ──────────────────────────────────── */}
      {subTab === "genders" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {config.genders.map((g) => {
            const matchedCount = getGenderMatchedProducts(g, products).length;
            return (
              <div
                key={g.id}
                className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 space-y-3 text-xs"
              >
                <div className="relative aspect-[4/3.6] w-full rounded-xl overflow-hidden bg-brand-black">
                  <img
                    src={g.image || "/images/sections/genders/unisex.jpg"}
                    alt={g.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-black/65 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full">
                    {matchedCount} Perfumes
                  </span>
                </div>

                <div>
                  <label className="font-bold uppercase text-[10px] text-brand-espresso/70 block mb-1">
                    Card Title
                  </label>
                  <input
                    type="text"
                    value={g.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setConfig({
                        ...config,
                        genders: config.genders.map((item) =>
                          item.id === g.id ? { ...item, title: val } : item
                        ),
                      });
                    }}
                    className="w-full bg-white border border-brand-beige rounded-lg px-3 py-2 font-bold"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-brand-black text-brand-gold font-bold cursor-pointer hover:bg-brand-gold hover:text-brand-black transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingKey === g.id ? "Uploading..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e.target.files, "genders", g.id, (url) => {
                          setConfig((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  genders: prev.genders.map((item) =>
                                    item.id === g.id ? { ...item, image: url } : item
                                  ),
                                }
                              : prev
                          );
                        })
                      }
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setPickerSearch("");
                      setPickerTarget({
                        type: "gender",
                        id: g.id,
                        label: g.title,
                        selectedIds: [...(g.productIds || [])],
                      });
                    }}
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-brand-beige hover:border-brand-gold font-semibold flex items-center justify-center gap-1"
                  >
                    <Package className="w-3.5 h-3.5 text-brand-gold-dark" />
                    Products ({matchedCount})
                  </button>
                </div>

                <input
                  type="text"
                  value={g.image}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      genders: config.genders.map((item) =>
                        item.id === g.id ? { ...item, image: e.target.value } : item
                      ),
                    })
                  }
                  className="w-full bg-white border border-brand-beige/70 rounded-lg px-2.5 py-1.5 font-mono text-[11px]"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* ── 3. BEST SELLERS MANAGEMENT ────────────────────────────── */}
      {subTab === "best-sellers" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          {/* Selected & Ordered */}
          <div className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-sm text-brand-black">
                Active Best Sellers Row Order ({currentBestSellers.length})
              </h3>
              {config.bestSellerProductIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, bestSellerProductIds: [] })}
                  className="text-[11px] font-semibold text-brand-gold-dark hover:underline"
                >
                  Use Product &quot;Best Seller&quot; Flags
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {currentBestSellers.map((prod, idx) => (
                <div
                  key={prod.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-brand-beige/50"
                >
                  <img
                    src={prod.images?.[0] || "/images/products/imported-perfume.jpg"}
                    alt={prod.name}
                    className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-brand-black truncate">{prod.name}</p>
                    <p className="text-[11px] text-brand-espresso/60 truncate">
                      {prod.brand} • Rs. {prod.price.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const baseIds =
                          config.bestSellerProductIds.length > 0
                            ? [...config.bestSellerProductIds]
                            : currentBestSellers.map((p) => p.id);
                        [baseIds[idx - 1], baseIds[idx]] = [baseIds[idx], baseIds[idx - 1]];
                        setConfig({ ...config, bestSellerProductIds: baseIds });
                      }}
                      className="p-1.5 rounded-lg border border-brand-beige hover:border-brand-gold disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === currentBestSellers.length - 1}
                      onClick={() => {
                        const baseIds =
                          config.bestSellerProductIds.length > 0
                            ? [...config.bestSellerProductIds]
                            : currentBestSellers.map((p) => p.id);
                        [baseIds[idx], baseIds[idx + 1]] = [baseIds[idx + 1], baseIds[idx]];
                        setConfig({ ...config, bestSellerProductIds: baseIds });
                      }}
                      className="p-1.5 rounded-lg border border-brand-beige hover:border-brand-gold disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const baseIds =
                          config.bestSellerProductIds.length > 0
                            ? config.bestSellerProductIds
                            : currentBestSellers.map((p) => p.id);
                        setConfig({
                          ...config,
                          bestSellerProductIds: baseIds.filter((id) => id !== prod.id),
                        });
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Remove from Best Sellers row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add products */}
          <div className="p-4 rounded-2xl border border-brand-beige/60 bg-white space-y-3">
            <h3 className="font-serif font-bold text-sm text-brand-black">
              Select Products for Best Sellers Row
            </h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-brand-espresso/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bestSellerSearch}
                onChange={(e) => setBestSellerSearch(e.target.value)}
                placeholder="Search products by name or brand..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-brand-beige bg-brand-ivory-light focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
              {filteredBestSellerCandidates.map((prod) => {
                const isSelected = currentBestSellers.some((p) => p.id === prod.id);
                return (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-brand-ivory-light border border-transparent hover:border-brand-beige/50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={prod.images?.[0] || "/images/products/imported-perfume.jpg"}
                        alt={prod.name}
                        className="w-9 h-9 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-brand-black truncate">{prod.name}</p>
                        <p className="text-[10px] text-brand-espresso/60 truncate">{prod.brand}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const baseIds =
                          config.bestSellerProductIds.length > 0
                            ? [...config.bestSellerProductIds]
                            : currentBestSellers.map((p) => p.id);
                        if (isSelected) {
                          setConfig({
                            ...config,
                            bestSellerProductIds: baseIds.filter((id) => id !== prod.id),
                          });
                        } else {
                          setConfig({
                            ...config,
                            bestSellerProductIds: [...baseIds, prod.id],
                          });
                        }
                      }}
                      className={`px-3 py-1 rounded-lg font-bold text-[11px] flex-shrink-0 ${
                        isSelected
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black"
                      }`}
                    >
                      {isSelected ? "Selected" : "Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── 4. FRAGRANCE NOTES MANAGEMENT ─────────────────────────── */}
      {subTab === "notes" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-brand-espresso/75">
              Upload ingredient photos for each fragrance note and link matching perfumes.
            </p>
            <button
              type="button"
              onClick={() => {
                const newNote: FragranceNoteItem = {
                  id: `note-${Date.now()}`,
                  name: "Vanilla",
                  slug: `vanilla-${Date.now()}`,
                  image: "/images/sections/notes/sweet.png",
                  keywords: ["vanilla"],
                  productIds: [],
                  displayOrder: config.notes.length + 1,
                  isActive: true,
                };
                setConfig({ ...config, notes: [...config.notes, newNote] });
              }}
              className="px-4 py-2 rounded-xl bg-brand-gold hover:bg-brand-gold-dark text-brand-black hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Note
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.notes.map((note, idx) => {
              const matchedCount = getNoteMatchedProducts(note, products).length;
              return (
                <div
                  key={note.id}
                  className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 flex items-start gap-3.5 text-xs"
                >
                  <div className="w-20 h-20 rounded-xl bg-white border border-brand-beige/50 flex items-center justify-center p-2 flex-shrink-0">
                    <img
                      src={note.image || "/images/sections/notes/oud.png"}
                      alt={note.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={note.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setConfig({
                            ...config,
                            notes: config.notes.map((n) =>
                              n.id === note.id ? { ...n, name: val, slug: slugifyValue(val) } : n
                            ),
                          });
                        }}
                        placeholder="Note Name"
                        className="flex-1 bg-white border border-brand-beige rounded-lg px-2.5 py-1.5 font-bold"
                      />
                      <input
                        type="number"
                        min={1}
                        value={note.displayOrder}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            notes: config.notes.map((n) =>
                              n.id === note.id
                                ? { ...n, displayOrder: Number(e.target.value) || idx + 1 }
                                : n
                            ),
                          })
                        }
                        className="w-14 bg-white border border-brand-beige rounded-lg px-2 py-1.5 text-center font-mono"
                      />
                    </div>

                    <input
                      type="text"
                      value={(note.keywords || []).join(", ")}
                      onChange={(e) => {
                        const kw = e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean);
                        setConfig({
                          ...config,
                          notes: config.notes.map((n) =>
                            n.id === note.id ? { ...n, keywords: kw } : n
                          ),
                        });
                      }}
                      placeholder="Auto-match keywords (e.g. oud, agarwood)"
                      className="w-full bg-white border border-brand-beige/70 rounded-lg px-2.5 py-1 text-[11px]"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-black text-brand-gold font-bold cursor-pointer hover:bg-brand-gold hover:text-brand-black transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingKey === note.id ? "Uploading..." : "Upload Image"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e.target.files, "notes", note.id, (url) => {
                              setConfig((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      notes: prev.notes.map((n) =>
                                        n.id === note.id ? { ...n, image: url } : n
                                      ),
                                    }
                                  : prev
                              );
                            })
                          }
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setPickerSearch("");
                          setPickerTarget({
                            type: "note",
                            id: note.id,
                            label: note.name,
                            selectedIds: [...(note.productIds || [])],
                          });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-brand-beige hover:border-brand-gold font-semibold flex items-center gap-1"
                      >
                        <Package className="w-3 h-3 text-brand-gold-dark" />
                        Products ({matchedCount})
                      </button>

                      <label className="flex items-center gap-1 cursor-pointer select-none ml-auto">
                        <input
                          type="checkbox"
                          checked={note.isActive !== false}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              notes: config.notes.map((n) =>
                                n.id === note.id ? { ...n, isActive: e.target.checked } : n
                              ),
                            })
                          }
                          className="accent-brand-gold"
                        />
                        <span>Active</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm(`Delete note "${note.name}"?`)) return;
                          setConfig({
                            ...config,
                            notes: config.notes.filter((n) => n.id !== note.id),
                          });
                        }}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Delete Note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 5. SEASONS MANAGEMENT ─────────────────────────────────── */}
      {subTab === "seasons" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {config.seasons.map((season) => {
            const matchedCount = getSeasonMatchedProducts(season, products).length;
            return (
              <div
                key={season.id}
                className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 flex flex-col items-center text-center space-y-3 text-xs"
              >
                <div className="w-36 h-48 rounded-[9999px] border-[1.5px] border-dotted border-neutral-400 p-1.5 flex items-center justify-center bg-white">
                  <div className="w-full h-full rounded-[9999px] overflow-hidden">
                    <img
                      src={season.image || "/images/sections/seasons/autumn.jpg"}
                      alt={season.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={season.name}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      seasons: config.seasons.map((s) =>
                        s.id === season.id ? { ...s, name: e.target.value } : s
                      ),
                    })
                  }
                  className="w-full bg-white border border-brand-beige rounded-lg px-3 py-1.5 font-bold text-center"
                />

                <div className="w-full flex flex-col gap-2">
                  <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-brand-black text-brand-gold font-bold cursor-pointer hover:bg-brand-gold hover:text-brand-black transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingKey === season.id ? "Uploading..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e.target.files, "seasons", season.id, (url) => {
                          setConfig((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  seasons: prev.seasons.map((s) =>
                                    s.id === season.id ? { ...s, image: url } : s
                                  ),
                                }
                              : prev
                          );
                        })
                      }
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setPickerSearch("");
                      setPickerTarget({
                        type: "season",
                        id: season.id,
                        label: season.name,
                        selectedIds: [...(season.productIds || [])],
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-brand-beige hover:border-brand-gold font-semibold flex items-center justify-center gap-1"
                  >
                    <Package className="w-3.5 h-3.5 text-brand-gold-dark" />
                    Products ({matchedCount})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── SECTION HEADINGS, DESCRIPTIONS, VISIBILITY & ORDER ─────── */}
      {subTab === "layout" && (
        <div className="space-y-4">
          <p className="text-xs text-brand-espresso/75">
            Customize each homepage section&apos;s heading, optional description, visibility, and display order. Click{" "}
            <strong>Save All Changes</strong> to publish live.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SECTION_META_DEFAULTS.map((def, idx) => {
              const current = config.sectionMeta?.[def.key] || {
                key: def.key,
                heading: def.defaultHeading,
                description: "",
                isVisible: true,
                displayOrder: idx + 1,
              };
              const updateMeta = (patch: Partial<typeof current>) => {
                setConfig({
                  ...config,
                  sectionMeta: {
                    ...(config.sectionMeta || {}),
                    [def.key]: { ...current, ...patch, key: def.key },
                  },
                });
              };
              return (
                <div
                  key={def.key}
                  className={`p-4 rounded-2xl border space-y-3 ${
                    current.isVisible
                      ? "bg-brand-ivory-light/60 border-brand-beige/70"
                      : "bg-neutral-100 border-neutral-300 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-gold-dark">
                      {def.label}
                    </span>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={current.isVisible !== false}
                        onChange={(e) => updateMeta({ isVisible: e.target.checked })}
                        className="accent-brand-gold rounded"
                      />
                      <span>{current.isVisible !== false ? "Visible" : "Hidden"}</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5 text-xs">
                    <div className="col-span-3 space-y-1">
                      <label className="text-[10px] font-bold uppercase text-brand-espresso/70">Heading</label>
                      <input
                        type="text"
                        value={current.heading}
                        onChange={(e) => updateMeta({ heading: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-brand-beige bg-white focus:outline-none focus:border-brand-gold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-brand-espresso/70">Order</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={current.displayOrder}
                        onChange={(e) => updateMeta({ displayOrder: Number(e.target.value) || idx + 1 })}
                        className="w-full px-2.5 py-2 rounded-xl border border-brand-beige bg-white focus:outline-none focus:border-brand-gold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <label className="text-[10px] font-bold uppercase text-brand-espresso/70">
                      Description (Optional)
                    </label>
                    <input
                      type="text"
                      value={current.description || ""}
                      onChange={(e) => updateMeta({ description: e.target.value })}
                      placeholder="Short subtitle shown under section heading"
                      className="w-full px-3 py-2 rounded-xl border border-brand-beige bg-white focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── ASSOCIATED PRODUCTS PICKER MODAL ──────────────────────── */}
      {pickerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-xl w-full p-6 space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setPickerTarget(null)}
              className="absolute right-5 top-5 text-brand-espresso/60 hover:text-brand-black"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="font-serif font-bold text-lg text-brand-black">
                Associate Products — {pickerTarget.label}
              </h3>
              <p className="text-xs text-brand-espresso/65">
                Selected products are explicitly linked to &quot;{pickerTarget.label}&quot; in addition to any automatic attribute matches.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-brand-espresso/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-brand-beige bg-brand-ivory-light focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {filteredPickerProducts.map((prod) => {
                const checked = pickerTarget.selectedIds.includes(prod.id);
                return (
                  <label
                    key={prod.id}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer text-xs transition-colors ${
                      checked
                        ? "bg-brand-gold/10 border-brand-gold/50"
                        : "bg-white border-brand-beige/40 hover:bg-brand-ivory-light"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const nextIds = e.target.checked
                          ? [...pickerTarget.selectedIds, prod.id]
                          : pickerTarget.selectedIds.filter((id) => id !== prod.id);
                        setPickerTarget({ ...pickerTarget, selectedIds: nextIds });
                      }}
                      className="accent-brand-gold rounded"
                    />
                    <img
                      src={prod.images?.[0] || "/images/products/imported-perfume.jpg"}
                      alt={prod.name}
                      className="w-9 h-9 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-brand-black truncate">{prod.name}</p>
                      <p className="text-[11px] text-brand-espresso/60 truncate">
                        {prod.brand} • {prod.category}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-brand-beige/40 text-xs">
              <span className="font-semibold text-brand-espresso/70">
                {pickerTarget.selectedIds.length} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget(null)}
                  className="px-4 py-2 rounded-xl bg-brand-ivory-light font-bold text-brand-espresso"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={applyPickerSelection}
                  className="px-5 py-2 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-serif font-bold uppercase tracking-wider"
                >
                  Apply Selection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
