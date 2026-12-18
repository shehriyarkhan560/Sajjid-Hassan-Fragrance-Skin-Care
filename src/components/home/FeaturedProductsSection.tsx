"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Product } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";
import { getBestSellerProducts } from "@/lib/homepage-matching";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface FeaturedProductsSectionProps {
  products: Product[];
  bestSellerProductIds?: string[];
}

export function FeaturedProductsSection({
  products,
  bestSellerProductIds = [],
}: FeaturedProductsSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const displayProducts = getBestSellerProducts(
    { bestSellerProductIds },
    products
  ).slice(0, 12);

  if (displayProducts.length === 0) {
    return null;
  }

  const sectionTitle = "Our Best Sellers";

  const scrollByAmount = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const step = Math.max(280, scrollRef.current.clientWidth * 0.75);
    scrollRef.current.scrollBy({
      left: dir === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  return (
    <section
      aria-label={sectionTitle}
      className="py-10 sm:py-14 bg-brand-ivory border-b border-brand-beige/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title={sectionTitle} />

        <div className="relative">
          {displayProducts.length > 4 && (
            <>
              <button
                type="button"
                onClick={() => scrollByAmount("left")}
                aria-label="Scroll best sellers left"
                className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-brand-beige shadow-md items-center justify-center text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount("right")}
                aria-label="Scroll best sellers right"
                className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-brand-beige shadow-md items-center justify-center text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Single horizontal row only: 4 cards visible on desktop, horizontal scroll on mobile */}
          <div
            ref={scrollRef}
            className="flex flex-nowrap overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth gap-3.5 sm:gap-5 pb-2"
          >
            {displayProducts.map((product) => (
              <div
                key={product.id}
                className="w-[64%] xs:w-[56%] sm:w-[44%] md:w-[calc((100%-3*1.25rem)/4)] flex-shrink-0 snap-start"
              >
                <ProductCard product={product} compact className="h-full" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 sm:mt-8 flex justify-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap shadow-sm"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
