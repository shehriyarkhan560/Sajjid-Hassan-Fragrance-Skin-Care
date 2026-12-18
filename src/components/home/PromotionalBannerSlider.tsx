"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from "lucide-react";
import { PromotionalBanner } from "@/types";
import { INITIAL_BANNERS } from "@/lib/data/banners";
import { getActiveBanners } from "@/lib/store";

interface PromotionalBannerSliderProps {
  className?: string;
}

export function PromotionalBannerSlider({ className = "" }: PromotionalBannerSliderProps) {
  const [banners, setBanners] = useState<PromotionalBanner[]>(() => INITIAL_BANNERS.slice(0, 3));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Touch Swipe Refs
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 45;

  const loadBanners = useCallback(() => {
    const active = getActiveBanners().slice(0, 3);
    if (active.length > 0) {
      setBanners(active);
    }

    fetch("/api/banners", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.banners)) {
          const today = new Date().toISOString().split("T")[0];
          const serverActive = data.banners
            .filter((b: PromotionalBanner) => {
              if (!b.isActive) return false;
              if (b.startDate && b.startDate > today) return false;
              if (b.endDate && b.endDate < today) return false;
              return true;
            })
            .sort((a: PromotionalBanner, b: PromotionalBanner) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99))
            .slice(0, 5);
          if (serverActive.length > 0) {
            setBanners(serverActive);
            setCurrentIndex((prev) => (prev >= serverActive.length ? 0 : prev));
          }
        }
      })
      .catch(() => {});
  }, []);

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

  const visibleBanners = banners;
  const visibleTotal = total;
  const safeIndex = currentIndex >= visibleTotal ? 0 : currentIndex;

  return (
    <section
      aria-label="Featured Collections"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative w-full overflow-hidden bg-brand-black select-none ${className}`}
    >
      {/* Aspect Ratio Container: Compact on mobile, balanced widescreen on desktop */}
      <div className="relative w-full h-[220px] xs:h-[240px] sm:h-[340px] md:h-[400px] lg:h-[460px] xl:h-[500px]">
        {visibleBanners.map((banner, index) => {
          const isCurrent = index === safeIndex;
          const HeadingTag = index === 0 ? "h1" : "h2";
          return (
            <div
              key={banner.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isCurrent ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {/* Desktop Image */}
              <div className="hidden sm:block absolute inset-0">
                <Image
                  src={banner.desktopImageUrl}
                  alt={banner.title}
                  fill
                  sizes="100vw"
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
                  sizes="100vw"
                  priority={index === 0}
                  className="object-cover object-center"
                />
              </div>

              {/* Luxury Gradient Overlays for Readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/50 sm:to-transparent" />

              {/* Banner Text Content & Call To Action */}
              <div className="absolute inset-0 flex items-end sm:items-center pb-8 sm:pb-0">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                  <div className="max-w-lg space-y-1.5 sm:space-y-3">
                    {/* Promotional Badge */}
                    {banner.badge && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-brand-gold/20 border border-brand-gold/60 text-brand-gold text-[10px] sm:text-xs uppercase font-bold tracking-widest backdrop-blur-md shadow-sm">
                        <Sparkles className="w-3 h-3 text-brand-gold flex-shrink-0" />
                        <span>{banner.badge}</span>
                      </div>
                    )}

                    {/* Headline */}
                    <HeadingTag className="font-serif text-lg xs:text-xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight drop-shadow-md">
                      {banner.title}
                    </HeadingTag>

                    {/* Subtitle / Description */}
                    {banner.subtitle && (
                      <p className="font-sans text-[11px] sm:text-sm md:text-base text-brand-ivory/90 leading-snug sm:leading-relaxed line-clamp-2 max-w-md drop-shadow">
                        {banner.subtitle}
                      </p>
                    )}

                    {/* Action Button */}
                    {banner.buttonText && banner.buttonLink && (
                      <div className="pt-1 sm:pt-2">
                        <Link
                          href={banner.buttonLink}
                          className="inline-flex items-center gap-1.5 sm:gap-2 bg-brand-gold hover:bg-brand-gold-light text-brand-black px-4 py-2 sm:px-6 sm:py-3 rounded-lg sm:rounded-xl font-serif font-bold text-[11px] sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-gold hover:scale-105"
                        >
                          <span>{banner.buttonText}</span>
                          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Left / Right Navigation Arrows (Tablet & Desktop; mobile uses swipe + dots) */}
        {visibleTotal > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous promotional slide"
              className="hidden sm:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-black/50 hover:bg-brand-gold hover:text-brand-black text-white border border-brand-gold/40 backdrop-blur-md items-center justify-center transition-all shadow-lg active:scale-95"
            >
              <ChevronLeft className="w-5 h-5 lg:w-6 lg:h-6" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next promotional slide"
              className="hidden sm:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-black/50 hover:bg-brand-gold hover:text-brand-black text-white border border-brand-gold/40 backdrop-blur-md items-center justify-center transition-all shadow-lg active:scale-95"
            >
              <ChevronRight className="w-5 h-5 lg:w-6 lg:h-6" />
            </button>
          </>
        )}

        {/* Pagination Dots Indicator */}
        {visibleTotal > 1 && (
          <div className="absolute bottom-2 sm:bottom-5 inset-x-0 z-20 flex items-center justify-center gap-1">
            {visibleBanners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className="p-1.5 flex items-center justify-center !min-h-0"
              >
                <span
                  className={`block transition-all duration-300 rounded-full h-1.5 sm:h-2 ${
                    idx === safeIndex
                      ? "w-6 sm:w-8 bg-brand-gold shadow-gold"
                      : "w-2 sm:w-2.5 bg-white/45 hover:bg-white/80"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
