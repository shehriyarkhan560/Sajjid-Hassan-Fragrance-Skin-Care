"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, ArrowUpDown, Gift, FlaskConical } from "lucide-react";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { GiftBundle, Product, TesterSet } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";
import { BundleCard } from "@/components/product/BundleCard";
import { TesterSetCard } from "@/components/product/TesterSetCard";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<GiftBundle[]>([]);
  const [testerSets, setTesterSets] = useState<TesterSet[]>([]);
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    syncProductsFromServer(true).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );
    fetch("/api/gift-bundles?activeOnly=true")
      .then((r) => r.json())
      .then((d) => d.success && setBundles(d.bundles || []))
      .catch(() => {});
    fetch("/api/tester-sets?activeOnly=true")
      .then((r) => r.json())
      .then((d) => d.success && setTesterSets(d.testerSets || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return products;
    const q = query.toLowerCase().trim();
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.productType?.toLowerCase().includes(q) ||
          p.referenceNumber?.toLowerCase().includes(q) ||
          p.fragranceInspiration?.toLowerCase().includes(q) ||
          p.originalBrandReference?.toLowerCase().includes(q) ||
          p.details?.fragranceFamily?.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === "price-low") return a.price - b.price;
        if (sortBy === "price-high") return b.price - a.price;
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        return 0;
      });
  }, [products, query, sortBy]);

  const matchingBundles = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return bundles.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.items.some((it) => it.productName.toLowerCase().includes(q))
    );
  }, [bundles, query]);

  const matchingTesters = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return testerSets.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.collection.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.items.some((it) => it.productName.toLowerCase().includes(q))
    );
  }, [testerSets, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Search Input Bar */}
      <div className="max-w-2xl mx-auto mb-10">
        <div className="relative flex items-center bg-white rounded-2xl border border-brand-beige shadow-sm p-2">
          <Search className="w-5 h-5 text-brand-gold ml-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search perfumes, oud, bakhoor, skincare..."
            className="w-full bg-transparent px-3 py-2 text-sm text-brand-black focus:outline-none"
          />
        </div>
      </div>

      {/* Results Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between pb-6 mb-8 border-b border-brand-beige/40 gap-4">
        <div>
          <h1 className="font-serif font-bold text-2xl text-brand-black">
            {query ? `Search results for "${query}"` : "All Fragrances & Products"}
          </h1>
          <p className="text-xs text-brand-espresso/60 mt-1">
            Found <span className="font-bold text-brand-black">{searchResults.length}</span> matching products
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-3.5 h-3.5 text-brand-gold-dark" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-xs font-semibold bg-white border border-brand-beige rounded-lg px-3 py-2 text-brand-black focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Bundles & Tester Sets Results if any */}
      {matchingBundles.length > 0 && (
        <div className="mb-10 space-y-4">
          <h2 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
            <Gift className="w-4 h-4 text-brand-gold" /> Matching Gift Bundles ({matchingBundles.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {matchingBundles.map((b) => (
              <BundleCard key={b.id} bundle={b} />
            ))}
          </div>
        </div>
      )}

      {matchingTesters.length > 0 && (
        <div className="mb-10 space-y-4">
          <h2 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-brand-gold" /> Matching Tester Sets ({matchingTesters.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {matchingTesters.map((t) => (
              <TesterSetCard key={t.id} testerSet={t} />
            ))}
          </div>
        </div>
      )}

      {/* Products Grid */}
      {searchResults.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {searchResults.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-12 text-center border border-brand-beige/50 max-w-md mx-auto">
          <h3 className="font-serif font-bold text-lg text-brand-black">No Products Matched</h3>
          <p className="text-xs text-brand-espresso/70 mt-1 mb-6">
            We couldn&apos;t find any items matching &quot;{query}&quot;. Try searching for French perfumes, Oud, or Bakhoor.
          </p>
          <button
            onClick={() => setQuery("")}
            className="bg-brand-black text-brand-gold px-6 py-3 rounded-xl font-bold text-xs uppercase"
          >
            View All Products
          </button>
        </div>
      )}
    </div>
  );
}

export default function SearchResultsPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-12">
      <Suspense fallback={<div className="text-center py-20 text-xs text-brand-espresso/60">Searching catalog...</div>}>
        <SearchContent />
      </Suspense>
    </div>
  );
}
