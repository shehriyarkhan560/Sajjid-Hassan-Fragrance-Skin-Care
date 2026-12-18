"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";

export function CustomizePerfumeSection() {
  return (
    <section
      aria-label="Customize Your Perfume"
      className="bg-brand-black text-white border-y border-brand-gold/30 py-4 sm:py-5"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:block relative w-12 h-12 rounded-xl overflow-hidden border border-brand-gold/40 flex-shrink-0">
              <Image
                src="/images/products/custom-perfume.jpg"
                alt="Customize Your Perfume"
                fill
                sizes="48px"
                className="object-cover object-center"
              />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-brand-gold flex-shrink-0 sm:hidden" />
              <h2 className="font-serif text-base sm:text-xl md:text-2xl font-bold tracking-tight text-white truncate">
                Customize Your Perfume
              </h2>
            </div>
          </div>

          <Link
            href="/custom-perfume"
            className="inline-flex items-center justify-center gap-1.5 bg-brand-gold hover:bg-brand-gold-light text-brand-black px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl font-serif font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-200 shadow-gold whitespace-nowrap flex-shrink-0"
          >
            <span>Customize Now</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
