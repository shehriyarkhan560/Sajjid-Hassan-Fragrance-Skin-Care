"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Product, SeasonCollectionItem } from "@/types";
import { getSeasonMatchedProducts } from "@/lib/homepage-matching";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface ScentBySeasonSectionProps {
  seasons: SeasonCollectionItem[];
  products: Product[];
  title?: string;
  description?: string;
}

export function ScentBySeasonSection({
  seasons,
  products,
  title = "Scent by Season",
  description,
}: ScentBySeasonSectionProps) {
  const activeSeasons = [...seasons]
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  if (activeSeasons.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className="py-10 sm:py-14 bg-brand-ivory border-b border-brand-beige/40 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title={title} className={description ? "mb-2" : "mb-7 sm:mb-10"} />
        {description && (
          <p className="text-center text-xs sm:text-sm text-brand-espresso/70 max-w-xl mx-auto mb-7 sm:mb-10">
            {description}
          </p>
        )}

        {/* MOBILE LAYOUT (< md): Clean 2-column × 2-row grid — NO horizontal scrolling */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8 md:hidden max-w-md mx-auto">
          {activeSeasons.map((season) => {
            const count = getSeasonMatchedProducts(season, products).length;
            return (
              <Link
                key={season.id}
                href={`/products?season=${encodeURIComponent(season.slug)}`}
                className="group flex flex-col items-center text-center min-w-0"
              >
                {/* Equal-sized tall vertical oval fitting cleanly inside 2-col mobile grid */}
                <div className="w-full max-w-[152px] aspect-[5/7] rounded-[9999px] border-2 border-dotted border-neutral-400 p-1.5 flex items-center justify-center transition-all duration-300 group-hover:border-brand-gold">
                  <div className="relative w-full h-full rounded-[9999px] overflow-hidden bg-brand-ivory-light">
                    <Image
                      src={season.image || "/images/sections/seasons/autumn.jpg"}
                      alt={season.name}
                      fill
                      loading="lazy"
                      sizes="(max-width: 767px) 42vw, 200px"
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </div>

                <span className="mt-2.5 text-sm font-bold text-brand-black tracking-tight group-hover:text-brand-gold-dark transition-colors">
                  {season.name}
                </span>
                <span className="mt-0.5 text-xs text-neutral-500">
                  {count} {count === 1 ? "Item" : "Items"}
                </span>
              </Link>
            );
          })}
        </div>

        {/* DESKTOP & LAPTOP LAYOUT (>= md): Preserve existing horizontal scrolling row */}
        <div className="hidden md:block overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2">
          <div className="mx-auto w-max min-w-full flex flex-nowrap items-start justify-center gap-8 lg:gap-11 px-2">
            {activeSeasons.map((season) => {
              const count = getSeasonMatchedProducts(season, products).length;
              return (
                <Link
                  key={season.id}
                  href={`/products?season=${encodeURIComponent(season.slug)}`}
                  className="group flex-shrink-0 snap-start flex flex-col items-center text-center"
                >
                  {/* Tall vertical oval with thin dotted outer border and inner gap */}
                  <div className="w-[192px] h-[268px] rounded-[9999px] border-2 border-dotted border-neutral-400 p-2.5 flex items-center justify-center transition-all duration-300 group-hover:border-brand-gold">
                    <div className="relative w-full h-full rounded-[9999px] overflow-hidden bg-brand-ivory-light">
                      <Image
                        src={season.image || "/images/sections/seasons/autumn.jpg"}
                        alt={season.name}
                        fill
                        loading="lazy"
                        sizes="200px"
                        className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  </div>

                  <span className="mt-3.5 text-base font-bold text-brand-black tracking-tight group-hover:text-brand-gold-dark transition-colors">
                    {season.name}
                  </span>
                  <span className="mt-0.5 text-xs text-neutral-500">
                    {count} {count === 1 ? "Item" : "Items"}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
