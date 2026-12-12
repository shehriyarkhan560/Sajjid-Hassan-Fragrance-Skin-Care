"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Product } from "@/types";
import { ProductCard } from "./ProductCard";

interface ProductSliderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  products: Product[];
  viewAllLink?: string;
  viewAllText?: string;
  variant?: "light" | "dark";
  className?: string;
}

export function ProductSlider({
  title,
  subtitle,
  badge,
  products,
  viewAllLink,
  viewAllText = "View All",
  variant = "light",
  className = "",
}: ProductSliderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [products]);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const { clientWidth } = scrollRef.current;
    // Scroll roughly 80% of width for smooth browsing
    const scrollAmount = direction === "left" ? -clientWidth * 0.75 : clientWidth * 0.75;
    scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  if (!products || products.length === 0) return null;

  const isDark = variant === "dark";

  return (
    <section className={`py-12 sm:py-16 ${isDark ? "bg-[#181310] text-white" : "bg-transparent text-brand-black"} ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Title and Desktop Navigation Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-4">
          <div>
            {badge && (
              <span className={`text-[10px] sm:text-xs uppercase font-bold tracking-widest block mb-1 ${
                isDark ? "text-brand-gold" : "text-brand-gold-dark"
              }`}>
                {badge}
              </span>
            )}
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className={`text-xs sm:text-sm mt-1 max-w-xl ${isDark ? "text-brand-ivory/70" : "text-brand-espresso/70"}`}>
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            {viewAllLink && (
              <Link
                href={viewAllLink}
                className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors ${
                  isDark ? "text-brand-gold hover:text-brand-gold-light" : "text-brand-gold-dark hover:text-brand-black"
                }`}
              >
                <span>{viewAllText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            {/* Slider Arrow Controls (Desktop + Tablet) */}
            <div className="hidden sm:flex items-center gap-1.5 ml-2">
              <button
                type="button"
                onClick={() => scroll("left")}
                disabled={!canScrollLeft}
                aria-label="Previous products"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                  isDark
                    ? "bg-white/10 hover:bg-brand-gold hover:text-brand-black text-brand-ivory disabled:opacity-30 disabled:pointer-events-none"
                    : "bg-white hover:bg-brand-gold hover:text-brand-black text-brand-black border border-brand-beige/60 shadow-sm disabled:opacity-30 disabled:pointer-events-none"
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                disabled={!canScrollRight}
                aria-label="Next products"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                  isDark
                    ? "bg-white/10 hover:bg-brand-gold hover:text-brand-black text-brand-ivory disabled:opacity-30 disabled:pointer-events-none"
                    : "bg-white hover:bg-brand-gold hover:text-brand-black text-brand-black border border-brand-beige/60 shadow-sm disabled:opacity-30 disabled:pointer-events-none"
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Scrollable Product Track */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-3 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[calc(50%-6px)] min-w-[150px] sm:w-[calc(33.333%-14px)] md:w-[calc(25%-15px)] lg:w-[calc(25%-16px)] snap-start shrink-0"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Mobile Swipe Hint */}
        <div className="sm:hidden flex items-center justify-between text-[10px] text-brand-espresso/50 mt-1 px-1">
          <span>Swipe to explore more</span>
          <span>● ● ●</span>
        </div>
      </div>
    </section>
  );
}
