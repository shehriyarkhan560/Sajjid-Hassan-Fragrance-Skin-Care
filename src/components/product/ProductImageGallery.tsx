"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Maximize2, X, Sparkles, ImageOff, Edit } from "lucide-react";

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  discountPercent?: number | null;
}

export function ProductImageGallery({
  images,
  productName,
  isBestSeller,
  isNewArrival,
  discountPercent,
}: ProductImageGalleryProps) {
  const safeImages = images && images.length > 0 ? images : ["/images/products/imported-perfume.jpg"];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [failedImageIndices, setFailedImageIndices] = useState<number[]>([]);

  // Touch swipe support for mobile
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const minSwipeDistance = 40;

  const onTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const onTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && currentIndex < safeImages.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else if (isRightSwipe && currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev < safeImages.length - 1 ? prev + 1 : 0));
  };

  const goToPrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : safeImages.length - 1));
  };

  const handleImageError = (index: number) => {
    if (!failedImageIndices.includes(index)) {
      setFailedImageIndices((prev) => [...prev, index]);
    }
  };

  const isCurrentFailed = failedImageIndices.includes(currentIndex);

  return (
    <div className="space-y-3 sm:space-y-4 select-none">
      {/* 1. Main Featured Image Container */}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="relative aspect-square w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-brand-ivory-light border border-brand-beige/50 shadow-inner group"
      >
        {!isCurrentFailed ? (
          <Image
            src={safeImages[currentIndex]}
            alt={`${productName} - Image ${currentIndex + 1}`}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            onError={() => handleImageError(currentIndex)}
            className="object-cover object-center transition-all duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-brand-ivory-light">
            <ImageOff className="w-12 h-12 text-brand-espresso/40 mb-2" />
            <p className="font-serif font-bold text-sm text-brand-black">Image Unavailable</p>
            <p className="text-xs text-brand-espresso/60 mt-1 max-w-xs">
              Photo {currentIndex + 1} of {safeImages.length} could not be loaded. You can replace this specific image in the Admin Panel without deleting other photos.
            </p>
            <Link
              href="/admin"
              className="mt-3 bg-brand-black text-brand-gold px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm"
            >
              <Edit className="w-3.5 h-3.5" /> Manage / Replace in Admin
            </Link>
          </div>
        )}

        {/* Floating Image Counter Badge (Mobile & Desktop) */}
        {safeImages.length > 1 && (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 bg-brand-black/75 backdrop-blur-md text-white text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full border border-white/20 shadow-md">
            {currentIndex + 1} / {safeImages.length}
          </div>
        )}

        {/* Badges on Top Left */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-1.5 z-10">
          {isBestSeller && (
            <span className="bg-brand-black text-brand-gold text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full shadow-md flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-brand-gold" /> Best Seller
            </span>
          )}
          {isNewArrival && (
            <span className="bg-brand-gold text-brand-black text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full shadow-md">
              New Arrival
            </span>
          )}
          {discountPercent && discountPercent > 0 && (
            <span className="bg-red-700 text-white text-[9px] sm:text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full shadow-md">
              Save {discountPercent}%
            </span>
          )}
        </div>

        {/* Zoom Lightbox Trigger Button */}
        {!isCurrentFailed && (
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            title="Click to view full image"
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 p-2 sm:p-2.5 rounded-full bg-brand-black/75 backdrop-blur-md text-brand-ivory hover:text-brand-gold hover:bg-brand-black transition-all shadow-md"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}

        {/* Desktop Previous / Next Hover Arrows */}
        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous image"
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-brand-gold hover:text-brand-black text-brand-black items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next image"
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-brand-gold hover:text-brand-black text-brand-black items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* 2. Thumbnails Row (if more than 1 image) */}
      {safeImages.length > 1 && (
        <div className="flex gap-2 sm:gap-3 overflow-x-auto no-scrollbar py-1">
          {safeImages.map((img, idx) => {
            const isFailed = failedImageIndices.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 bg-brand-ivory-light ${
                  currentIndex === idx
                    ? "border-brand-gold ring-2 ring-brand-gold/40 shadow-md scale-95"
                    : "border-brand-beige/50 opacity-70 hover:opacity-100"
                }`}
              >
                {!isFailed ? (
                  <Image
                    src={img}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    fill
                    sizes="80px"
                    onError={() => handleImageError(idx)}
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-1 text-[9px] text-brand-espresso/60 text-center">
                    <ImageOff className="w-4 h-4 text-rose-500 mb-0.5" />
                    <span>#{idx + 1}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Fullscreen Lightbox Modal */}
      {isLightboxOpen && !isCurrentFailed && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 z-50 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Lightbox Image */}
          <div className="relative w-full max-w-4xl h-[80vh] flex items-center justify-center">
            <Image
              src={safeImages[currentIndex]}
              alt={productName}
              fill
              className="object-contain"
            />
          </div>

          {/* Navigation Arrows inside Lightbox */}
          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={goToPrev}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white p-3 rounded-full bg-white/10 hover:bg-brand-gold hover:text-brand-black transition-all"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white p-3 rounded-full bg-white/10 hover:bg-brand-gold hover:text-brand-black transition-all"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="absolute bottom-6 inset-x-0 text-center text-xs text-brand-ivory/70">
            {currentIndex + 1} of {safeImages.length} • {productName}
          </div>
        </div>
      )}
    </div>
  );
}
