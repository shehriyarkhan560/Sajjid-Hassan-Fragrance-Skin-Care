"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, Check, ArrowRight } from "lucide-react";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";

interface CustomizedPerfumeCardProps {
  product: Product;
  isSelected?: boolean;
  onCustomize?: (product: Product) => void;
  className?: string;
}

export function CustomizedPerfumeCard({
  product,
  isSelected = false,
  onCustomize,
  className = "",
}: CustomizedPerfumeCardProps) {
  // Determine prices and discount
  const originalPrice = product.compareAtPrice || Math.round(product.price * 1.25);
  const discountedPrice = product.price;
  const discountPercent =
    product.discountPercentage ||
    (originalPrice > discountedPrice
      ? Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
      : null);

  const isInStock = product.stockQuantity > 0;
  const fragranceType =
    product.customPerfumeType ||
    (product.category.toLowerCase().includes("french") || product.name.toLowerCase().includes("french") || product.brand.toLowerCase().includes("french")
      ? "French Perfume"
      : "Arabic Perfume");

  const primaryImage = product.images?.[0] || "/images/products/imported-perfume.jpg";

  const handleCustomizeClick = (e: React.MouseEvent) => {
    if (onCustomize) {
      e.preventDefault();
      onCustomize(product);
    }
  };

  return (
    <div
      className={`group relative flex flex-col bg-white rounded-xl sm:rounded-2xl border transition-all duration-300 overflow-hidden shadow-sm hover:shadow-xl ${
        isSelected
          ? "border-brand-gold ring-2 ring-brand-gold/50 shadow-gold"
          : "border-brand-beige/60 hover:border-brand-gold/60"
      } ${className}`}
    >
      {/* 1. TOP: Product Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-brand-ivory-light/60">
        <Image
          src={primaryImage}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />

        {/* Selected Active Indicator Badge */}
        {isSelected && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-20 flex items-center gap-1 bg-brand-gold text-brand-black px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold shadow-md">
            <Check className="w-3 h-3 stroke-[3]" /> <span className="hidden sm:inline">Selected Formula</span><span className="sm:hidden">Selected</span>
          </div>
        )}

        {/* Badges on Top Left */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex flex-col gap-1">
          {discountPercent && discountPercent > 0 && (
            <span className="inline-flex items-center gap-1 bg-red-600 text-white text-[9px] sm:text-[11px] font-bold tracking-wider uppercase px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full shadow-sm">
              -{discountPercent}%
            </span>
          )}
          <span className="inline-flex items-center gap-1 bg-brand-black/90 backdrop-blur-sm text-brand-gold text-[8px] sm:text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full border border-brand-gold/30">
            <Sparkles className="w-2 h-2 sm:w-2.5 sm:h-2.5" /> {fragranceType}
          </span>
        </div>

        {/* Availability Badge Overlay */}
        <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-10">
          <span
            className={`text-[8px] sm:text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full shadow-sm backdrop-blur-md ${
              isInStock
                ? "bg-emerald-950/85 text-emerald-300 border border-emerald-500/40"
                : "bg-rose-950/85 text-rose-300 border border-rose-500/40"
            }`}
          >
            {isInStock ? "● In Stock" : "Out of Stock"}
          </span>
        </div>
      </div>

      {/* 2. BODY: Perfume Name & Information */}
      <div className="flex flex-col flex-1 p-3 sm:p-5">
        {/* Brand */}
        <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-brand-gold-dark mb-0.5 sm:mb-1 truncate">
          {product.brand || "Sajid Hassan Bespoke"}
        </div>

        {/* Product Name */}
        <h3 className="font-serif font-bold text-xs sm:text-base text-brand-black group-hover:text-brand-gold-dark transition-colors line-clamp-1 mb-1 sm:mb-1.5">
          {product.name}
        </h3>

        {/* Short Product Description (Desktop only) */}
        <p className="hidden sm:block text-xs text-brand-espresso/70 line-clamp-2 leading-relaxed mb-3 font-sans">
          {product.shortDescription || product.description}
        </p>

        {/* Pricing Area: Original Price (strikethrough) + Final Discounted Price */}
        <div className="mt-auto pt-2 sm:pt-3 border-t border-brand-beige/40 mb-2 sm:mb-4">
          <div className="text-[9px] sm:text-[11px] text-brand-espresso/60 uppercase font-semibold">Special Price:</div>
          <div className="flex items-baseline gap-1.5 sm:gap-2.5 mt-0.5">
            <span className="font-sans font-bold text-sm sm:text-xl text-brand-black">
              {formatPrice(discountedPrice)}
            </span>
            {originalPrice > discountedPrice && (
              <span className="text-[10px] sm:text-xs text-brand-espresso/45 line-through">
                {formatPrice(originalPrice)}
              </span>
            )}
          </div>
        </div>

        {/* 3. BOTTOM: Customize Now Button */}
        {onCustomize ? (
          <button
            type="button"
            onClick={handleCustomizeClick}
            disabled={!isInStock}
            className={`w-full py-2 sm:py-3 px-2 sm:px-4 rounded-lg sm:rounded-xl font-serif font-bold text-[10px] sm:text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1 sm:gap-2 shadow-sm ${
              isSelected
                ? "bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black"
                : "bg-brand-gold text-brand-black hover:bg-brand-gold-light hover:scale-[1.02] shadow-gold"
            } ${!isInStock ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>{isSelected ? "Selected" : "Customize Now"}</span>
          </button>
        ) : (
          <Link
            href={`/custom-perfume?perfume=${product.slug}&type=${encodeURIComponent(fragranceType)}`}
            className="w-full py-2 sm:py-3 px-2 sm:px-4 rounded-lg sm:rounded-xl font-serif font-bold text-[10px] sm:text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-1 sm:gap-2 bg-brand-gold text-brand-black hover:bg-brand-gold-light hover:scale-[1.02] shadow-gold"
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>Customize Now</span>
          </Link>
        )}
      </div>
    </div>
  );
}
