"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BrandShowcaseItem, Product } from "@/types";
import { getBrandMatchedProducts } from "@/lib/homepage-matching";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface ShopByBrandsSectionProps {
  brands: BrandShowcaseItem[];
  products: Product[];
}

export function ShopByBrandsSection({ brands, products }: ShopByBrandsSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeBrands = [...brands]
    .filter((b) => b.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  if (activeBrands.length === 0) {
    return null;
  }

  const scrollByAmount = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const step = Math.max(280, scrollRef.current.clientWidth * 0.7);
    scrollRef.current.scrollBy({
      left: dir === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  return (
    <section
      aria-label="Shop by Brands"
      className="py-10 sm:py-14 bg-white border-b border-brand-beige/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Shop by Brands" />

        <div className="relative group/carousel">
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label="Scroll brands left"
            className="hidden md:flex absolute -left-3 top-[52px] z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 shadow-md items-center justify-center text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-all opacity-90 hover:opacity-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={scrollRef}
            className="overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-1"
          >
            <div className="mx-auto w-max min-w-full flex flex-nowrap items-start justify-center gap-4 sm:gap-5 lg:gap-6 px-2 py-2">
              {activeBrands.map((brand) => {
                const count = getBrandMatchedProducts(brand, products).length;
                return (
                  <Link
                    key={brand.id}
                    href={`/products?brand=${encodeURIComponent(brand.name)}`}
                    className="group w-[132px] sm:w-[148px] lg:w-[154px] flex-shrink-0 snap-start flex flex-col items-center text-center rounded-2xl bg-white border border-brand-beige/65 shadow-sm hover:shadow-md hover:border-brand-gold/55 hover:-translate-y-1 transition-all duration-300 p-3 sm:p-4"
                  >
                    <div className="relative w-full h-[96px] sm:h-[110px] flex items-center justify-center mb-2.5">
                      <img
                        src={brand.image || "/images/sections/brands/sajid-hassan.png"}
                        alt={`${brand.name} perfumes`}
                        className="max-h-full max-w-full w-auto h-auto object-contain transition-transform duration-300 group-hover:scale-105 mix-blend-multiply"
                        loading="lazy"
                      />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-brand-black leading-snug group-hover:text-brand-gold-dark transition-colors">
                      {brand.name}
                    </span>
                    <span className="mt-1 text-[11px] sm:text-xs text-neutral-500">
                      {count} {count === 1 ? "Perfume" : "Perfumes"}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label="Scroll brands right"
            className="hidden md:flex absolute -right-3 top-[52px] z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 shadow-md items-center justify-center text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-all opacity-90 hover:opacity-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-7 sm:mt-9 flex justify-center">
          <Link
            href="/brands"
            className="inline-flex items-center justify-center bg-brand-black hover:bg-brand-gold text-white hover:text-brand-black px-7 py-3 rounded-md font-semibold text-xs sm:text-sm tracking-wide transition-colors duration-200 shadow-sm"
          >
            View All Brands
          </Link>
        </div>
      </div>
    </section>
  );
}
