"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from "lucide-react";
import { PromotionalBanner } from "@/types";
import { getActiveBanners } from "@/lib/store";

interface PromotionalBannerSliderProps {
  className?: string;
}

export function PromotionalBannerSlider({ className = "" }: PromotionalBannerSliderProps) {
  const [banners, setBanners] = useState<PromotionalBanner[]>(() => getActiveBanners());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Touch Swipe Refs
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 45;

  const loadBanners = useCallback(() => {
    const active = getActiveBanners();
    setBanners(active);
    if (active.length > 0 && currentIndex >= active.length) {
      setCurrentIndex(0);
    }
  }, [currentIndex]);

  useEffect(() => {
    loadBanners();
    const handleUpdate = () => loadBanners();
    window.addEventListener("sh_banners_updated", handleUpdate);
    return () => window.removeEventListener("sh_banners_updated", handleUpdate);
  }, [loadBanners]);

  const total = banners.length;

  const nextSlide = useCallback(() => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = useCallback(() => {
    if (total === 0) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Auto-play timer
  useEffect(() => {
    if (total <= 1 || isPaused) return;

    const currentBanner = banners[currentIndex];
    const duration = currentBanner?.autoSlideDuration
      ? currentBanner.autoSlideDuration * 1000
      : 5000;

    const timer = setInterval(() => {
      nextSlide();
    }, duration);

    return () => clearInterval(timer);
  }, [total, isPaused, currentIndex, banners, nextSlide]);

  // Mobile Touch Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > minSwipeDistance) {
      nextSlide(); // Swiped left -> show next
    } else if (distance < -minSwipeDistance) {
      prevSlide(); // Swiped right -> show prev
    }
  };

  if (banners.length === 0) {
    return null; // No active banners
  }

  const currentBanner = banners[currentIndex];

  return (
    <section
      aria-label="Promotional Campaigns"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative w-full overflow-hidden bg-brand-black select-none ${className}`}
    >
      {/* Aspect Ratio Container: Compact on mobile, expansive widescreen on desktop */}
      <div className="relative w-full h-[260px] sm:h-[340px] md:h-[420px] lg:h-[480px] xl:h-[520px]">
        {banners.map((banner, index) => {
          const isCurrent = index === currentIndex;
          return (
            <div
              key={banner.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isCurrent ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {/* Desktop Image */}
              <div className={`hidden sm:block absolute inset-0 ${banner.mobileImageUrl ? "sm:block" : "block"}`}>
                <Image
                  src={banner.desktopImageUrl}
                  alt={banner.title}
                  fill
                  priority={index === 0}
                  className="object-cover object-center"
                />
              </div>

              {/* Mobile-Specific Image (if available), otherwise fallback to desktop image */}
              <div className="block sm:hidden absolute inset-0">
                <Image
                  src={banner.mobileImageUrl || banner.desktopImageUrl}
                  alt={banner.title}
                  fill
                  priority={index === 0}
                  className="object-cover object-center"
                />
              </div>

              {/* Luxury Gradient Overlays for Readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent sm:bg-gradient-to-r sm:from-black/90 sm:via-black/50 sm:to-transparent" />

              {/* Banner Text Content & Call To Action */}
              <div className="absolute inset-0 flex items-center">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                  <div className="max-w-xl space-y-2 sm:space-y-4">
                    {/* Promotional Badge */}
                    {banner.badge && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/20 border border-brand-gold/60 text-brand-gold text-[10px] sm:text-xs uppercase font-bold tracking-widest backdrop-blur-md shadow-sm">
                        <Sparkles className="w-3 h-3 text-brand-gold flex-shrink-0" />
                        <span>{banner.badge}</span>
                      </div>
                    )}

                    {/* Headline */}
                    <h2 className="font-serif text-xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight drop-shadow-md">
                      {banner.title}
                    </h2>

                    {/* Subtitle / Description */}
                    {banner.subtitle && (
                      <p className="font-sans text-xs sm:text-sm md:text-base text-brand-ivory/90 leading-relaxed line-clamp-2 max-w-lg drop-shadow">
                        {banner.subtitle}
                      </p>
                    )}

                    {/* Action Button */}
                    {banner.buttonText && banner.buttonLink && (
                      <div className="pt-2 sm:pt-3">
                        <Link
                          href={banner.buttonLink}
                          className="inline-flex items-center gap-2 bg-brand-gold hover:bg-brand-gold-light text-brand-black px-5 py-2.5 sm:px-7 sm:py-3.5 rounded-xl font-serif font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-gold hover:scale-105"
                        >
                          <span>{banner.buttonText}</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Left / Right Navigation Arrows (Visible on Desktop / Tablet) */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous promotional slide"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/50 hover:bg-brand-gold hover:text-brand-black text-white border border-brand-gold/40 backdrop-blur-md flex items-center justify-center transition-all shadow-lg active:scale-95"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next promotional slide"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/50 hover:bg-brand-gold hover:text-brand-black text-white border border-brand-gold/40 backdrop-blur-md flex items-center justify-center transition-all shadow-lg active:scale-95"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </>
        )}

        {/* Pagination Dots Indicator */}
        {total > 1 && (
          <div className="absolute bottom-3 sm:bottom-6 inset-x-0 z-20 flex items-center justify-center gap-2">
            {banners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full h-1.5 sm:h-2 ${
                  idx === currentIndex
                    ? "w-6 sm:w-8 bg-brand-gold shadow-gold"
                    : "w-2 sm:w-2.5 bg-white/40 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
