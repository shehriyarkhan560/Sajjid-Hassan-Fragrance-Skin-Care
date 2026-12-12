"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Truck,
  MapPin,
  Clock,
  MessageCircle,
  Award,
} from "lucide-react";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { INITIAL_HIERARCHICAL_CATEGORIES } from "@/lib/data/hierarchical-categories";
import { Product, Category } from "@/types";
import { ProductSlider } from "@/components/product/ProductSlider";
import { PromotionalBannerSlider } from "@/components/home/PromotionalBannerSlider";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY, STORE_ADDRESS } from "@/lib/utils";

const getFeaturedMasterCategories = (list: Category[]): Category[] =>
  [...list]
    .filter((c) => c.isActive !== false && Boolean(c.featured))
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(() =>
    getFeaturedMasterCategories(INITIAL_HIERARCHICAL_CATEGORIES)
  );
  const catScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollCatLeft, setCanScrollCatLeft] = useState(false);
  const [canScrollCatRight, setCanScrollCatRight] = useState(false);

  const checkCategoryScroll = () => {
    const el = catScrollRef.current;
    if (!el) return;
    setCanScrollCatLeft(el.scrollLeft > 8);
    setCanScrollCatRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  const scrollCategories = (direction: "left" | "right") => {
    const el = catScrollRef.current;
    if (!el) return;
    const amount = Math.max(240, el.clientWidth * 0.65);
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    syncProductsFromServer(true).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );

    fetch("/api/categories", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.categories)) {
          setCategories(getFeaturedMasterCategories(data.categories));
        }
      })
      .catch(() => {});

    const handleUpdate = () => {
      setProducts(getAllProducts().filter((p) => p.isActive !== false));
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    return () => window.removeEventListener("sh_products_updated", handleUpdate);
  }, []);

  useEffect(() => {
    checkCategoryScroll();
    window.addEventListener("resize", checkCategoryScroll);
    return () => window.removeEventListener("resize", checkCategoryScroll);
  }, [categories]);

  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 8);
  const newArrivals = products.filter((p) => p.isNewArrival || p.isFeatured).slice(0, 8);
  const bakhoorProducts = products.filter((p) => p.categorySlug === "bakhoor-and-burners" || p.categorySlug === "home-fragrance").slice(0, 4);

  return (
    <div className="flex flex-col min-h-screen">
      {/* SECTION 0: HOMEPAGE PROMOTIONAL BANNER SLIDER (Immediately below Navigation Bar) */}
      <PromotionalBannerSlider />

      {/* SECTION 1: HERO BANNER (Luxury Black + Champagne Gold) */}
      <section className="relative min-h-[85vh] bg-brand-black text-white flex items-center overflow-hidden">
        {/* Ambient Gold Radial Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-gradient-to-br from-brand-gold/15 via-brand-espresso/30 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative z-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Left Text */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-xs uppercase tracking-widest font-semibold">
                <Sparkles className="w-3.5 h-3.5" /> Luxury Fragrance Boutique • Ocean Mall, Karachi
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.15]">
                DISCOVER THE ART OF <span className="text-brand-gold drop-shadow-sm">LUXURY</span>
              </h1>

              <p className="font-sans text-base sm:text-lg text-brand-ivory/80 max-w-2xl leading-relaxed">
                Explore Premium Fragrances, Royal Yemeni Bakhoor, Bespoke Hand-Blended Perfumes & Elegant Home Aromas.
                Authentic scents crafted to leave an unforgettable impression.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  href="/products"
                  className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-8 py-4 rounded-xl font-serif font-bold text-sm uppercase tracking-wider transition-all duration-300 shadow-gold hover:scale-105"
                >
                  SHOP NOW
                </Link>
                <Link
                  href="/custom-perfume"
                  className="bg-white/5 hover:bg-white/10 border border-brand-gold/50 text-white px-8 py-4 rounded-xl font-serif font-bold text-sm uppercase tracking-wider transition-all duration-300 hover:border-brand-gold flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-brand-gold" /> CUSTOMIZE YOUR PERFUME
                </Link>
              </div>

              {/* Trust Micro-Bullets */}
              <div className="pt-6 grid grid-cols-3 gap-4 border-t border-brand-gold/20 text-brand-ivory/80 text-xs">
                <div>
                  <span className="font-serif font-bold text-base text-brand-gold block">100%</span>
                  <span>Pure Perfume Oils</span>
                </div>
                <div>
                  <span className="font-serif font-bold text-base text-brand-gold block">Shop #139</span>
                  <span>Ocean Mall, Clifton</span>
                </div>
                <div>
                  <span className="font-serif font-bold text-base text-brand-gold block">Cash on Delivery</span>
                  <span>Karachi & Nationwide</span>
                </div>
              </div>
            </div>

            {/* Hero Right Visual: Luxury Signature Fragrance Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Gold Frame Border */}
                <div className="absolute -inset-2 rounded-2xl bg-gradient-to-tr from-brand-gold/60 to-brand-gold/10 opacity-70 blur-sm" />
                <div className="relative rounded-2xl overflow-hidden border border-brand-gold/50 shadow-2xl aspect-[4/5] bg-brand-black">
                  <Image
                    src="/images/products/french-perfume-1.jpg"
                    alt="Sajid Hassan Signature Luxury Perfume"
                    fill
                    priority
                    className="object-cover object-center transform hover:scale-105 transition-transform duration-700"
                  />
                  {/* Overlay Badge */}
                  <div className="absolute bottom-4 inset-x-4 p-4 rounded-xl bg-brand-black/90 backdrop-blur-md border border-brand-gold/40 text-brand-ivory flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-bold tracking-widest text-brand-gold">Signature Collection</p>
                      <h4 className="font-serif font-bold text-sm text-white">Haute Parfumerie & Pure Oils</h4>
                    </div>
                    <Link
                      href="/products"
                      className="bg-brand-gold hover:bg-brand-gold-light text-brand-black p-2.5 rounded-lg text-xs font-bold transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SHOP BY CATEGORY (Circular Horizontal Scrolling Row) */}
      <section className="py-14 sm:py-16 bg-brand-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
              Curated Collections
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-brand-black">
              EXPLORE OUR MASTER CATEGORIES
            </h2>
            <div className="w-16 h-0.5 bg-brand-gold mx-auto my-3" />
          </div>

          <div className="relative max-w-7xl mx-auto px-2 sm:px-8">
            {canScrollCatLeft && (
              <button
                type="button"
                onClick={() => scrollCategories("left")}
                aria-label="Scroll categories left"
                className="hidden sm:flex absolute left-0 top-16 md:top-20 z-10 w-9 h-9 rounded-full bg-white/95 border border-brand-beige shadow-md items-center justify-center text-brand-black hover:bg-brand-gold hover:border-brand-gold transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <div
              ref={catScrollRef}
              onScroll={checkCategoryScroll}
              className="overflow-x-auto no-scrollbar scroll-smooth py-2 touch-pan-x"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="w-fit mx-auto flex flex-nowrap items-start gap-5 sm:gap-7 lg:gap-9 px-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={cat.customLink || `/categories/${cat.slug}`}
                    className="group flex flex-col items-center shrink-0 w-[116px] sm:w-[152px] md:w-[168px] lg:w-[184px]"
                  >
                    <div className="relative w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 lg:w-44 lg:h-44 rounded-full bg-[#F2F1EC] border border-brand-beige/70 overflow-hidden shadow-sm transition-all duration-300 group-hover:border-brand-gold group-hover:shadow-md">
                      <Image
                        src={cat.image}
                        alt={cat.name}
                        fill
                        sizes="(max-width: 640px) 112px, (max-width: 768px) 144px, 176px"
                        className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <h3 className="mt-3 text-center font-sans font-semibold text-xs sm:text-sm md:text-[15px] text-brand-black group-hover:text-brand-gold-dark transition-colors leading-snug line-clamp-2">
                      {cat.name}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>

            {canScrollCatRight && (
              <button
                type="button"
                onClick={() => scrollCategories("right")}
                aria-label="Scroll categories right"
                className="hidden sm:flex absolute right-0 top-16 md:top-20 z-10 w-9 h-9 rounded-full bg-white/95 border border-brand-beige shadow-md items-center justify-center text-brand-black hover:bg-brand-gold hover:border-brand-gold transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3: BEST SELLERS (Horizontal Product Slider) */}
      <ProductSlider
        title="OUR BEST SELLERS"
        subtitle="Customer favorites handpicked and loved across Pakistan"
        badge="Customer Favorites"
        products={bestSellers}
        viewAllLink="/products"
        viewAllText="View Full Catalog"
        className="bg-brand-ivory-light border-y border-brand-beige/40"
      />

      {/* SECTION 6: BAKHOOR & HOME FRAGRANCE (Horizontal Product Slider) */}
      <ProductSlider
        variant="dark"
        title="ROYAL BAKHOOR & BURNERS"
        subtitle="Imbue your sanctuary with gold filigree electric burners, Cambodian oud chips, and French reed diffusers."
        badge="Heritage Majlis Aromas"
        products={bakhoorProducts}
        viewAllLink="/categories/bakhoor-and-burners"
        viewAllText="Explore All Bakhoor"
        className="bg-[#1f1713]"
      />

      {/* SECTION 7: NEW ARRIVALS & TRENDING (Horizontal Product Slider) */}
      <ProductSlider
        variant="light"
        title="NEW ARRIVALS & TRENDING"
        subtitle="Freshly crafted fragrance formulations, botanical hair & skincare essentials, and trending aromas."
        badge="Fresh From The Laboratory"
        products={newArrivals}
        viewAllLink="/products"
        viewAllText="View Full Catalog"
        className="bg-brand-ivory"
      />

      {/* SECTION 8: WHY CHOOSE SAJID HASSAN (Verified Trust Indicators) */}
      <section className="py-16 bg-brand-ivory border-t border-brand-beige/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div className="p-6 rounded-2xl bg-white border border-brand-beige/50 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <h4 className="font-serif font-bold text-base text-brand-black">100% Genuine Oils</h4>
              <p className="text-xs text-brand-espresso/70">
                Directly imported French concentrates and distilled Arabian attars with zero toxic fillers.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-brand-beige/50 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
                <MapPin className="w-6 h-6" />
              </div>
              <h4 className="font-serif font-bold text-base text-brand-black">Physical Presence</h4>
              <p className="text-xs text-brand-espresso/70">
                Shop with confidence knowing you can visit our boutique anytime at Ocean Mall, Clifton.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-brand-beige/50 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
                <Truck className="w-6 h-6" />
              </div>
              <h4 className="font-serif font-bold text-base text-brand-black">Nationwide COD</h4>
              <p className="text-xs text-brand-espresso/70">
                Fast, insured door-to-door Cash on Delivery across Karachi, Lahore, Islamabad & all Pakistan cities.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white border border-brand-beige/50 shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
                <MessageCircle className="w-6 h-6 text-emerald-600" />
              </div>
              <h4 className="font-serif font-bold text-base text-brand-black">WhatsApp Concierge</h4>
              <p className="text-xs text-brand-espresso/70">
                Direct personalized recommendations and order tracking on WhatsApp (0321-2378401).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: VISIT OUR STORE / PHYSICAL STORE SHOWCASE (Immediately Above Footer) */}
      <section className="py-20 bg-brand-ivory-light border-t border-brand-beige/40 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Real Store Photographs Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-brand-gold/40 shadow-luxury">
                <Image
                  src="/images/brand/store-entrance.jpg"
                  alt="Sajid Hassan boutique entrance at Ocean Mall"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="space-y-4">
                <div className="relative aspect-square rounded-2xl overflow-hidden border border-brand-gold/40 shadow-luxury">
                  <Image
                    src="/images/brand/store-interior-shelves.jpg"
                    alt="Sajid Hassan fragrance display shelves"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="relative aspect-square rounded-2xl overflow-hidden border border-brand-gold/40 shadow-luxury">
                  <Image
                    src="/images/brand/black-gold-bag.jpg"
                    alt="Sajid Hassan luxury boutique packaging"
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Brand Narrative & Store Information */}
            <div className="lg:col-span-5 space-y-6">
              <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block">
                Authentic Karachi Heritage
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black leading-snug">
                VISIT OUR BOUTIQUE AT OCEAN MALL, CLIFTON
              </h2>
              <div className="w-16 h-0.5 bg-brand-gold" />
              <p className="text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
                Experience the olfactory artistry in person. Step into our Clifton store featuring golden crystal decanters,
                hand-carved wooden displays, and an interactive perfume blending counter where our fragrance consultants
                formulate scents tailored to your skin chemistry.
              </p>

              <div className="space-y-3 pt-2 text-xs text-brand-espresso font-medium">
                <p className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                  <span>{STORE_ADDRESS}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                  <span>Monday - Sunday: 11:30 AM to 11:00 PM</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <MessageCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>WhatsApp Business: {STORE_PHONE_DISPLAY}</span>
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  href="/contact"
                  className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-6 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-md"
                >
                  Get Store Directions
                </Link>
                <a
                  href={createWhatsAppChatUrl("Hello Sajid Hassan! I would like to visit your Ocean Mall store.")}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-xl font-sans font-semibold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-md"
                >
                  <MessageCircle className="w-4 h-4" /> Message Store
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
