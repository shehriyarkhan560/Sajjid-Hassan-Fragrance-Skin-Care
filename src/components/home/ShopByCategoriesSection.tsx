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
        <h2 className="text-center font-sans text-xs sm:text-sm font-medium uppercase tracking-[0.24em] text-brand-espresso/80 mb-6 sm:mb-8">
          SHOP BY CATEGORY
        </h2>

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
                  {/* Single clean circular outline with enlarged prominent image inside */}
                  <div className="relative w-[88px] h-[88px] sm:w-[114px] sm:h-[114px] rounded-full border border-neutral-300/85 bg-[#F6F5F1] overflow-hidden shadow-sm transition-all duration-300 group-hover:border-brand-gold">
                    <Image
                      src={cat.image || "/images/products/french-perfume-1.jpg"}
                      alt={cat.name}
                      fill
                      sizes="120px"
                      className="object-cover object-center scale-[1.12] transition-transform duration-500 group-hover:scale-[1.18]"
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
