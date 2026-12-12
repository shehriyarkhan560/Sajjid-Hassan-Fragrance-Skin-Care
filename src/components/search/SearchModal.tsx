"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, X, ArrowRight, Sparkles } from "lucide-react";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (isOpen) {
      setAllProducts(getAllProducts().filter((p) => p.isActive !== false));
      syncProductsFromServer(true).then((list) =>
        setAllProducts(list.filter((p) => p.isActive !== false))
      );
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const q = query.toLowerCase().trim();
    const filtered = allProducts.filter(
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
    );

    setResults(filtered.slice(0, 6));
  }, [query, allProducts]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 bg-brand-black/80 backdrop-blur-md transition-opacity" />

      {/* Modal Dialog */}
      <div className="relative min-h-screen flex items-start justify-center p-4 sm:p-6 md:p-20">
        <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-brand-gold/30">
          {/* Input Header */}
          <div className="p-4 sm:p-6 bg-brand-black flex items-center gap-3 border-b border-brand-gold/20">
            <Search className="w-5 h-5 text-brand-gold flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search French perfumes, Arabic attar, Bakhoor, skincare..."
              autoFocus
              className="flex-1 bg-transparent text-white placeholder-brand-ivory/50 text-base focus:outline-none"
            />
            {query && (
              <button onClick={() => setQuery("")} className="text-brand-ivory/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="text-xs uppercase tracking-wider text-brand-gold hover:text-white ml-2 px-2 py-1 border border-brand-gold/40 rounded"
            >
              ESC
            </button>
          </div>

          {/* Results Container */}
          <div className="p-4 sm:p-6 max-h-[60vh] overflow-y-auto bg-brand-ivory-light/30">
            {query.trim() === "" ? (
              <div>
                <p className="text-xs uppercase tracking-wider font-bold text-brand-espresso/60 mb-3">
                  Trending Collections
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Bakhoor & Burners", href: "/categories/bakhoor-and-burners" },
                    { label: "French Perfumes", href: "/categories/french-perfumes" },
                    { label: "Arabic Attar & Oils", href: "/categories/perfume-oils-and-attar" },
                    { label: "Customized Perfumes", href: "/custom-perfume" },
                    { label: "Skin Brightening Soaps", href: "/categories/skin-care" },
                    { label: "Herbal Hair Color", href: "/categories/hair-care" },
                  ].map((cat) => (
                    <Link
                      key={cat.label}
                      href={cat.href}
                      onClick={onClose}
                      className="text-xs bg-white border border-brand-beige px-3 py-2 rounded-lg text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-colors"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : results.length > 0 ? (
              <div className="divide-y divide-brand-beige/40">
                <p className="text-xs text-brand-espresso/60 mb-3">Found {results.length} results</p>
                {results.map((product) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-4 py-3 group hover:bg-white/80 p-2 rounded-xl transition-colors"
                  >
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-white border border-brand-beige/50 flex-shrink-0">
                      <Image
                        src={product.images?.[0] || "/images/products/imported-perfume.jpg"}
                        alt={product.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] uppercase font-bold text-brand-gold-dark tracking-wider">
                        {product.brand}
                      </span>
                      <h4 className="font-serif font-bold text-sm text-brand-black truncate group-hover:text-brand-gold-dark transition-colors">
                        {product.name}
                      </h4>
                      <p className="text-xs text-brand-espresso/60 truncate">{product.category}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-sans font-bold text-sm text-brand-black">
                        {formatPrice(product.price)}
                      </span>
                      <div className="text-[10px] text-emerald-700 font-semibold flex items-center justify-end gap-1">
                        <Sparkles className="w-2.5 h-2.5" /> In Stock
                      </div>
                    </div>
                  </Link>
                ))}
                <div className="pt-4 text-center">
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-gold-dark hover:underline"
                  >
                    View all matching products <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm font-serif font-bold text-brand-black">No products matched &quot;{query}&quot;</p>
                <p className="text-xs text-brand-espresso/60 mt-1">
                  Try searching for keywords like &quot;Oud&quot;, &quot;French&quot;, &quot;Bakhoor&quot;, or &quot;Soap&quot;.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
