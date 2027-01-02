"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Category } from "@/types";

interface ShopByCategoriesSectionProps {
  categories?: Category[];
}

export function ShopByCategoriesSection({ categories = [] }: ShopByCategoriesSectionProps) {
  const activeCategories = [...categories]
    .filter((c) => c.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  if (activeCategories.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Shop by Category"
      className="py-8 sm:py-11 bg-brand-ivory border-b border-brand-beige/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-8 text-center">
          <h2 className="font-sans text-xs sm:text-sm font-medium uppercase tracking-[0.24em] text-brand-espresso/80">
            SHOP BY CATEGORY
          </h2>
          <div aria-hidden="true" className="w-10 h-0.5 bg-brand-gold/85 mx-auto mt-2 rounded-full" />
        </div>

        <div className="overflow-x-auto no-scrollbar pb-2">
          <div className="mx-auto w-max min-w-full flex flex-nowrap items-start justify-center gap-5 sm:gap-7 px-1">
            {activeCategories.map((cat) => {
              const href = cat.customLink?.trim() || `/categories/${cat.slug}`;
              return (
                <Link
                  key={cat.id || cat.slug}
                  href={href}
                  className="group w-[90px] sm:w-[116px] flex-shrink-0 flex flex-col items-center text-center"
                >
                  {/* Single clean circular outline with thin gold ring, soft shadow & zoom */}
                  <div className="relative w-[88px] h-[88px] sm:w-[114px] sm:h-[114px] rounded-full border border-brand-gold/55 ring-1 ring-brand-gold/20 bg-[#F6F5F1] overflow-hidden shadow-md transition-all duration-300 group-hover:border-brand-gold group-hover:ring-brand-gold/45 group-hover:shadow-gold group-active:scale-95">
                    <Image
                      src={cat.image || "/images/products/french-perfume-1.jpg"}
                      alt={cat.name}
                      fill
                      sizes="120px"
                      className="object-cover object-center scale-[1.12] transition-transform duration-500 group-hover:scale-[1.2] group-active:scale-[1.2]"
                    />
                  </div>

                  <span className="mt-2.5 text-xs sm:text-[13px] font-bold text-brand-black leading-snug tracking-tight group-hover:text-brand-gold-dark transition-colors">
                    {cat.name}
                  </span>

                  {cat.badge && cat.badge.trim() && (
                    <span
                      style={cat.badgeColor ? { backgroundColor: cat.badgeColor } : undefined}
                      className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wider leading-tight"
                    >
                      {cat.badge.trim()}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
