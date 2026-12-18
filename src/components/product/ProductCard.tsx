"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, MessageCircle, Sparkles, Star } from "lucide-react";
import { Product } from "@/types";
import { formatPrice, createWhatsAppChatUrl, generateProductInquiryMessage } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { getProductRatingSummary } from "@/lib/store";

interface ProductCardProps {
  product: Product;
  className?: string;
  compact?: boolean;
}

export function ProductCard({ product, className = "", compact = false }: ProductCardProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const isWishlisted = isInWishlist(product.id);

  const [rating, setRating] = useState<{ average: number; count: number } | null>(null);

  useEffect(() => {
    const summary = getProductRatingSummary(product.id);
    if (summary && summary.count > 0) {
      setRating({ average: summary.average, count: summary.count });
    } else if (product.rating && product.rating.count > 0) {
      setRating(product.rating);
    }
  }, [product.id, product.rating]);

  const discountPercent =
    product.discountPercentage !== undefined && product.discountPercentage > 0
      ? product.discountPercentage
      : product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  const compareAtPrice =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? product.compareAtPrice
      : discountPercent && discountPercent > 0
      ? Math.round(product.price / (1 - discountPercent / 100))
      : undefined;

  const handleWhatsAppInquiry = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const message = generateProductInquiryMessage(product);
    window.open(createWhatsAppChatUrl(message), "_blank");
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const primaryImage = product.images?.[0] || "/images/products/imported-perfume.jpg";

  return (
    <div
      className={`group relative flex flex-col bg-brand-ivory-card border border-brand-beige/40 rounded-xl sm:rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-luxury hover:border-brand-gold/60 ${className}`}
    >
      {/* 1. Product Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-brand-ivory-light/60">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        {/* Badges on Top Left */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-col gap-1 z-10">
          {product.isBestSeller && (
            <span className="inline-flex items-center gap-1 bg-brand-black text-brand-gold-light text-[8px] sm:text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full shadow-sm">
              <Sparkles className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-brand-gold" /> Best Seller
            </span>
          )}
          {!compact && product.isNewArrival && (
            <span className="inline-block bg-brand-gold text-brand-black text-[8px] sm:text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full shadow-sm">
              New
            </span>
          )}
          {!compact && discountPercent && (
            <span className="inline-block bg-red-700 text-white text-[8px] sm:text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full shadow-sm">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistToggle}
          title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10 !min-h-0 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-brand-black/70 hover:text-red-500 hover:bg-white transition-all shadow-sm"
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
        </button>

        {/* Desktop Quick Actions Hover Overlay */}
        <div className="hidden sm:flex absolute inset-x-3 bottom-3 items-center gap-2 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 z-10">
          <button
            onClick={handleQuickAdd}
            className="flex-1 bg-brand-black/95 hover:bg-brand-black text-brand-gold hover:text-white py-2 px-3 rounded-lg text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all shadow-md"
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
          </button>
          <button
            onClick={handleWhatsAppInquiry}
            title="Inquire via WhatsApp"
            className="w-9 h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center transition-all shadow-md"
          >
            <MessageCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Product Information */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-4">
        {/* Brand & Category */}
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-brand-espresso/60 mb-0.5 sm:mb-1">
          <span className="font-semibold uppercase tracking-wider text-brand-gold-dark truncate max-w-full sm:max-w-[65%]">
            {product.brand}
          </span>
          <span className="hidden sm:inline truncate max-w-[35%] text-right">{product.category}</span>
        </div>

        {/* Product Title */}
        <Link href={`/products/${product.slug}`} className="block group-hover:text-brand-gold-dark transition-colors">
          <h3 className="font-serif font-bold text-xs sm:text-sm text-brand-black line-clamp-2 leading-tight sm:leading-snug min-h-[2rem] sm:min-h-[2.5rem]">
            {product.name}
          </h3>
        </Link>

        {/* Star Rating Row */}
        {rating && rating.count > 0 ? (
          <div className="flex items-center gap-1 my-1 text-[10px] sm:text-xs">
            <div className="flex items-center text-amber-500">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            </div>
            <span className="font-bold text-brand-black text-[11px] sm:text-xs">{rating.average.toFixed(1)}</span>
            <span className="text-brand-espresso/50 text-[9px] sm:text-[10px]">({rating.count})</span>
          </div>
        ) : !compact ? (
          <div className="h-3 my-0.5" />
        ) : null}

        {/* Short Description (Desktop non-compact only) */}
        {!compact && (
          <p className="hidden sm:block text-xs text-brand-espresso/70 line-clamp-1 mt-0.5 font-sans">
            {product.shortDescription}
          </p>
        )}

        {/* Price & Stock & Mobile Quick Action */}
        <div className="mt-auto pt-2 sm:pt-3 flex items-center justify-between border-t border-brand-beige/30 gap-1.5">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2 min-w-0">
            <span className="font-sans font-bold text-xs sm:text-base text-brand-black leading-tight truncate">
              {formatPrice(product.price)}
            </span>
            {compareAtPrice && compareAtPrice > product.price && (
              <span className="text-[10px] sm:text-xs text-brand-espresso/45 line-through leading-tight">
                {formatPrice(compareAtPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <span
              className={`${compact ? "hidden sm:inline-block" : "inline-block"} text-[8px] sm:text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded whitespace-nowrap ${
                product.stockQuantity > 0 ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"
              }`}
            >
              {product.stockQuantity > 0 ? "In Stock" : "Sold Out"}
            </span>

            {/* Mobile 1-Tap Quick Add to Cart Button */}
            <button
              onClick={handleQuickAdd}
              title="Add to Cart"
              className="sm:hidden !min-h-0 w-9 h-9 rounded-lg bg-brand-gold/15 text-brand-black hover:bg-brand-gold border border-brand-gold/30 flex items-center justify-center active:scale-95 transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Customize Now button for customizable perfumes (non-compact views) */}
        {!compact && (product.isCustomizable || product.customPerfumeType) && (
          <Link
            href={`/custom-perfume?perfume=${product.slug}&type=${encodeURIComponent(
              product.customPerfumeType || (product.category.toLowerCase().includes("french") ? "French Perfume" : "Arabic Perfume")
            )}`}
            className="mt-2 sm:mt-3 w-full bg-brand-gold text-brand-black hover:bg-brand-gold-light py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg text-[10px] sm:text-xs font-serif font-bold uppercase tracking-wider flex items-center justify-center gap-1 sm:gap-1.5 transition-all shadow-sm hover:scale-[1.02]"
          >
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Customize Now
          </Link>
        )}
      </div>
    </div>
  );
}
