"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { GenderCollectionItem, Product } from "@/types";
import { getGenderMatchedProducts } from "@/lib/homepage-matching";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface ShopByGenderSectionProps {
  genders: GenderCollectionItem[];
  products: Product[];
}

export function ShopByGenderSection({ genders, products }: ShopByGenderSectionProps) {
  const activeGenders = [...genders]
    .filter((g) => g.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  if (activeGenders.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Shop by Gender"
      className="py-10 sm:py-14 bg-brand-ivory-light border-b border-brand-beige/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Shop by Gender" />

        {/* Mobile: horizontal swipe carousel | Desktop: 3-column grid */}
        <div className="flex md:grid md:grid-cols-3 flex-nowrap overflow-x-auto md:overflow-visible no-scrollbar snap-x snap-mandatory gap-4 sm:gap-5 lg:gap-6 pb-2 md:pb-0">
          {activeGenders.map((item) => {
            const count = getGenderMatchedProducts(item, products).length;
            return (
              <Link
                key={item.id}
                href={`/products?gender=${encodeURIComponent(item.slug)}`}
                className="group relative w-[78%] xs:w-[70%] sm:w-[54%] md:w-full flex-shrink-0 snap-start aspect-[4/3.6] sm:aspect-[4/3.8] rounded-xl sm:rounded-2xl overflow-hidden bg-brand-black border border-brand-gold/45 hover:border-brand-gold shadow-sm hover:shadow-luxury transition-all duration-300"
              >
                <Image
                  src={item.image || "/images/sections/genders/unisex.jpg"}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 78vw, 33vw"
                  className="object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-105"
                />

                {/* Top-left product count pill matching reference */}
                <span className="absolute top-3.5 left-3.5 z-10 bg-black/65 backdrop-blur-sm text-white text-[11px] sm:text-xs font-medium px-3 py-1 rounded-full">
                  {count} {count === 1 ? "Perfume" : "Perfumes"}
                </span>

                {/* Bottom title overlay */}
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end justify-between">
                  <span className="font-serif text-lg sm:text-xl font-bold text-white tracking-wide">
                    {item.title}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-brand-gold-light opacity-90 group-hover:translate-x-0.5 transition-transform">
                    Explore &rarr;
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
