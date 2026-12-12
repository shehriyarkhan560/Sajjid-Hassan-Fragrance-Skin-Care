"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Truck,
  MapPin,
  Clock,
  Heart,
  ShoppingBag,
  MessageCircle,
  Flame,
  Award,
} from "lucide-react";
import { getAllProducts, getAllCategories, syncProductsFromServer } from "@/lib/store";
import { Product, Category } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";
import { CustomizedPerfumeCard } from "@/components/product/CustomizedPerfumeCard";
import { ProductSlider } from "@/components/product/ProductSlider";
import { PromotionalBannerSlider } from "@/components/home/PromotionalBannerSlider";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY, STORE_ADDRESS } from "@/lib/utils";

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customFragranceTab, setCustomFragranceTab] = useState<"French Perfume" | "Arabic Perfume">("French Perfume");

  useEffect(() => {
    setProducts(getAllProducts().filter((p) => p.isActive !== false));
    setCategories(getAllCategories());
    syncProductsFromServer(true).then((list) =>
      setProducts(list.filter((p) => p.isActive !== false))
    );

    const handleUpdate = () => {
      setProducts(getAllProducts().filter((p) => p.isActive !== false));
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    return () => window.removeEventListener("sh_products_updated", handleUpdate);
  }, []);

  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 8);
  const newArrivals = products.filter((p) => p.isNewArrival || p.isFeatured).slice(0, 8);
  const bakhoorProducts = products.filter((p) => p.categorySlug === "bakhoor-and-burners" || p.categorySlug === "home-fragrance").slice(0, 4);
  const beautyProducts = products.filter((p) => p.categorySlug === "skin-care" || p.categorySlug === "hair-care").slice(0, 4);

  const frenchCustomSamples = products.filter(
    (p) =>
      p.category === "French Perfumes" ||
      p.categorySlug === "french-perfumes" ||
      p.subcategory === "French Perfumes" ||
      p.subcategorySlug === "french-perfumes" ||
      p.customPerfumeType === "French Perfume"
  );

  const arabicCustomSamples = products.filter(
    (p) =>
      p.category === "Arabic Perfumes" ||
      p.categorySlug === "arabic-perfumes" ||
      p.subcategory === "Arabic Perfumes" ||
      p.subcategorySlug === "arabic-perfumes" ||
      p.customPerfumeType === "Arabic Perfume"
  );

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

      {/* SECTION 2: SHOP BY CATEGORY (Warm Ivory Background) */}
      <section className="py-20 bg-brand-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
              Curated Collections
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">
              EXPLORE OUR MASTER CATEGORIES
            </h2>
            <div className="w-16 h-0.5 bg-brand-gold mx-auto my-3" />
            <p className="text-xs sm:text-sm text-brand-espresso/70">
              From aromatic Arabian bakhoors and imported French perfumes to restorative botanical hair & skincare essentials.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group relative h-48 sm:h-72 rounded-xl sm:rounded-2xl overflow-hidden border border-brand-beige/50 shadow-luxury transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:border-brand-gold"
              >
                {/* Background Image */}
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                />

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-brand-black/90 via-brand-black/40 to-transparent" />

                {/* Content */}
                <div className="absolute inset-x-3 sm:inset-x-6 bottom-3 sm:bottom-6 flex flex-col justify-end text-white">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-brand-gold mb-0.5 sm:mb-1">
                    {cat.itemCount || 12}+ Items
                  </span>
                  <h3 className="font-serif text-sm sm:text-xl font-bold text-white group-hover:text-brand-gold-light transition-colors line-clamp-1">
                    {cat.name}
                  </h3>
                  <p className="hidden sm:block text-xs text-brand-ivory/70 line-clamp-2 mt-1 mb-3">
                    {cat.description}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-brand-gold group-hover:underline mt-1">
                    <span>Explore</span> <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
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

      {/* SECTION 5: CUSTOMIZED PERFUME SECTION – FRENCH & ARABIC PERFUMES */}
      <section className="py-20 bg-brand-black text-white relative overflow-hidden">
        {/* Background Decorative Accent */}
        <div className="absolute inset-0 opacity-15 pointer-events-none">
          <Image
            src="/images/brand/store-interior-shelves.jpg"
            alt="Perfume shelves"
            fill
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-brand-black via-brand-black/95 to-brand-black/90 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-12">
          {/* Header & Category Selection Options */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-gold/15 border border-brand-gold/50 text-brand-gold text-xs uppercase tracking-widest font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Bespoke Fragrance Studio • Ocean Mall, Karachi
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">
              CUSTOMIZED PERFUME COLLECTION
            </h2>
            <div className="w-20 h-0.5 bg-brand-gold mx-auto" />
            <p className="text-sm sm:text-base text-brand-ivory/80 leading-relaxed font-sans">
              Choose your olfactory family below. Experience bespoke French florals and Parisian bergamot,
              or indulge in royal Arabic Cambodi oud and amber blends. Select any sample to customize bottle volume and oil strength.
            </p>

            {/* The Two Options: French Perfumes vs Arabic Perfumes */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCustomFragranceTab("French Perfume")}
                className={`px-6 py-3 rounded-2xl font-serif font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${
                  customFragranceTab === "French Perfume"
                    ? "bg-brand-gold text-brand-black shadow-gold scale-105"
                    : "bg-white/10 text-brand-ivory hover:bg-white/20 hover:text-white border border-brand-gold/30"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> French Perfumes ({frenchCustomSamples.length} Samples)
              </button>

              <button
                type="button"
                onClick={() => setCustomFragranceTab("Arabic Perfume")}
                className={`px-6 py-3 rounded-2xl font-serif font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${
                  customFragranceTab === "Arabic Perfume"
                    ? "bg-brand-gold text-brand-black shadow-gold scale-105"
                    : "bg-white/10 text-brand-ivory hover:bg-white/20 hover:text-white border border-brand-gold/30"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Arabic Perfumes ({arabicCustomSamples.length} Samples)
              </button>
            </div>
          </div>

          {/* Sample Product Cards Display (French or Arabic) */}
          <div>
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-brand-gold/20">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-gold">
                {customFragranceTab === "French Perfume"
                  ? "French Perfume Formulations (Parisian Haute Parfumerie)"
                  : "Arabic Perfume Formulations (Royal Oriental Agarwood & Musk)"}
              </span>

              <Link
                href="/custom-perfume"
                className="text-xs uppercase tracking-wider text-brand-gold hover:text-brand-gold-light font-bold flex items-center gap-1 transition-colors"
              >
                <span>Open Customizer Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {customFragranceTab === "French Perfume" ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                {frenchCustomSamples.map((product) => (
                  <CustomizedPerfumeCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
                {arabicCustomSamples.map((product) => (
                  <CustomizedPerfumeCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>

          {/* Bottom Promotional Box & WhatsApp CTA */}
          <div className="bg-white/5 border border-brand-gold/30 rounded-3xl p-6 sm:p-8 backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <h4 className="font-serif font-bold text-lg text-white">
                Looking for a 100% Unique Bespoke Concentration?
              </h4>
              <p className="text-xs text-brand-ivory/70">
                Choose between 50 ML or 100 ML bottles with 12 ML, 24 ML, or 48 ML pure oil strength. Longevity up to 24+ hours.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/custom-perfume"
                className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-6 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-gold flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Start Custom Blending
              </Link>
              <a
                href={createWhatsAppChatUrl("Hello Sajid Hassan team! I want to create a custom signature perfume formula.")}
                target="_blank"
                rel="noreferrer"
                className="border border-emerald-500 text-emerald-400 hover:bg-emerald-600 hover:text-white px-5 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp Inquiry
              </a>
            </div>
          </div>
        </div>
      </section>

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
