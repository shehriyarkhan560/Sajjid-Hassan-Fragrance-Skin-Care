"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, SlidersHorizontal, ArrowUpDown, X } from "lucide-react";
import { getAllProducts, getAllCategories, syncProductsFromServer } from "@/lib/store";
import { HomepageSectionsConfig, Product, Category } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";
import {
  getBrandMatchedProducts,
  getGenderMatchedProducts,
  getNoteMatchedProducts,
  getSeasonMatchedProducts,
  slugifyValue,
} from "@/lib/homepage-matching";

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "";
  const initialBrand = searchParams.get("brand") || "";
  const initialGender = searchParams.get("gender") || "";
  const initialNote = searchParams.get("note") || "";
  const initialSeason = searchParams.get("season") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sectionsConfig, setSectionsConfig] = useState<HomepageSectionsConfig | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState<string>(initialBrand);
  const [selectedGender, setSelectedGender] = useState<string>(initialGender);
  const [selectedNote, setSelectedNote] = useState<string>(initialNote);
  const [selectedSeason, setSelectedSeason] = useState<string>(initialSeason);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [isFilterOpenMobile, setIsFilterOpenMobile] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") || "");
    setSelectedBrand(searchParams.get("brand") || "");
    setSelectedGender(searchParams.get("gender") || "");
    setSelectedNote(searchParams.get("note") || "");
    setSelectedSeason(searchParams.get("season") || "");
  }, [searchParams]);

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    setCategories(getAllCategories());
    setIsLoadingProducts(true);
    setLoadError(null);

    Promise.all([
      syncProductsFromServer(true).then((list) =>
        setProducts(list.filter((p) => p.isActive !== false))
      ),
      fetch("/api/categories")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.categories)) {
            setCategories(data.categories);
          }
        })
        .catch(() => {}),
      fetch("/api/homepage-sections")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.config) {
            setSectionsConfig(data.config);
          }
        })
        .catch(() => {}),
    ])
      .catch((err) => {
        setLoadError(err?.message || "Could not refresh latest catalog items.");
      })
      .finally(() => {
        setIsLoadingProducts(false);
      });

    const handleUpdate = () => {
      setProducts(getAllProducts().filter((p) => p.isActive !== false));
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    return () => window.removeEventListener("sh_products_updated", handleUpdate);
  }, []);

  const brands = useMemo(() => {
    const productBrands = products.map((p) => p.brand).filter(Boolean);
    const configuredBrands = (sectionsConfig?.brands || [])
      .filter((b) => b.isActive !== false)
      .map((b) => b.name);
    return Array.from(new Set([...configuredBrands, ...productBrands]));
  }, [products, sectionsConfig]);

  const filteredProducts = useMemo(() => {
    let pool = products;

    if (selectedBrand) {
      const brandObj = sectionsConfig?.brands?.find(
        (b) =>
          b.name.toLowerCase() === selectedBrand.toLowerCase() ||
          b.slug.toLowerCase() === slugifyValue(selectedBrand)
      );
      if (brandObj) {
        pool = getBrandMatchedProducts(brandObj, pool);
      } else {
        pool = pool.filter(
          (p) => p.brand.toLowerCase() === selectedBrand.toLowerCase()
        );
      }
    }

    if (selectedGender) {
      const genderObj = sectionsConfig?.genders?.find(
        (g) =>
          g.slug.toLowerCase() === selectedGender.toLowerCase() ||
          g.title.toLowerCase() === selectedGender.toLowerCase()
      );
      pool = getGenderMatchedProducts(
        genderObj || { title: selectedGender, slug: selectedGender, productIds: [] },
        pool
      );
    }

    if (selectedNote) {
      const noteObj = sectionsConfig?.notes?.find(
        (n) =>
          n.slug.toLowerCase() === selectedNote.toLowerCase() ||
          n.name.toLowerCase() === selectedNote.toLowerCase()
      );
      pool = getNoteMatchedProducts(
        noteObj || { name: selectedNote, slug: selectedNote, productIds: [] },
        pool
      );
    }

    if (selectedSeason) {
      const seasonObj = sectionsConfig?.seasons?.find(
        (s) =>
          s.slug.toLowerCase() === selectedSeason.toLowerCase() ||
          s.name.toLowerCase() === selectedSeason.toLowerCase()
      );
      pool = getSeasonMatchedProducts(
        seasonObj || { name: selectedSeason, slug: selectedSeason, productIds: [] },
        pool
      );
    }

    return pool
      .filter((p) => {
        if (selectedCategory && p.categorySlug !== selectedCategory) return false;
        if (inStockOnly && p.stockQuantity <= 0) return false;
        if (p.price > maxPrice) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matches =
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-low") return a.price - b.price;
        if (sortBy === "price-high") return b.price - a.price;
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        return 0;
      });
  }, [
    products,
    sectionsConfig,
    selectedCategory,
    selectedBrand,
    selectedGender,
    selectedNote,
    selectedSeason,
    inStockOnly,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  const clearAllFilters = () => {
    setSelectedCategory("");
    setSelectedBrand("");
    setSelectedGender("");
    setSelectedNote("");
    setSelectedSeason("");
    setSearchQuery("");
    setInStockOnly(false);
    setMaxPrice(25000);
    setSortBy("newest");
  };

  const hasActiveFilter =
    Boolean(selectedCategory || selectedBrand || selectedGender || selectedNote || selectedSeason || inStockOnly) ||
    maxPrice < 25000;

  const activeTitle = selectedBrand
    ? selectedBrand.toUpperCase()
    : selectedGender
    ? `${selectedGender.toUpperCase()} FRAGRANCES`
    : selectedNote
    ? `${selectedNote.replace(/-/g, " ").toUpperCase()} NOTES`
    : selectedSeason
    ? `${selectedSeason.toUpperCase()} SCENTS`
    : "ALL PRODUCTS";

  const filterSidebarContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-brand-beige/40">
        <h3 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-brand-gold" /> Filter Catalog
        </h3>
        {hasActiveFilter && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-brand-gold-dark hover:underline font-semibold"
          >
            Reset
          </button>
        )}
      </div>

      {/* Filter by Gender */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-2.5">
          Gender
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {(sectionsConfig?.genders || [
            { slug: "men", title: "Men" },
            { slug: "women", title: "Women" },
            { slug: "unisex", title: "Unisex" },
          ]).map((g) => (
            <button
              key={g.slug}
              onClick={() =>
                setSelectedGender(selectedGender === g.slug ? "" : g.slug)
              }
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                selectedGender.toLowerCase() === g.slug.toLowerCase()
                  ? "bg-brand-black text-brand-gold border-brand-black font-bold"
                  : "bg-brand-ivory-light text-brand-espresso border-brand-beige/60 hover:border-brand-gold"
              }`}
            >
              {g.title}
            </button>
          ))}
        </div>
      </div>

      {/* Filter by Season */}
      <div className="pt-4 border-t border-brand-beige/40">
        <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-2.5">
          Season
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {(sectionsConfig?.seasons || [
            { slug: "autumn", name: "Autumn" },
            { slug: "summer", name: "Summer" },
            { slug: "winter", name: "Winter" },
            { slug: "spring", name: "Spring" },
          ]).map((s) => (
            <button
              key={s.slug}
              onClick={() =>
                setSelectedSeason(selectedSeason === s.slug ? "" : s.slug)
              }
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                selectedSeason.toLowerCase() === s.slug.toLowerCase()
                  ? "bg-brand-black text-brand-gold border-brand-black font-bold"
                  : "bg-brand-ivory-light text-brand-espresso border-brand-beige/60 hover:border-brand-gold"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filter by Category */}
      <div className="pt-4 border-t border-brand-beige/40">
        <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-3">
          Categories
        </h4>
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedCategory("")}
            className={`w-full text-left text-xs py-1.5 px-2 rounded-lg transition-colors ${
              !selectedCategory
                ? "bg-brand-gold/15 text-brand-gold-dark font-bold"
                : "text-brand-espresso/80 hover:bg-brand-ivory-light"
            }`}
          >
            All Categories ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.slug)}
              className={`w-full text-left text-xs py-1.5 px-2 rounded-lg transition-colors ${
                selectedCategory === c.slug
                  ? "bg-brand-gold/15 text-brand-gold-dark font-bold"
                  : "text-brand-espresso/80 hover:bg-brand-ivory-light"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filter by Brand */}
      <div className="pt-4 border-t border-brand-beige/40">
        <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-3">
          Brand
        </h4>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedBrand("")}
            className={`w-full text-left text-xs py-1 px-2 rounded-lg ${
              !selectedBrand
                ? "bg-brand-gold/15 text-brand-gold-dark font-bold"
                : "text-brand-espresso/80 hover:bg-brand-ivory-light"
            }`}
          >
            All Brands
          </button>
          {brands.map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBrand(b)}
              className={`w-full text-left text-xs py-1 px-2 rounded-lg ${
                selectedBrand.toLowerCase() === b.toLowerCase()
                  ? "bg-brand-gold/15 text-brand-gold-dark font-bold"
                  : "text-brand-espresso/80 hover:bg-brand-ivory-light"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Filter by Price Range */}
      <div className="pt-4 border-t border-brand-beige/40">
        <div className="flex justify-between items-center mb-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">
            Max Price
          </h4>
          <span className="text-xs font-bold text-brand-gold-dark">
            Rs. {maxPrice.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min="500"
          max="25000"
          step="500"
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-brand-gold cursor-pointer"
        />
      </div>

      {/* In Stock Only Toggle */}
      <div className="pt-4 border-t border-brand-beige/40">
        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-brand-black">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded border-brand-beige text-brand-gold focus:ring-brand-gold"
          />
          In Stock Items Only
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
          The Complete Collection
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">
          {activeTitle}
        </h1>
        <div className="w-16 h-0.5 bg-brand-gold mx-auto my-3" />
        <p className="text-xs sm:text-sm text-brand-espresso/70">
          Browse our full catalog of authentic imported fragrances, Yemeni bakhoor, candles, and skincare.
        </p>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilter && (
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {selectedBrand && (
            <button
              onClick={() => setSelectedBrand("")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-brand-beige px-3 py-1 rounded-full text-brand-black hover:border-brand-gold"
            >
              Brand: {selectedBrand} <X className="w-3 h-3" />
            </button>
          )}
          {selectedGender && (
            <button
              onClick={() => setSelectedGender("")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-brand-beige px-3 py-1 rounded-full text-brand-black hover:border-brand-gold"
            >
              Gender: {selectedGender} <X className="w-3 h-3" />
            </button>
          )}
          {selectedNote && (
            <button
              onClick={() => setSelectedNote("")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-brand-beige px-3 py-1 rounded-full text-brand-black hover:border-brand-gold"
            >
              Note: {selectedNote} <X className="w-3 h-3" />
            </button>
          )}
          {selectedSeason && (
            <button
              onClick={() => setSelectedSeason("")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-brand-beige px-3 py-1 rounded-full text-brand-black hover:border-brand-gold"
            >
              Season: {selectedSeason} <X className="w-3 h-3" />
            </button>
          )}
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory("")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-brand-beige px-3 py-1 rounded-full text-brand-black hover:border-brand-gold"
            >
              Category: {selectedCategory} <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* DESKTOP FILTER SIDEBAR */}
        <aside className="hidden lg:block bg-white p-6 rounded-2xl border border-brand-beige/50 shadow-sm h-fit">
          {filterSidebarContent}
        </aside>

        {/* MOBILE FILTER DRAWER */}
        {isFilterOpenMobile && (
          <div className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-sm flex justify-end">
            <div className="w-80 max-w-full bg-white h-full overflow-y-auto p-6 relative">
              <button
                onClick={() => setIsFilterOpenMobile(false)}
                className="absolute top-4 right-4 text-brand-black p-1"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
              {filterSidebarContent}
            </div>
          </div>
        )}

        {/* MAIN PRODUCT GRID CONTAINER */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white p-4 rounded-xl border border-brand-beige/50 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-brand-espresso/70">
              Showing <span className="font-bold text-brand-black">{filteredProducts.length}</span> products
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsFilterOpenMobile(true)}
                className="lg:hidden flex items-center gap-1.5 text-xs font-bold bg-brand-ivory-light border border-brand-beige px-3 py-2 rounded-lg text-brand-black"
              >
                <Filter className="w-3.5 h-3.5 text-brand-gold" /> Filter
              </button>

              <div className="flex items-center gap-2">
                <ArrowUpDown className="w-3.5 h-3.5 text-brand-gold-dark" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-xs font-semibold bg-brand-ivory-light border border-brand-beige rounded-lg px-2.5 py-1.5 text-brand-black focus:outline-none"
                >
                  <option value="newest">Sort by: Newest</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
              </div>
            </div>
          </div>

          {loadError && (
            <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-xs font-medium">
              {loadError}
            </div>
          )}

          {isLoadingProducts && filteredProducts.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-brand-beige/40 overflow-hidden animate-pulse"
                >
                  <div className="aspect-square bg-brand-ivory-light" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 w-1/3 bg-brand-beige/50 rounded" />
                    <div className="h-4 w-3/4 bg-brand-beige/60 rounded" />
                    <div className="h-3 w-1/2 bg-brand-beige/40 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-brand-beige/50">
              <p className="font-serif font-bold text-lg text-brand-black">
                {selectedNote
                  ? `No perfumes assigned to "${selectedNote.replace(/-/g, " ")}" note yet`
                  : selectedSeason
                  ? `No perfumes assigned to "${selectedSeason}" season yet`
                  : "No products found"}
              </p>
              <p className="text-xs text-brand-espresso/65 mt-1.5 mb-5 max-w-md mx-auto">
                {selectedNote || selectedSeason
                  ? "Fragrances linked to this selection in the Admin Panel will appear here automatically. Explore our full collection in the meantime."
                  : "No items match the selected filter combination. Try resetting your filters."}
              </p>
              <button
                onClick={clearAllFilters}
                className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black transition-colors font-bold text-xs uppercase px-5 py-2.5 rounded-lg"
              >
                View All Products
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AllProductsPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-10">
      <Suspense
        fallback={
          <div className="text-center py-20 text-xs text-brand-espresso/60">
            Loading products catalog...
          </div>
        }
      >
        <ProductsContent />
      </Suspense>
    </div>
  );
}
