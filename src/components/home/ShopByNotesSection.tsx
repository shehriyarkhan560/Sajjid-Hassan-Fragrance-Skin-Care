"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FragranceNoteItem, Product } from "@/types";
import { getNoteMatchedProducts } from "@/lib/homepage-matching";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface ShopByNotesSectionProps {
  notes: FragranceNoteItem[];
  products: Product[];
  title?: string;
  description?: string;
}

export function ShopByNotesSection({
  notes,
  products,
  title = "Shop by Notes",
  description,
}: ShopByNotesSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeNotesWithCount = [...notes]
    .filter((n) => n.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
    .map((note) => ({
      note,
      count: getNoteMatchedProducts(note, products).length,
    }))
    .filter((entry) => entry.count > 0);

  if (activeNotesWithCount.length === 0) {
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
      aria-label="Shop by Notes"
      className="py-10 sm:py-14 bg-white border-b border-brand-beige/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading title={title} className={description ? "mb-2" : undefined} />
        {description && (
          <p className="text-center text-xs sm:text-sm text-brand-espresso/70 max-w-xl mx-auto mb-6">
            {description}
          </p>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label="Scroll fragrance notes left"
            className="hidden md:flex absolute -left-3 top-[46px] z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 shadow-md items-center justify-center text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-all opacity-90 hover:opacity-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={scrollRef}
            className="overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-1"
          >
            <div className="mx-auto w-max min-w-full flex flex-nowrap items-start justify-center gap-4 sm:gap-5 lg:gap-6 px-2 py-2">
              {activeNotesWithCount.map(({ note, count }) => (
                <Link
                  key={note.id}
                  href={`/products?note=${encodeURIComponent(note.slug)}`}
                  className="group w-[124px] sm:w-[144px] lg:w-[150px] flex-shrink-0 snap-start flex flex-col items-center text-center rounded-2xl bg-white border border-brand-beige/65 shadow-sm hover:shadow-md hover:border-brand-gold/55 hover:-translate-y-1 transition-all duration-300 p-3 sm:p-4"
                >
                  <div className="relative w-full h-[88px] sm:h-[100px] flex items-center justify-center mb-2.5">
                    <img
                      src={note.image || "/images/sections/notes/oud.png"}
                      alt={note.name}
                      className="max-h-full max-w-full w-auto h-auto object-contain transition-transform duration-300 group-hover:scale-105 mix-blend-multiply"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-brand-black leading-snug group-hover:text-brand-gold-dark transition-colors">
                    {note.name}
                  </span>
                  <span className="mt-1 text-[11px] sm:text-xs text-neutral-500">
                    {count} {count === 1 ? "Perfume" : "Perfumes"}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label="Scroll fragrance notes right"
            className="hidden md:flex absolute -right-3 top-[46px] z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 shadow-md items-center justify-center text-brand-black hover:border-brand-gold hover:text-brand-gold-dark transition-all opacity-90 hover:opacity-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
