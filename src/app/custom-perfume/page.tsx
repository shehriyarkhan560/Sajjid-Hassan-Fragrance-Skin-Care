"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  Check,
  ShoppingBag,
  MessageCircle,
  ShieldCheck,
  Droplets,
  Search,
  X,
  Wind,
  Leaf,
  Coffee,
  Package,
  Ruler,
  AlertTriangle,
  Star,
  Clock,
  Info,
} from "lucide-react";
import {
  CustomPerfumeConfig,
  CustomPerfumeProduct,
  OilConcentrationOption,
  PerfumeBottle,
  PerfumeSizeOption,
} from "@/types";
import { formatPrice, createWhatsAppChatUrl, generateCustomPerfumeMessage } from "@/lib/utils";
import { useCart } from "@/context/CartContext";

// ============================================================
// COMPLETE PERFUME DETAILS & FRAGRANCE NOTES PANEL
// ============================================================
function CustomPerfumeDetailsPanel({ perfume }: { perfume: CustomPerfumeProduct }) {
  const [activeImg, setActiveImg] = useState(perfume.mainImage);
  useEffect(() => {
    setActiveImg(perfume.mainImage);
  }, [perfume.id, perfume.mainImage]);

  const gallery = [perfume.mainImage, ...(perfume.additionalImages || [])].filter(Boolean);

  return (
    <div className="mt-5 p-5 rounded-2xl bg-brand-ivory-light/80 border border-brand-gold/30 space-y-4 animate-fadeIn">
      <div className="flex flex-col sm:flex-row gap-5">
        {/* Image & Gallery */}
        <div className="sm:w-44 space-y-2 flex-shrink-0">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-brand-gold/40 bg-white">
            <Image src={activeImg} alt={perfume.name} fill className="object-cover" />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto">
              {gallery.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImg(img)}
                  className={`relative w-10 h-10 rounded-lg overflow-hidden border flex-shrink-0 ${
                    activeImg === img ? "border-brand-gold ring-2 ring-brand-gold/50" : "border-brand-beige"
                  }`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Notes */}
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-beige/60 pb-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark block">
                {perfume.brandName} • {perfume.perfumeType}
              </span>
              <h4 className="font-serif font-bold text-lg text-brand-black">{perfume.name}</h4>
            </div>
            {perfume.gender && (
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-black text-brand-gold">
                {perfume.gender}
              </span>
            )}
          </div>

          {perfume.description && (
            <p className="text-xs text-brand-espresso/85 leading-relaxed">{perfume.description}</p>
          )}
          {perfume.scentDescription && (
            <p className="text-xs text-brand-gold-dark font-medium">{perfume.scentDescription}</p>
          )}

          {/* Metadata pills */}
          <div className="flex flex-wrap gap-2 text-[11px]">
            {perfume.fragranceFamily && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-brand-beige font-semibold">
                Family: {perfume.fragranceFamily}
              </span>
            )}
            {perfume.fragranceCharacter && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-brand-beige font-semibold">
                Character: {perfume.fragranceCharacter}
              </span>
            )}
            {perfume.gender && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-brand-beige font-semibold">
                {perfume.gender}
              </span>
            )}
            {perfume.originalPerfumeReference && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-brand-beige font-semibold">
                Ref: {perfume.originalPerfumeReference}
              </span>
            )}
            {perfume.longevity && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-brand-beige font-semibold">
                <Clock className="w-3 h-3 text-brand-gold-dark" /> {perfume.longevity}
              </span>
            )}
            {perfume.sillage && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-brand-beige font-semibold">
                Sillage: {perfume.sillage}
              </span>
            )}
          </div>

          {/* Top / Middle / Base Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {perfume.topNotes?.length > 0 && (
              <div className="p-2.5 rounded-xl bg-white border border-brand-beige/60">
                <span className="text-[10px] font-bold uppercase text-brand-gold-dark flex items-center gap-1 mb-1">
                  <Wind className="w-3 h-3" /> Top Notes
                </span>
                <div className="flex flex-wrap gap-1">
                  {perfume.topNotes.map((n) => (
                    <span key={n} className="text-[11px] font-semibold bg-brand-gold/15 px-2 py-0.5 rounded-full">
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {perfume.middleNotes?.length > 0 && (
              <div className="p-2.5 rounded-xl bg-white border border-brand-beige/60">
                <span className="text-[10px] font-bold uppercase text-brand-gold-dark flex items-center gap-1 mb-1">
                  <Leaf className="w-3 h-3" /> Middle Notes
                </span>
                <div className="flex flex-wrap gap-1">
                  {perfume.middleNotes.map((n) => (
                    <span key={n} className="text-[11px] font-semibold bg-brand-ivory-light border border-brand-beige px-2 py-0.5 rounded-full">
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {perfume.baseNotes?.length > 0 && (
              <div className="p-2.5 rounded-xl bg-white border border-brand-beige/60">
                <span className="text-[10px] font-bold uppercase text-brand-gold-dark flex items-center gap-1 mb-1">
                  <Coffee className="w-3 h-3" /> Base Notes
                </span>
                <div className="flex flex-wrap gap-1">
                  {perfume.baseNotes.map((n) => (
                    <span key={n} className="text-[11px] font-semibold bg-brand-black text-brand-gold px-2 py-0.5 rounded-full">
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {perfume.additionalInfo && (
            <p className="text-[11px] text-brand-espresso/75 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-brand-gold-dark flex-shrink-0 mt-0.5" />
              <span>{perfume.additionalInfo}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN 6-STEP CUSTOMIZE YOUR PERFUME STUDIO
// ============================================================
function CustomPerfumeContent() {
  const searchParams = useSearchParams();
  const { addCustomPerfumeToCart } = useCart();

  // Dynamic data loaded from backend/Supabase
  const [perfumes, setPerfumes] = useState<CustomPerfumeProduct[]>([]);
  const [sizes, setSizes] = useState<PerfumeSizeOption[]>([]);
  const [oilOptions, setOilOptions] = useState<OilConcentrationOption[]>([]);
  const [bottles, setBottles] = useState<PerfumeBottle[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Selections
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPerfume, setSelectedPerfume] = useState<CustomPerfumeProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState<PerfumeSizeOption | null>(null);
  const [selectedOil, setSelectedOil] = useState<OilConcentrationOption | null>(null);
  const [selectedBottle, setSelectedBottle] = useState<PerfumeBottle | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const sizeStepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [perfRes, cfgRes] = await Promise.all([
          fetch("/api/custom-perfumes?activeOnly=true", { cache: "no-store" }),
          fetch("/api/custom-perfume/config?activeOnly=true", { cache: "no-store" }),
        ]);
        const perfData = await perfRes.json();
        const cfgData = await cfgRes.json();

        const loadedPerfumes: CustomPerfumeProduct[] = perfData.success ? perfData.perfumes || [] : [];
        const loadedSizes: PerfumeSizeOption[] = cfgData.success ? cfgData.sizes || [] : [];
        const loadedOils: OilConcentrationOption[] = cfgData.success ? cfgData.oilOptions || [] : [];
        const loadedBottles: PerfumeBottle[] = cfgData.success ? cfgData.bottles || [] : [];

        setPerfumes(loadedPerfumes);
        setSizes(loadedSizes);
        setOilOptions(loadedOils);
        setBottles(loadedBottles);

        // Pre-select from query param if present
        const paramSlug = searchParams.get("perfume");
        const paramType = searchParams.get("type");
        if (paramType && (paramType.includes("French") || paramType.includes("Arabic"))) {
          setTypeFilter(paramType.includes("Arabic") ? "Arabic Perfume" : "French Perfume");
        }
        if (paramSlug && loadedPerfumes.length > 0) {
          const match = loadedPerfumes.find((p) => p.slug === paramSlug || p.id === paramSlug);
          if (match) setSelectedPerfume(match);
        }

        // Default Step 2 Size (prefer 50 ML or first available)
        const defSize = loadedSizes.find((s) => s.sizeMl === 50) || loadedSizes[0] || null;
        setSelectedSize(defSize);

        // Default Step 3 Oil Concentration strictly matching defSize
        if (defSize) {
          const matchingOils = loadedOils.filter(
            (o) => o.sizeId === defSize.id || o.sizeMl === defSize.sizeMl
          );
          setSelectedOil(matchingOils[0] || null);

          // Default Step 4 Bottle with compatible capacity
          const compatBottle =
            loadedBottles.find((b) => b.capacityMl >= defSize.sizeMl) || null;
          setSelectedBottle(compatBottle);
        }
      } catch (err) {
        console.error("Failed to load Custom Perfume Studio:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [searchParams]);

  // Available concentration options strictly filtered by selected Perfume Size
  const compatibleOils = selectedSize
    ? oilOptions.filter((o) => o.sizeId === selectedSize.id || o.sizeMl === selectedSize.sizeMl)
    : [];

  // Handle Step 1: Select Perfume
  const handleSelectPerfume = (p: CustomPerfumeProduct) => {
    setSelectedPerfume(p);
    setValidationError(null);
    if (sizeStepRef.current) {
      sizeStepRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // Handle Step 2: Select Perfume Size -> updates Step 3 Oils & validates Step 4 Bottle capacity
  const handleSelectSize = (sz: PerfumeSizeOption) => {
    setSelectedSize(sz);
    setValidationError(null);

    const nextOils = oilOptions.filter((o) => o.sizeId === sz.id || o.sizeMl === sz.sizeMl);
    setSelectedOil(nextOils[0] || null);

    if (selectedBottle && selectedBottle.capacityMl < sz.sizeMl) {
      const nextBottle = bottles.find((b) => b.capacityMl >= sz.sizeMl) || null;
      setSelectedBottle(nextBottle);
    }
  };

  // Handle Step 4: Choose Your Bottle (validate capacity >= selected size)
  const handleSelectBottle = (b: PerfumeBottle) => {
    if (selectedSize && b.capacityMl < selectedSize.sizeMl) {
      setValidationError(
        `Bottle "${b.name}" (${b.capacityMl} ML) cannot accommodate ${selectedSize.label}. Please select a bottle with at least ${selectedSize.sizeMl} ML capacity.`
      );
      return;
    }
    setValidationError(null);
    setSelectedBottle(b);
  };

  // Dynamic Price Breakdown (from Admin-configured records)
  const perfumeBasePrice = selectedPerfume ? Number(selectedPerfume.price || 0) : 0;
  const sizeBasePrice = selectedSize ? Number(selectedSize.price || 0) : 0;
  const combinedBasePrice = perfumeBasePrice + sizeBasePrice;
  const concentrationPrice = selectedOil ? Number(selectedOil.price || 0) : 0;
  const bottleAdditionalPrice = selectedBottle ? Number(selectedBottle.additionalPrice || 0) : 0;

  const unitPrice = combinedBasePrice + concentrationPrice + bottleAdditionalPrice;
  const totalPrice = unitPrice * quantity;

  const isBottleCompatible =
    !selectedBottle || !selectedSize || selectedBottle.capacityMl >= selectedSize.sizeMl;
  const bottleRequiredButMissing = bottles.length > 0 && !selectedBottle;

  const canOrder =
    Boolean(selectedPerfume?.isAvailable) &&
    Boolean(selectedSize?.isAvailable) &&
    Boolean(selectedOil?.isAvailable) &&
    !bottleRequiredButMissing &&
    isBottleCompatible;

  const buildConfig = (): CustomPerfumeConfig => ({
    fragranceType: selectedPerfume?.perfumeType || "Custom Perfume",
    bottleSize: selectedSize?.label || "",
    oilConcentration: selectedOil?.quantityLabel || "",
    quantity,
    pricePerUnit: unitPrice,
    totalPrice,
    basePerfumeId: selectedPerfume?.id,
    basePerfumeName: selectedPerfume?.name,
    basePerfumeBrand: selectedPerfume?.brandName,
    basePerfumeImage: selectedPerfume?.mainImage,
    basePerfumeFragranceFamily: selectedPerfume?.fragranceFamily,
    topNotes: selectedPerfume?.topNotes || [],
    middleNotes: selectedPerfume?.middleNotes || [],
    baseNotes: selectedPerfume?.baseNotes || [],
    perfumeReferenceNumber: selectedPerfume?.originalPerfumeReference,
    oilOptionId: selectedOil?.id,
    oilQuantityLabel: selectedOil?.quantityLabel,
    oilConcentrationLabel: selectedOil?.concentrationLabel,
    oilPrice: concentrationPrice,
    bottleId: selectedBottle?.id,
    bottleName: selectedBottle?.name,
    bottleCapacityMl: selectedBottle?.capacityMl,
    bottleImage: selectedBottle?.imageUrl,
    bottlePrice: bottleAdditionalPrice,
    sizeOptionId: selectedSize?.id,
    sizeMl: selectedSize?.sizeMl,
    sizePrice: sizeBasePrice,
    basePerfumePrice: perfumeBasePrice,
    priceBreakdown: {
      basePerfumePrice: perfumeBasePrice,
      sizeBasePrice,
      oilPrice: concentrationPrice,
      bottlePrice: bottleAdditionalPrice,
      sizePrice: sizeBasePrice,
    },
  });

  const handleAddToCart = () => {
    if (!selectedPerfume) {
      setValidationError("Step 1: Please select a perfume first.");
      return;
    }
    if (!selectedSize) {
      setValidationError("Step 2: Please select a perfume size.");
      return;
    }
    if (!selectedOil) {
      setValidationError("Step 3: Please select an oil concentration.");
      return;
    }
    if (bottleRequiredButMissing || !isBottleCompatible) {
      setValidationError("Step 4: Please choose a compatible perfume bottle.");
      return;
    }
    setValidationError(null);
    addCustomPerfumeToCart(buildConfig());
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 3500);
  };

  const handleWhatsAppOrder = () => {
    if (!canOrder) {
      setValidationError("Please complete all required customization steps first.");
      return;
    }
    const msg = generateCustomPerfumeMessage(buildConfig());
    window.open(createWhatsAppChatUrl(msg), "_blank");
  };

  // Distinct perfume types present in custom perfumes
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

  return (
    <div className="min-h-screen bg-brand-ivory py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: STEPS 1 TO 4 + QUANTITY */}
          <div className="lg:col-span-8 space-y-8 min-w-0">
            {/* ── STEP 1: SELECT PERFUME ── */}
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

              {/* Perfumes Selection — Mobile horizontal swipeable rows grouped by Arabic & French (Part 6) */}
              {loading ? (
                <p className="text-xs text-brand-espresso/60 py-6 text-center">Loading bespoke perfumes...</p>
              ) : visiblePerfumes.length === 0 ? (
                <p className="text-xs text-brand-espresso/60 py-6 text-center">
                  No matching custom perfumes found.
                </p>
              ) : (() => {
                const renderPerfumeCard = (p: CustomPerfumeProduct, isMobileRow: boolean) => {
                  const isSel = selectedPerfume?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPerfume(p)}
                      className={`group relative rounded-2xl border-2 text-left overflow-hidden transition-all flex flex-col ${
                        isMobileRow
                          ? "w-[44vw] max-w-[190px] min-w-[150px] flex-shrink-0 snap-start"
                          : "w-full"
                      } ${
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
                          sizes="(max-width: 767px) 44vw, (max-width: 1024px) 30vw, 240px"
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
                            {isSel ? "✓ Selected" : "Select"}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                };

                // Group by verified collection type without forcing Arabic/French onto unclassified items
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
                  { key: "arabic", title: "ARABIC PERFUMES", subtitle: "Swipe left/right to explore", items: arabicGroup },
                  { key: "french", title: "FRENCH PERFUMES", subtitle: "Swipe left/right to explore", items: frenchGroup },
                  { key: "other", title: "OTHER PERFUMES", subtitle: "Swipe left/right to explore", items: otherGroup },
                ].filter((g) => g.items.length > 0);

                return (
                  <div className="space-y-6 min-w-0">
                    {groups.map((group) => (
                      <div key={group.key} className="space-y-2.5 min-w-0">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-1.5 h-4 rounded-full bg-brand-gold flex-shrink-0" />
                            <h4 className="font-serif font-bold text-xs sm:text-sm tracking-wider text-brand-black uppercase truncate">
                              {group.title}
                            </h4>
                            <span className="text-[10px] font-bold text-brand-gold-dark bg-brand-gold/15 px-2 py-0.5 rounded-full flex-shrink-0">
                              {group.items.length}
                            </span>
                          </div>
                          <span className="md:hidden text-[10px] font-medium text-brand-espresso/55 whitespace-nowrap">
                            Swipe →
                          </span>
                        </div>

                        {/* Mobile (< md): Touch-friendly horizontal scroll row with peek & snap */}
                        <div
                          className="md:hidden flex flex-nowrap overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth gap-3 pb-2 -mx-1 px-1 overscroll-x-contain touch-pan-x"
                          aria-label={`${group.title} horizontal selector`}
                        >
                          {group.items.map((p) => renderPerfumeCard(p, true))}
                        </div>

                        {/* Desktop & Laptop (>= md): Preserve 3-column grid */}
                        <div className="hidden md:grid md:grid-cols-3 gap-4">
                          {group.items.map((p) => renderPerfumeCard(p, false))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Selected Perfume Complete Details & Notes */}
              {selectedPerfume && <CustomPerfumeDetailsPanel perfume={selectedPerfume} />}
            </div>

            {/* ── STEP 2: SELECT PERFUME SIZE ── */}
            <div
              ref={sizeStepRef}
              className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-4"
            >
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center">
                    2
                  </span>
                  <div>
                    <h3 className="font-serif font-bold text-lg text-brand-black uppercase">SELECT PERFUME SIZE</h3>
                    <p className="text-xs text-brand-espresso/70">
                      Select your final perfume size first to see its calibrated oil concentration options.
                    </p>
                  </div>
                </div>
                <Ruler className="w-5 h-5 text-brand-gold" />
              </div>

              <div className="grid grid-cols-3 divide-x divide-brand-beige/70 rounded-2xl border border-brand-beige/70 bg-white overflow-hidden shadow-sm">
                {sizes.map((sz) => {
                  const isSel = selectedSize?.id === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => handleSelectSize(sz)}
                      aria-pressed={isSel}
                      className={`relative flex flex-col items-center justify-center px-2 pt-5 pb-3.5 sm:px-4 sm:py-4 text-center transition-all cursor-pointer ${
                        isSel
                          ? "bg-brand-black text-brand-gold shadow-inner"
                          : "bg-white hover:bg-brand-ivory-light text-brand-black"
                      }`}
                    >
                      {isSel && (
                        <span className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-brand-gold text-brand-black flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                        </span>
                      )}
                      <span className="font-serif font-bold text-sm sm:text-xl md:text-2xl whitespace-nowrap block">
                        {sz.label}
                      </span>
                      {sz.description && (
                        <span
                          className={`hidden sm:block text-[11px] mt-1 leading-snug line-clamp-2 ${
                            isSel ? "text-brand-ivory/75" : "text-brand-espresso/70"
                          }`}
                        >
                          {sz.description}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 3: SELECT OIL CONCENTRATION (STRICTLY DEPENDENT ON STEP 2 SIZE) ── */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-4">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center">
                    3
                  </span>
                  <div>
                    <h3 className="font-serif font-bold text-lg text-brand-black uppercase">
                      SELECT OIL CONCENTRATION
                    </h3>
                    <p className="text-xs text-brand-espresso/70">
                      Exact pure perfume oil concentrate options calibrated for{" "}
                      <strong>{selectedSize?.label || "selected size"}</strong>.
                    </p>
                  </div>
                </div>
                <Droplets className="w-5 h-5 text-brand-gold" />
              </div>

              {!selectedSize ? (
                <p className="text-xs text-brand-espresso/60 py-4">Please select a Perfume Size in Step 2 first.</p>
              ) : compatibleOils.length === 0 ? (
                <p className="text-xs text-rose-700 py-4">
                  No oil concentration options configured for {selectedSize.label}.
                </p>
              ) : (
                <div className="grid grid-flow-col auto-cols-fr divide-x divide-brand-beige/70 rounded-2xl border border-brand-beige/70 bg-white overflow-hidden shadow-sm">
                  {compatibleOils.map((opt) => {
                    const isSel = selectedOil?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedOil(opt)}
                        aria-pressed={isSel}
                        className={`relative flex flex-col items-center justify-center px-1.5 pt-5 pb-3.5 sm:px-4 sm:py-4 text-center transition-all cursor-pointer ${
                          isSel
                            ? "bg-brand-black text-brand-gold shadow-inner"
                            : "bg-white hover:bg-brand-ivory-light text-brand-black"
                        }`}
                      >
                        {isSel && (
                          <span className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-brand-gold text-brand-black flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                          </span>
                        )}
                        <h4 className="font-serif font-bold text-[11px] sm:text-base md:text-lg leading-tight px-0.5">
                          {opt.quantityLabel}
                        </h4>
                        {opt.description && (
                          <p
                            className={`hidden sm:block text-[11px] mt-1 leading-snug line-clamp-2 ${
                              isSel ? "text-brand-ivory/75" : "text-brand-espresso/70"
                            }`}
                          >
                            {opt.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── STEP 4: CHOOSE YOUR BOTTLE (ACTUAL ADMIN-UPLOADED PICTURES) ── */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-4">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center">
                    4
                  </span>
                  <div>
                    <h3 className="font-serif font-bold text-lg text-brand-black uppercase">CHOOSE YOUR BOTTLE</h3>
                    <p className="text-xs text-brand-espresso/70">
                      Click any available bottle picture below. Bottle capacity must hold at least{" "}
                      <strong>{selectedSize?.label || "your selected size"}</strong>.
                    </p>
                  </div>
                </div>
                <Package className="w-5 h-5 text-brand-gold" />
              </div>

              {bottles.length === 0 ? (
                <div className="p-6 rounded-2xl bg-brand-ivory-light/60 border border-dashed border-brand-beige text-center space-y-1">
                  <p className="text-xs font-bold text-brand-black">No bottle designs are currently uploaded.</p>
                  <p className="text-[11px] text-brand-espresso/70">
                    Bottle options uploaded in Admin Panel → Customize Your Perfume Management → Perfume Bottle Management will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {bottles.map((bot) => {
                    const isCompatible = !selectedSize || bot.capacityMl >= selectedSize.sizeMl;
                    const isSel = selectedBottle?.id === bot.id && isCompatible;

                    return (
                      <button
                        key={bot.id}
                        type="button"
                        disabled={!isCompatible}
                        onClick={() => handleSelectBottle(bot)}
                        className={`group relative rounded-2xl border-2 text-left overflow-hidden transition-all flex flex-col ${
                          !isCompatible
                            ? "opacity-45 border-brand-beige/40 bg-brand-ivory-light cursor-not-allowed"
                            : isSel
                            ? "border-brand-gold bg-brand-ivory-light ring-2 ring-brand-gold/50 shadow-md"
                            : "border-brand-beige/40 hover:border-brand-gold/60 bg-white"
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full bg-brand-ivory-light overflow-hidden">
                          <Image
                            src={bot.imageUrl}
                            alt={bot.name}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {isSel && (
                            <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-brand-gold text-brand-black flex items-center justify-center shadow-md">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                          <span className="absolute bottom-2.5 left-2.5 bg-brand-black/85 text-brand-gold text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                            {bot.capacityLabel || `${bot.capacityMl} ML`}
                          </span>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                          <div>
                            <h4 className="font-serif font-bold text-sm text-brand-black">{bot.name}</h4>
                            {bot.description && (
                              <p className="text-[11px] text-brand-espresso/70 mt-1 line-clamp-2">{bot.description}</p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-brand-beige/40 flex items-center justify-between text-xs">
                            <span className="text-[11px] font-semibold text-brand-espresso/70">
                              {bot.capacityLabel || `${bot.capacityMl} ML`}
                            </span>
                            {!isCompatible ? (
                              <span className="text-[10px] font-bold text-rose-700">
                                Too small for {selectedSize?.label}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold uppercase text-brand-gold-dark">
                                {isSel ? "✓ Selected" : "Select Bottle"}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* QUANTITY */}
            <div className="bg-white p-6 rounded-3xl border border-brand-beige/50 shadow-luxury flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-lg text-brand-black uppercase">QUANTITY</h3>
                <p className="text-xs text-brand-espresso/60">Number of customized bottles</p>
              </div>
              <div className="flex items-center border border-brand-beige rounded-2xl bg-brand-ivory-light p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center font-bold text-lg"
                >
                  -
                </button>
                <span className="w-12 text-center font-bold text-base">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-10 h-10 flex items-center justify-center font-bold text-lg"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN: STEP 5 CUSTOMIZATION SUMMARY & STEP 6 ORDER ── */}
          <div className="lg:col-span-4 sticky top-24">
            <div className="bg-brand-black text-white rounded-3xl p-6 sm:p-7 border border-brand-gold/40 shadow-2xl relative overflow-hidden space-y-4">
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-brand-gold-light via-brand-gold to-brand-gold-dark" />

              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-gold" />
                <h3 className="font-serif font-bold text-lg text-brand-ivory tracking-wider">
                  CUSTOMIZATION SUMMARY
                </h3>
              </div>

              {/* Selected Perfume + Main Image + Notes */}
              {selectedPerfume ? (
                <div className="p-3.5 rounded-2xl bg-white/5 border border-brand-gold/30 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border border-brand-gold/40">
                      <Image src={selectedPerfume.mainImage} alt={selectedPerfume.name} fill className="object-cover" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-brand-gold block">
                        {selectedPerfume.perfumeType}
                      </span>
                      <h5 className="font-serif font-bold text-sm text-white truncate">{selectedPerfume.name}</h5>
                      <p className="text-[10px] text-brand-ivory/65 truncate">{selectedPerfume.brandName}</p>
                    </div>
                  </div>
                  {(selectedPerfume.topNotes?.length > 0 ||
                    selectedPerfume.middleNotes?.length > 0 ||
                    selectedPerfume.baseNotes?.length > 0) && (
                    <div className="text-[10px] text-brand-ivory/80 space-y-1 pt-2 border-t border-white/10">
                      {selectedPerfume.topNotes?.length > 0 && (
                        <p>
                          <strong className="text-brand-gold">Top Notes:</strong> {selectedPerfume.topNotes.join(", ")}
                        </p>
                      )}
                      {selectedPerfume.middleNotes?.length > 0 && (
                        <p>
                          <strong className="text-brand-gold">Middle Notes:</strong>{" "}
                          {selectedPerfume.middleNotes.join(", ")}
                        </p>
                      )}
                      {selectedPerfume.baseNotes?.length > 0 && (
                        <p>
                          <strong className="text-brand-gold">Base Notes:</strong> {selectedPerfume.baseNotes.join(", ")}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-brand-ivory/60 italic">Select a perfume in Step 1 to begin.</p>
              )}

              {/* Selected Bottle Preview */}
              {selectedBottle && (
                <div className="p-3 rounded-2xl bg-white/5 border border-brand-gold/25 flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 border border-brand-gold/40">
                    <Image src={selectedBottle.imageUrl} alt={selectedBottle.name} fill className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase font-bold text-brand-gold block">
                      Selected Bottle ({selectedBottle.capacityLabel})
                    </span>
                    <h5 className="font-serif font-bold text-xs text-white truncate">{selectedBottle.name}</h5>
                  </div>
                </div>
              )}

              {/* Essential Selections (Clean, Minimal Summary) */}
              <div className="space-y-2.5 py-4 border-y border-brand-gold/20 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-brand-ivory/65">Perfume Size</span>
                  <span className="font-bold text-brand-gold">{selectedSize?.label || "—"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-brand-ivory/65">Oil Concentration</span>
                  <span className="font-bold text-white">{selectedOil?.quantityLabel || "—"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-brand-ivory/65">Quantity</span>
                  <span className="font-semibold text-white">
                    {quantity} {quantity === 1 ? "Bottle" : "Bottles"}
                  </span>
                </div>
              </div>

              {/* Single Prominent Final Total Price */}
              <div className="py-2 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-brand-gold block">
                    TOTAL PRICE
                  </span>
                  <span className="text-[11px] text-emerald-400 font-medium">
                    Includes luxury packaging
                  </span>
                </div>
                <span className="font-sans font-bold text-3xl sm:text-4xl text-brand-gold tracking-tight">
                  {formatPrice(totalPrice)}
                </span>
              </div>

              {validationError && (
                <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{validationError}</span>
                </div>
              )}

              {addedNotice && (
                <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-semibold text-center animate-fadeIn">
                  ✓ Customized Perfume added to your Cart!
                </div>
              )}

              {/* STEP 6: ADD TO CART / ORDER */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!canOrder}
                  className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-4 rounded-xl font-serif font-bold text-sm uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ShoppingBag className="w-4 h-4" /> ADD TO CART
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppOrder}
                  disabled={!canOrder}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-sans font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <MessageCircle className="w-4 h-4" /> ORDER VIA WHATSAPP
                </button>
              </div>

              <div className="pt-3 border-t border-brand-gold/15 text-[11px] text-brand-ivory/60 space-y-1">
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" /> Hand-blended at Ocean Mall, Clifton.
                </p>
              </div>
            </div>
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
