"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Sparkles, Filter, Gift, FlaskConical } from "lucide-react";
import { getAllProducts, getCategoryBySlug, syncProductsFromServer } from "@/lib/store";
import { ProductCard } from "@/components/product/ProductCard";
import { BundleCard } from "@/components/product/BundleCard";
import { TesterSetCard } from "@/components/product/TesterSetCard";
import { GiftBundle, HierarchicalCategory, SubcategoryConfig, TesterSet } from "@/types";
import { INITIAL_HIERARCHICAL_CATEGORIES } from "@/lib/data/hierarchical-categories";

export default function CategoryDetailsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params?.slug as string;
  const initialSub = searchParams?.get("sub") || "ALL";
  const initialView = (searchParams?.get("view") as "all" | "products" | "bundles" | "testers") || "all";

  const [activeSubFilter, setActiveSubFilter] = useState<string>(initialSub);
  const [viewMode, setViewMode] = useState<"all" | "products" | "bundles" | "testers">(initialView);
  const [hierarchicalCategories, setHierarchicalCategories] = useState<HierarchicalCategory[]>(INITIAL_HIERARCHICAL_CATEGORIES);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [categoryBundles, setCategoryBundles] = useState<GiftBundle[]>([]);
  const [testerSets, setTesterSets] = useState<TesterSet[]>([]);

  const isFragranceCategory =
    slug.toLowerCase().includes("perfume") ||
    slug.toLowerCase().includes("fragrance") ||
    slug.toLowerCase().includes("attar");

  // Fetch full category hierarchy, bundles, and tester sets from API
  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.categories)) {
          setHierarchicalCategories(data.categories);
        }
      })
      .catch(() => {});

    fetch(`/api/gift-bundles?activeOnly=true&categorySlug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.bundles)) {
          setCategoryBundles(data.bundles);
        }
      })
      .catch(() => {});

    if (isFragranceCategory) {
      fetch("/api/tester-sets?activeOnly=true", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.testerSets)) {
            let list: TesterSet[] = data.testerSets;
            if (slug.toLowerCase().includes("french")) {
              list = list.filter((t) => t.collection === "French Perfume" || t.collection === "Mixed");
            } else if (slug.toLowerCase().includes("arabic")) {
              list = list.filter((t) => t.collection === "Arabic Perfume" || t.collection === "Mixed");
            }
            setTesterSets(list);
          }
        })
        .catch(() => {});
    }
  }, [slug, isFragranceCategory]);

  // Update activeSubFilter / viewMode if query param changes
  useEffect(() => {
    const sub = searchParams?.get("sub");
    if (sub) setActiveSubFilter(sub);
    const view = searchParams?.get("view") as "all" | "products" | "bundles" | "testers" | null;
    if (view) setViewMode(view);
  }, [searchParams]);

  // Load products & listen for real-time updates
  useEffect(() => {
    setAllProducts(getAllProducts().filter((p) => p.isActive !== false));
    syncProductsFromServer(true).then((list) => setAllProducts(list.filter((p) => p.isActive !== false)));
    const handleUpdate = () => {
      setAllProducts(getAllProducts().filter((p) => p.isActive !== false));
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    return () => window.removeEventListener("sh_products_updated", handleUpdate);
  }, []);

  // Locate current category object from hierarchy or fallback
  const currentCategory = useMemo(() => {
    // 1. Check main categories
    const main = hierarchicalCategories.find((c) => c.slug === slug || c.id === slug);
    if (main) return main;

    // 2. Check if slug is a subcategory (e.g. /categories/face-wash)
    for (const c of hierarchicalCategories) {
      const sub = c.subcategories?.find((s) => s.slug === slug || s.id === slug);
      if (sub) {
        return {
          id: sub.id,
          name: sub.name,
          slug: sub.slug,
          description: sub.description || `Browse our collection of ${sub.name}.`,
          image: c.image || "/images/products/imported-perfume.jpg",
          subcategories: [],
          featured: false,
        } as unknown as HierarchicalCategory;
      }
    }

    const legacy = getCategoryBySlug(slug);
    if (legacy) {
      return {
        ...legacy,
        subcategories: [],
      } as unknown as HierarchicalCategory;
    }

    return {
      id: slug,
      name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      slug: slug,
      description: "Explore our handpicked luxury selection in this collection.",
      image: "/images/products/imported-perfume.jpg",
      subcategories: [],
    } as unknown as HierarchicalCategory;
  }, [hierarchicalCategories, slug]);

  // Find subcategories belonging to this category
  const subcategoriesList: SubcategoryConfig[] = useMemo(() => {
    const main = hierarchicalCategories.find((c) => c.slug === slug || c.id === slug);
    return main?.subcategories || [];
  }, [hierarchicalCategories, slug]);

  // Filter products by category, subcategory, and optional 3rd level product type
  const matchingProducts = useMemo(() => {
    const slugLower = slug.toLowerCase();

    return allProducts.filter((p) => {
      // 1. Check if product belongs to this category or subcategory
      let belongsToCategory =
        p.categorySlug === slugLower ||
        p.subcategorySlug === slugLower ||
        p.productTypeSlug === slugLower;

      // Handle French Perfumes
      if (
        slugLower.includes("french") &&
        (p.subcategorySlug?.includes("french") ||
          p.categorySlug?.includes("french") ||
          p.category?.toLowerCase().includes("french") ||
          p.customPerfumeType === "French Perfume")
      ) {
        belongsToCategory = true;
      }

      // Handle Arabic Perfumes
      if (
        slugLower.includes("arabic") &&
        (p.subcategorySlug?.includes("arabic") ||
          p.categorySlug?.includes("arabic") ||
          p.category?.toLowerCase().includes("arabic") ||
          p.customPerfumeType === "Arabic Perfume")
      ) {
        belongsToCategory = true;
      }

      // Handle Custom Perfumes
      if (
        slugLower.includes("custom") &&
        (p.isCustomizable ||
          p.categorySlug?.includes("custom") ||
          p.category?.toLowerCase().includes("custom") ||
          p.customPerfumeType !== undefined)
      ) {
        belongsToCategory = true;
      }

      // Handle diffusers, candles, humidifiers, attar, sprays
      if (slugLower.includes("diffuser") && (p.categorySlug?.includes("diffuser") || p.subcategorySlug?.includes("diffuser"))) belongsToCategory = true;
      if (slugLower.includes("candle") && (p.categorySlug?.includes("candle") || p.subcategorySlug?.includes("candle"))) belongsToCategory = true;
      if (slugLower.includes("humidifier") && (p.categorySlug?.includes("humidifier") || p.subcategorySlug?.includes("humidifier"))) belongsToCategory = true;
      if (slugLower.includes("attar") && (p.categorySlug?.includes("attar") || p.subcategorySlug?.includes("attar"))) belongsToCategory = true;
      if (slugLower.includes("spray") && (p.categorySlug?.includes("spray") || p.subcategorySlug?.includes("spray"))) belongsToCategory = true;
      if (slugLower.includes("bakhoor") && (p.categorySlug?.includes("bakhoor") || p.subcategorySlug?.includes("bakhoor"))) belongsToCategory = true;
      if (slugLower.includes("hair") && (p.categorySlug?.includes("hair") || p.category?.toLowerCase().includes("hair"))) belongsToCategory = true;
      if (slugLower.includes("skin") && (p.categorySlug?.includes("skin") || p.category?.toLowerCase().includes("skin"))) belongsToCategory = true;

      if (!belongsToCategory) return false;

      // 2. If subcategory filter pill is active
      if (activeSubFilter && activeSubFilter !== "ALL") {
        const filterLower = activeSubFilter.toLowerCase();
        const matchesSub =
          p.subcategorySlug === filterLower ||
          p.subcategory?.toLowerCase().includes(filterLower) ||
          p.productTypeSlug === filterLower ||
          p.productType?.toLowerCase().includes(filterLower);

        // Alias support for header links like ?sub=color, ?sub=serums, ?sub=styling, ?sub=electric, etc.
        if (filterLower === "color" && (p.subcategorySlug?.includes("color") || p.subcategory?.toLowerCase().includes("color"))) return true;
        if (filterLower === "serums" && (p.subcategorySlug?.includes("serum") || p.subcategory?.toLowerCase().includes("serum"))) return true;
        if (filterLower === "styling" && (p.subcategorySlug?.includes("styling") || p.subcategory?.toLowerCase().includes("styling"))) return true;
        if (filterLower === "electric" && (p.subcategorySlug?.includes("electric") || p.subcategory?.toLowerCase().includes("electric"))) return true;
        if (filterLower === "traditional" && (p.subcategorySlug?.includes("traditional") || p.subcategory?.toLowerCase().includes("traditional"))) return true;
        if (filterLower === "oud" && (p.subcategorySlug?.includes("oud") || p.subcategory?.toLowerCase().includes("oud"))) return true;

        if (!matchesSub) return false;
      }

      return true;
    });
  }, [allProducts, slug, activeSubFilter]);

  return (
    <div className="bg-brand-ivory min-h-screen pb-20">
      {/* Category Hero Banner (Luxury Black / Dark Espresso) */}
      <div className="relative bg-[#07070a] text-white py-16 md:py-24 overflow-hidden border-b border-brand-gold/30">
        <div className="absolute inset-0 opacity-20">
          <Image
            src={currentCategory.image || "/images/products/imported-perfume.jpg"}
            alt={currentCategory.name}
            fill
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070a] via-[#07070a]/90 to-[#07070a]/75" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-brand-gold hover:text-brand-gold-light mb-4 transition-colors font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to All Products
          </Link>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-brand-gold uppercase">
            {currentCategory.name}
          </h1>
          <div className="w-20 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="text-sm sm:text-base text-brand-ivory/80 max-w-2xl mx-auto leading-relaxed">
            {currentCategory.description}
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-8">
        {/* Interactive Subcategory Filter Pills */}
        {subcategoriesList.length > 0 && (
          <div className="bg-white p-3 rounded-2xl border border-brand-beige/50 shadow-sm space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-black flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-brand-gold" /> Filter by Subcategory:
              </span>
              {activeSubFilter !== "ALL" && (
                <button
                  onClick={() => setActiveSubFilter("ALL")}
                  className="text-[11px] font-bold text-brand-gold-dark hover:underline"
                >
                  Reset Filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 overflow-x-auto no-scrollbar pt-1">
              <button
                type="button"
                onClick={() => setActiveSubFilter("ALL")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  activeSubFilter === "ALL"
                    ? "bg-brand-black text-brand-gold shadow-sm"
                    : "bg-brand-ivory-light text-brand-espresso/70 hover:text-brand-black hover:bg-brand-beige/30"
                }`}
              >
                All ({allProducts.filter((p) => p.categorySlug === slug.toLowerCase() || p.category?.toLowerCase() === currentCategory.name.toLowerCase()).length})
              </button>

              {subcategoriesList.map((sub) => {
                const isSelected =
                  activeSubFilter === sub.slug ||
                  activeSubFilter === sub.name ||
                  (activeSubFilter === "color" && sub.slug.includes("color")) ||
                  (activeSubFilter === "serums" && sub.slug.includes("serum")) ||
                  (activeSubFilter === "styling" && sub.slug.includes("styling")) ||
                  (activeSubFilter === "electric" && sub.slug.includes("electric")) ||
                  (activeSubFilter === "traditional" && sub.slug.includes("traditional")) ||
                  (activeSubFilter === "oud" && sub.slug.includes("oud"));

                const count = allProducts.filter(
                  (p) =>
                    p.subcategorySlug === sub.slug ||
                    p.subcategory === sub.name ||
                    (p.categorySlug === sub.slug)
                ).length;

                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveSubFilter(sub.slug)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-brand-black text-brand-gold shadow-sm"
                        : "bg-brand-ivory-light text-brand-espresso/70 hover:text-brand-black hover:bg-brand-beige/30"
                    }`}
                  >
                    <span>{sub.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? "bg-brand-gold text-brand-black font-bold" : "bg-brand-beige/50 text-brand-espresso"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Logical Separation Tabs: Individual Products vs Gift Bundles vs Tester Sets */}
        {(categoryBundles.length > 0 || testerSets.length > 0) && (
          <div className="flex flex-wrap gap-2 bg-white p-2.5 rounded-2xl border border-brand-gold/30 shadow-sm text-xs">
            <button
              type="button"
              onClick={() => setViewMode("all")}
              className={`px-4 py-2 rounded-xl font-bold uppercase tracking-wider transition-all ${
                viewMode === "all" ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-brand-ivory-light"
              }`}
            >
              All ({matchingProducts.length + categoryBundles.length + testerSets.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("products")}
              className={`px-4 py-2 rounded-xl font-bold uppercase tracking-wider transition-all ${
                viewMode === "products" ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-brand-ivory-light"
              }`}
            >
              Individual Products ({matchingProducts.length})
            </button>
            {categoryBundles.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode("bundles")}
                className={`px-4 py-2 rounded-xl font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                  viewMode === "bundles" ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-brand-ivory-light"
                }`}
              >
                <Gift className="w-3.5 h-3.5" /> Gift Bundles / Sets ({categoryBundles.length})
              </button>
            )}
            {isFragranceCategory && testerSets.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode("testers")}
                className={`px-4 py-2 rounded-xl font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                  viewMode === "testers" ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-brand-ivory-light"
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" /> Perfume Tester Sets ({testerSets.length})
              </button>
            )}
          </div>
        )}

        {/* GIFT BUNDLES SECTION (Inside Relevant Existing Category) */}
        {categoryBundles.length > 0 && (viewMode === "all" || viewMode === "bundles") && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-brand-gold/30 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark block">
                  Curated Value Combos
                </span>
                <h2 className="font-serif font-bold text-xl sm:text-2xl text-brand-black flex items-center gap-2">
                  <Gift className="w-5 h-5 text-brand-gold" /> {currentCategory.name} Gift Bundles &amp; Sets
                </h2>
              </div>
              <span className="text-xs font-bold text-brand-espresso/70">{categoryBundles.length} Bundle(s)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {categoryBundles.map((bundle) => (
                <BundleCard key={bundle.id} bundle={bundle} />
              ))}
            </div>
          </section>
        )}

        {/* PERFUME TESTER SETS / TESTER BOXES (Inside Fragrances / Perfumes) */}
        {isFragranceCategory && testerSets.length > 0 && (viewMode === "all" || viewMode === "testers") && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-brand-gold/30 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark block">
                  Perfume Discovery Collection
                </span>
                <h2 className="font-serif font-bold text-xl sm:text-2xl text-brand-black flex items-center gap-2">
                  <FlaskConical className="w-5 h-5 text-brand-gold" /> Perfume Tester Sets &amp; Boxes
                </h2>
              </div>
              <span className="text-xs font-bold text-brand-espresso/70">{testerSets.length} Tester Set(s)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {testerSets.map((ts) => (
                <TesterSetCard key={ts.id} testerSet={ts} />
              ))}
            </div>
          </section>
        )}

        {/* INDIVIDUAL PRODUCTS SECTION */}
        {(viewMode === "all" || viewMode === "products") && (
          <>
            {/* Product Count & Custom Inquiry */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-brand-beige/40 gap-2">
              <p className="text-xs text-brand-espresso/70">
                Showing <span className="font-bold text-brand-black">{matchingProducts.length}</span> authentic products
                {activeSubFilter !== "ALL" && (
                  <span className="text-brand-gold-dark font-semibold"> • Filtered by {activeSubFilter}</span>
                )}
              </p>

              <Link
                href="/custom-perfume"
                className="text-xs uppercase tracking-wider font-bold text-brand-gold-dark hover:text-brand-black flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-gold" /> Need Custom Blending?
              </Link>
            </div>

            {/* Product Grid Area */}
            {matchingProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                {matchingProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : categoryBundles.length === 0 && testerSets.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-brand-beige/50 max-w-xl mx-auto space-y-4">
                <h3 className="font-serif font-bold text-lg text-brand-black">Collection Updating</h3>
                <p className="text-xs text-brand-espresso/70 max-w-md mx-auto leading-relaxed">
                  Our master artisans are preparing new batches for this collection. Browse other luxury categories or contact our fragrance concierge.
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  {activeSubFilter !== "ALL" && (
                    <button
                      onClick={() => setActiveSubFilter("ALL")}
                      className="bg-brand-ivory-light border border-brand-beige px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-brand-black hover:border-brand-gold"
                    >
                      View All {currentCategory.name}
                    </button>
                  )}
                  <Link
                    href="/products"
                    className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Browse All Products
                  </Link>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
