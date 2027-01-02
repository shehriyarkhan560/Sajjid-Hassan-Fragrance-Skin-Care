"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles, Check, Search, X, Star } from "lucide-react";
import { CustomPerfumeProduct } from "@/types";
import {
  CUSTOMIZE_LIST_STATE_KEY,
  SavedCustomizeListState,
  useCustomPerfumeStudioData,
  CustomPerfumeDetailsPanel,
  SizeStepCard,
  OilStepCard,
  BottleStepCard,
  QuantityStepCard,
  CustomizationSummaryCard,
} from "@/components/custom-perfume/CustomPerfumeParts";

function CustomPerfumeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramSlug = searchParams.get("perfume");
  const paramType = searchParams.get("type");

  const {
    perfumes,
    sizes,
    bottles,
    loading,
    selectedPerfume,
    setSelectedPerfume,
    selectedSize,
    selectedOil,
    setSelectedOil,
    selectedBottle,
    quantity,
    setQuantity,
    addedNotice,
    validationError,
    setValidationError,
    compatibleOils,
    compatibleBottles,
    totalPrice,
    canOrder,
    handleSelectSize,
    handleSelectBottle,
    handleAddToCart,
    handleWhatsAppOrder,
  } = useCustomPerfumeStudioData({ initialPerfumeSlug: paramSlug, initialType: paramType });

  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const pendingScrollYRef = useRef<number | null>(null);
  const sizeStepRef = useRef<HTMLDivElement>(null);

  // Sync URL ?type= param
  useEffect(() => {
    if (paramType && (paramType.includes("French") || paramType.includes("Arabic"))) {
      setTypeFilter(paramType.includes("Arabic") ? "Arabic Perfume" : "French Perfume");
    }
  }, [paramType]);

  // Restore mobile filter & scroll position when returning from /customize/[slug]
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CUSTOMIZE_LIST_STATE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as SavedCustomizeListState;
        if (typeof saved.typeFilter === "string") setTypeFilter(saved.typeFilter);
        if (typeof saved.searchQuery === "string") setSearchQuery(saved.searchQuery);
        if (typeof saved.scrollY === "number" && saved.scrollY > 0) {
          pendingScrollYRef.current = saved.scrollY;
        }
        sessionStorage.removeItem(CUSTOMIZE_LIST_STATE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!loading && pendingScrollYRef.current !== null) {
      const targetY = pendingScrollYRef.current;
      pendingScrollYRef.current = null;
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: "auto" });
      });
    }
  }, [loading]);

  // Desktop: select perfume inline and scroll to Step 2
  const handleSelectPerfumeDesktop = (p: CustomPerfumeProduct) => {
    setSelectedPerfume(p);
    setValidationError(null);
    if (sizeStepRef.current) {
      sizeStepRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Mobile (< 768px): save filter + scroll position and open /customize/[perfume-slug]
  const handleOpenPerfumeMobile = (p: CustomPerfumeProduct) => {
    try {
      const state: SavedCustomizeListState = {
        typeFilter,
        searchQuery,
        scrollY: window.scrollY || 0,
      };
      sessionStorage.setItem(CUSTOMIZE_LIST_STATE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
    router.push(`/customize/${encodeURIComponent(p.slug)}`);
  };

  const uniqueTypes = Array.from(new Set(perfumes.map((p) => p.perfumeType).filter(Boolean)));

  const visiblePerfumes = perfumes.filter((p) => {
    if (typeFilter !== "ALL" && p.perfumeType !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        (p.fragranceFamily && p.fragranceFamily.toLowerCase().includes(q)) ||
        (p.originalPerfumeReference && p.originalPerfumeReference.toLowerCase().includes(q)) ||
        p.topNotes.some((n) => n.toLowerCase().includes(q)) ||
        p.middleNotes.some((n) => n.toLowerCase().includes(q)) ||
        p.baseNotes.some((n) => n.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const renderPerfumeCard = (p: CustomPerfumeProduct, isMobileGrid: boolean) => {
    const isSel = !isMobileGrid && selectedPerfume?.id === p.id;
    return (
      <button
        key={p.id}
        type="button"
        onClick={() => (isMobileGrid ? handleOpenPerfumeMobile(p) : handleSelectPerfumeDesktop(p))}
        className={`group relative rounded-2xl border-2 text-left overflow-hidden transition-all flex flex-col w-full ${
          isSel
            ? "border-brand-gold bg-brand-ivory-light ring-2 ring-brand-gold/40 shadow-md"
            : "border-brand-beige/50 hover:border-brand-gold/60 bg-white"
        }`}
      >
        <div className="relative aspect-square w-full bg-brand-ivory-light overflow-hidden">
          <Image
            src={p.mainImage}
            alt={p.name}
            fill
            loading="lazy"
            sizes="(max-width: 767px) 46vw, (max-width: 1024px) 30vw, 240px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute top-2 left-2 bg-brand-black/85 text-brand-gold text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full">
            {p.perfumeType}
          </span>
          {p.isFeatured && (
            <span className="absolute bottom-2 left-2 bg-brand-gold text-brand-black text-[9px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
              <Star className="w-2.5 h-2.5 fill-brand-black" /> Featured
            </span>
          )}
          {isSel && (
            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-brand-gold text-brand-black flex items-center justify-center shadow-md">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          )}
        </div>
        <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between space-y-1.5">
          <div>
            <p className="text-[9px] sm:text-[10px] uppercase font-bold text-brand-gold-dark truncate">
              {p.brandName}
            </p>
            <h4 className="font-serif font-bold text-xs sm:text-sm text-brand-black line-clamp-1">
              {p.name}
            </h4>
            {p.fragranceFamily && (
              <p className="text-[10px] sm:text-[11px] text-brand-espresso/65 truncate">
                {p.fragranceFamily}
              </p>
            )}
          </div>
          <div className="pt-1.5 sm:pt-2 border-t border-brand-beige/40 flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-semibold text-brand-espresso/70 truncate">
              {p.gender || "Unisex"}
            </span>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase text-brand-gold-dark whitespace-nowrap">
              {isMobileGrid ? "Customize →" : isSel ? "✓ Selected" : "Select"}
            </span>
          </div>
        </div>
      </button>
    );
  };

  const arabicGroup = visiblePerfumes.filter((p) =>
    (p.perfumeType || "").toLowerCase().includes("arabic")
  );
  const frenchGroup = visiblePerfumes.filter(
    (p) =>
      !(p.perfumeType || "").toLowerCase().includes("arabic") &&
      (p.perfumeType || "").toLowerCase().includes("french")
  );
  const otherGroup = visiblePerfumes.filter((p) => {
    const t = (p.perfumeType || "").toLowerCase();
    return !t.includes("arabic") && !t.includes("french");
  });

  const groups = [
    { key: "arabic", title: "ARABIC PERFUMES", items: arabicGroup },
    { key: "french", title: "FRENCH PERFUMES", items: frenchGroup },
    { key: "other", title: "OTHER PERFUMES", items: otherGroup },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen bg-brand-ivory py-10 md:py-16 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 md:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-black text-brand-gold text-xs uppercase tracking-widest font-bold mb-4 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" /> Bespoke Perfumery Studio
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-brand-black tracking-tight">
            CUSTOMIZE YOUR PERFUME
          </h1>
          <div className="w-20 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="text-sm sm:text-base text-brand-espresso/80 leading-relaxed">
            Handcrafted at our Ocean Mall boutique in Clifton, Karachi. Select your fragrance, choose your final bottle
            size, pick your exact oil concentrate strength, and choose your bottle design.
          </p>
        </div>

        {/* ── MOBILE (< 768px): PERFUME SELECTION ONLY (2-COLUMN GRID) ── */}
        <div className="md:hidden">
          <div className="bg-white p-4 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-brand-beige/40 pb-3">
              <div>
                <h2 className="font-serif font-bold text-base text-brand-black uppercase">SELECT PERFUME</h2>
                <p className="text-xs text-brand-espresso/70">
                  Tap any perfume to customize size, oil strength &amp; bottle.
                </p>
              </div>
              <span className="text-xs font-bold text-brand-gold-dark whitespace-nowrap">
                {visiblePerfumes.length} Available
              </span>
            </div>

            {/* Search & Type Filter */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-brand-gold-dark absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search perfumes, notes (Oud, Rose, Bergamot), or family..."
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-brand-beige bg-brand-ivory-light/50 text-xs focus:outline-none focus:border-brand-gold"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2.5 text-brand-espresso/60"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setTypeFilter("ALL")}
                  className={`px-3 py-2 rounded-xl text-xs font-bold ${
                    typeFilter === "ALL" ? "bg-brand-black text-brand-gold" : "bg-brand-ivory-light text-brand-espresso/75"
                  }`}
                >
                  All
                </button>
                {uniqueTypes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold ${
                      typeFilter === t ? "bg-brand-black text-brand-gold" : "bg-brand-ivory-light text-brand-espresso/75"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* 2-Column Perfume Grid */}
            {loading ? (
              <p className="text-xs text-brand-espresso/60 py-8 text-center">Loading bespoke perfumes...</p>
            ) : visiblePerfumes.length === 0 ? (
              <p className="text-xs text-brand-espresso/60 py-8 text-center">
                No matching custom perfumes found.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {visiblePerfumes.map((p) => renderPerfumeCard(p, true))}
              </div>
            )}
          </div>
        </div>

        {/* ── DESKTOP (>= 768px): UNCHANGED FULL STUDIO LAYOUT ── */}
        <div className="hidden md:grid md:grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: STEPS 1 TO 4 + QUANTITY */}
          <div className="lg:col-span-8 space-y-8 min-w-0">
            {/* STEP 1: SELECT PERFUME */}
            <div className="bg-white p-4 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-6 overflow-x-clip">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-beige/40 pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center">
                    1
                  </span>
                  <div>
                    <h3 className="font-serif font-bold text-lg text-brand-black uppercase">SELECT PERFUME</h3>
                    <p className="text-xs text-brand-espresso/70">
                      Browse our bespoke fragrances and inspect their Top, Middle, and Base notes.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-brand-gold-dark">{visiblePerfumes.length} Available</span>
              </div>

              {/* Search & Type Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-brand-gold-dark absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search perfumes, notes (Oud, Rose, Bergamot), or family..."
                    className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-brand-beige bg-brand-ivory-light/50 text-xs focus:outline-none focus:border-brand-gold"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-2.5 text-brand-espresso/60"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTypeFilter("ALL")}
                    className={`px-3 py-2 rounded-xl text-xs font-bold ${
                      typeFilter === "ALL" ? "bg-brand-black text-brand-gold" : "bg-brand-ivory-light text-brand-espresso/75"
                    }`}
                  >
                    All
                  </button>
                  {uniqueTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTypeFilter(t)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold ${
                        typeFilter === t ? "bg-brand-black text-brand-gold" : "bg-brand-ivory-light text-brand-espresso/75"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <p className="text-xs text-brand-espresso/60 py-6 text-center">Loading bespoke perfumes...</p>
              ) : visiblePerfumes.length === 0 ? (
                <p className="text-xs text-brand-espresso/60 py-6 text-center">
                  No matching custom perfumes found.
                </p>
              ) : (
                <div className="space-y-6 min-w-0">
                  {groups.map((group) => (
                    <div key={group.key} className="space-y-2.5 min-w-0">
                      <div className="flex items-center gap-2 px-0.5 min-w-0">
                        <span className="w-1.5 h-4 rounded-full bg-brand-gold flex-shrink-0" />
                        <h4 className="font-serif font-bold text-sm tracking-wider text-brand-black uppercase truncate">
                          {group.title}
                        </h4>
                        <span className="text-[10px] font-bold text-brand-gold-dark bg-brand-gold/15 px-2 py-0.5 rounded-full flex-shrink-0">
                          {group.items.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        {group.items.map((p) => renderPerfumeCard(p, false))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedPerfume && (
                <div className="mt-5">
                  <CustomPerfumeDetailsPanel perfume={selectedPerfume} />
                </div>
              )}
            </div>

            {/* STEP 2: SELECT PERFUME SIZE */}
            <div ref={sizeStepRef}>
              <SizeStepCard
                sizes={sizes}
                selectedSize={selectedSize}
                onSelectSize={handleSelectSize}
              />
            </div>

            {/* STEP 3: SELECT OIL CONCENTRATION */}
            <OilStepCard
              selectedSize={selectedSize}
              compatibleOils={compatibleOils}
              selectedOil={selectedOil}
              onSelectOil={setSelectedOil}
            />

            {/* STEP 4: CHOOSE YOUR BOTTLE */}
            <BottleStepCard
              bottles={bottles}
              compatibleBottles={compatibleBottles}
              selectedSize={selectedSize}
              selectedBottle={selectedBottle}
              onSelectBottle={handleSelectBottle}
            />

            {/* QUANTITY */}
            <QuantityStepCard quantity={quantity} setQuantity={setQuantity} />
          </div>

          {/* RIGHT COLUMN: STEP 5 CUSTOMIZATION SUMMARY & STEP 6 ORDER */}
          <div className="lg:col-span-4 sticky top-24">
            <CustomizationSummaryCard
              selectedPerfume={selectedPerfume}
              selectedBottle={selectedBottle}
              selectedSize={selectedSize}
              selectedOil={selectedOil}
              quantity={quantity}
              totalPrice={totalPrice}
              validationError={validationError}
              addedNotice={addedNotice}
              canOrder={canOrder}
              onAddToCart={handleAddToCart}
              onWhatsAppOrder={handleWhatsAppOrder}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomPerfumePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-ivory flex items-center justify-center p-12">
          <div className="text-center">
            <Sparkles className="w-8 h-8 text-brand-gold animate-spin mx-auto mb-3" />
            <p className="text-sm font-serif font-bold text-brand-black uppercase tracking-wider">
              Loading Bespoke Studio...
            </p>
          </div>
        </div>
      }
    >
      <CustomPerfumeContent />
    </Suspense>
  );
}
