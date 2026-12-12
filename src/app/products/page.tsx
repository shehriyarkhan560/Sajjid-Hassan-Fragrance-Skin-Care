"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, SlidersHorizontal, ArrowUpDown, X } from "lucide-react";
import { getAllProducts, getAllCategories, syncProductsFromServer } from "@/lib/store";
import { Product, Category } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number>(15000);
  const [isFilterOpenMobile, setIsFilterOpenMobile] = useState<boolean>(false);

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    setCategories(getAllCategories());
    syncProductsFromServer(true).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );

    const handleUpdate = () => {
      setProducts(getAllProducts().filter((p) => p.isActive !== false));
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    return () => window.removeEventListener("sh_products_updated", handleUpdate);
  }, []);

  const brands = useMemo(() => {
    const list = Array.from(new Set(products.map((p) => p.brand))).filter(Boolean);
    return list;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategory && p.categorySlug !== selectedCategory) return false;
        if (selectedBrand && p.brand !== selectedBrand) return false;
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
        return 0; // newest
      });
  }, [products, selectedCategory, selectedBrand, inStockOnly, maxPrice, searchQuery, sortBy]);

  const clearAllFilters = () => {
    setSelectedCategory("");
    setSelectedBrand("");
    setSearchQuery("");
    setInStockOnly(false);
    setMaxPrice(15000);
    setSortBy("newest");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
          The Complete Collection
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">ALL PRODUCTS</h1>
        <div className="w-16 h-0.5 bg-brand-gold mx-auto my-3" />
        <p className="text-xs sm:text-sm text-brand-espresso/70">
          Browse our full catalog of authentic imported fragrances, Yemeni bakhoor, candles, and skincare.
        </p>
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* DESKTOP FILTER SIDEBAR */}
        <aside className="hidden lg:block space-y-6 bg-white p-6 rounded-2xl border border-brand-beige/50 shadow-sm h-fit">
          <div className="flex items-center justify-between pb-4 border-b border-brand-beige/40">
            <h3 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-gold" /> Filter Catalog
            </h3>
            {(selectedCategory || selectedBrand || inStockOnly || maxPrice < 15000) && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-brand-gold-dark hover:underline font-semibold"
              >
                Reset
              </button>
            )}
          </div>

          {/* Filter by Category */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-3">Categories</h4>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              <button
                onClick={() => setSelectedCategory("")}
                className={`w-full text-left text-xs py-1.5 px-2 rounded-lg transition-colors ${
                  !selectedCategory ? "bg-brand-gold/15 text-brand-gold-dark font-bold" : "text-brand-espresso/80 hover:bg-brand-ivory-light"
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
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black mb-3">Brand</h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              <button
                onClick={() => setSelectedBrand("")}
                className={`w-full text-left text-xs py-1 px-2 rounded-lg ${
                  !selectedBrand ? "bg-brand-gold/15 text-brand-gold-dark font-bold" : "text-brand-espresso/80 hover:bg-brand-ivory-light"
                }`}
              >
                All Brands
              </button>
              {brands.map((b) => (
                <button
                  key={b}
                  onClick={() => setSelectedBrand(b)}
                  className={`w-full text-left text-xs py-1 px-2 rounded-lg ${
                    selectedBrand === b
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
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">Max Price</h4>
              <span className="text-xs font-bold text-brand-gold-dark">Rs. {maxPrice.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="500"
              max="15000"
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
        </aside>

        {/* MAIN PRODUCT GRID CONTAINER */}
        <div className="lg:col-span-3 space-y-6">
          {/* Top Toolbar (Sort & Mobile Filter Trigger) */}
          <div className="bg-white p-4 rounded-xl border border-brand-beige/50 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-brand-espresso/70">
              Showing <span className="font-bold text-brand-black">{filteredProducts.length}</span> products
            </div>

            <div className="flex items-center gap-3">
              {/* Mobile Filter Button */}
              <button
                onClick={() => setIsFilterOpenMobile(true)}
                className="lg:hidden flex items-center gap-1.5 text-xs font-bold bg-brand-ivory-light border border-brand-beige px-3 py-2 rounded-lg text-brand-black"
              >
                <Filter className="w-3.5 h-3.5 text-brand-gold" /> Filter
              </button>

              {/* Sort Dropdown */}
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

          {/* Products Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center border border-brand-beige/50">
              <p className="font-serif font-bold text-lg text-brand-black">No products found</p>
              <p className="text-xs text-brand-espresso/60 mt-1 mb-4">
                No items match the selected filter combination. Try resetting your filters.
              </p>
              <button
                onClick={clearAllFilters}
                className="bg-brand-black text-brand-gold font-bold text-xs uppercase px-5 py-2.5 rounded-lg"
              >
                Reset Filters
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
      <Suspense fallback={<div className="text-center py-20 text-xs text-brand-espresso/60">Loading products catalog...</div>}>
        <ProductsContent />
      </Suspense>
    </div>
  );
}
