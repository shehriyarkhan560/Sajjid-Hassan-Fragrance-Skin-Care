"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandShowcaseItem, Product } from "@/types";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { INITIAL_PRODUCTS } from "@/lib/data/products";
import { getBrandMatchedProducts } from "@/lib/homepage-matching";

export default function AllBrandsPage() {
  const [brands, setBrands] = useState<BrandShowcaseItem[]>([]);
  const [products, setProducts] = useState<Product[]>(() =>
    INITIAL_PRODUCTS.filter((p) => p.isActive !== false)
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    syncProductsFromServer(true).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );

    fetch("/api/homepage-sections", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config?.brands) {
          setBrands(
            data.config.brands
              .filter((b: BrandShowcaseItem) => b.isActive !== false)
              .sort(
                (a: BrandShowcaseItem, b: BrandShowcaseItem) =>
                  (a.displayOrder ?? 99) - (b.displayOrder ?? 99)
              )
          );
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-espresso/70 hover:text-brand-black transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
        </div>

        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
            Curated Perfume Houses
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">
            All Fragrance Brands
          </h1>
          <div className="w-16 h-0.5 bg-brand-gold mx-auto my-3" />
          <p className="text-xs sm:text-sm text-brand-espresso/70">
            Explore our signature house collections and world-renowned fragrance brands.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-16 text-xs text-neutral-500">
            Loading brands...
          </div>
        ) : brands.length === 0 ? (
          <div className="text-center py-16 text-xs text-neutral-500">
            No brands configured yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 sm:gap-8">
            {brands.map((brand) => {
              const count = getBrandMatchedProducts(brand, products).length;
              return (
                <Link
                  key={brand.id}
                  href={`/products?brand=${encodeURIComponent(brand.name)}`}
                  className="group flex flex-col items-center text-center p-4 rounded-2xl hover:bg-brand-ivory-light transition-colors"
                >
                  <div className="relative w-full h-32 flex items-center justify-center mb-3">
                    <img
                      src={brand.image || "/images/sections/brands/sajid-hassan.png"}
                      alt={brand.name}
                      className="max-h-full max-w-full w-auto h-auto object-contain transition-transform duration-300 group-hover:scale-105 mix-blend-multiply"
                    />
                  </div>
                  <span className="text-sm font-bold text-brand-black group-hover:text-brand-gold-dark transition-colors">
                    {brand.name}
                  </span>
                  <span className="mt-1 text-xs text-neutral-500">
                    {count} {count === 1 ? "Perfume" : "Perfumes"}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
