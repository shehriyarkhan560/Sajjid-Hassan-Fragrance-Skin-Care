"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  Sparkles,
  Check,
  ShoppingBag,
  MessageCircle,
  ShieldCheck,
  Droplets,
  Wind,
  Leaf,
  Coffee,
  Package,
  Ruler,
  AlertTriangle,
  Clock,
  Info,
  ChevronDown,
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

export const CUSTOMIZE_LIST_STATE_KEY = "sh_customize_list_state";

export interface SavedCustomizeListState {
  typeFilter: string;
  searchQuery: string;
  scrollY: number;
}

export function useCustomPerfumeStudioData(options?: {
  initialPerfumeSlug?: string | null;
  initialType?: string | null;
}) {
  const { addCustomPerfumeToCart } = useCart();

  const [perfumes, setPerfumes] = useState<CustomPerfumeProduct[]>([]);
  const [sizes, setSizes] = useState<PerfumeSizeOption[]>([]);
  const [oilOptions, setOilOptions] = useState<OilConcentrationOption[]>([]);
  const [bottles, setBottles] = useState<PerfumeBottle[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedPerfume, setSelectedPerfume] = useState<CustomPerfumeProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState<PerfumeSizeOption | null>(null);
  const [selectedOil, setSelectedOil] = useState<OilConcentrationOption | null>(null);
  const [selectedBottle, setSelectedBottle] = useState<PerfumeBottle | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const initialSlug = options?.initialPerfumeSlug || null;

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        setLoading(true);
        const [perfRes, cfgRes] = await Promise.all([
          fetch("/api/custom-perfumes?activeOnly=true", { cache: "no-store" }),
          fetch("/api/custom-perfume/config?activeOnly=true", { cache: "no-store" }),
        ]);
        const perfData = await perfRes.json();
        const cfgData = await cfgRes.json();
        if (!active) return;

        const loadedPerfumes: CustomPerfumeProduct[] = perfData.success ? perfData.perfumes || [] : [];
        const loadedSizes: PerfumeSizeOption[] = cfgData.success ? cfgData.sizes || [] : [];
        const loadedOils: OilConcentrationOption[] = cfgData.success ? cfgData.oilOptions || [] : [];
        const loadedBottles: PerfumeBottle[] = cfgData.success ? cfgData.bottles || [] : [];

        setPerfumes(loadedPerfumes);
        setSizes(loadedSizes);
        setOilOptions(loadedOils);
        setBottles(loadedBottles);

        if (initialSlug && loadedPerfumes.length > 0) {
          const decoded = decodeURIComponent(initialSlug).toLowerCase();
          const match = loadedPerfumes.find(
            (p) => p.slug.toLowerCase() === decoded || p.id.toLowerCase() === decoded
          );
          if (match) setSelectedPerfume(match);
        }

        const defSize = loadedSizes.find((s) => s.sizeMl === 50) || loadedSizes[0] || null;
        setSelectedSize(defSize);

        if (defSize) {
          const matchingOils = loadedOils.filter(
            (o) => o.sizeId === defSize.id || o.sizeMl === defSize.sizeMl
          );
          setSelectedOil(matchingOils[0] || null);

          const compatBottle =
            loadedBottles.find((b) => b.capacityMl === defSize.sizeMl) || null;
          setSelectedBottle(compatBottle);
        }
      } catch (err) {
        console.error("Failed to load Custom Perfume Studio:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [initialSlug]);

  const compatibleOils = selectedSize
    ? oilOptions.filter((o) => o.sizeId === selectedSize.id || o.sizeMl === selectedSize.sizeMl)
    : [];

  const compatibleBottles = selectedSize
    ? bottles.filter((b) => b.capacityMl === selectedSize.sizeMl)
    : bottles;

  const handleSelectSize = (sz: PerfumeSizeOption) => {
    const isSameSize = selectedSize?.id === sz.id;
    setSelectedSize(sz);
    setValidationError(null);

    const nextOils = oilOptions.filter((o) => o.sizeId === sz.id || o.sizeMl === sz.sizeMl);
    setSelectedOil(nextOils[0] || null);

    if (!isSameSize) {
      setSelectedBottle(null);
    }
  };

  const handleSelectBottle = (b: PerfumeBottle) => {
    if (selectedSize && b.capacityMl !== selectedSize.sizeMl) {
      setValidationError(
        `Bottle "${b.name}" (${b.capacityMl} ML) does not match ${selectedSize.label}. Please select a ${selectedSize.label} bottle.`
      );
      return;
    }
    setValidationError(null);
    setSelectedBottle(b);
  };

  const perfumeBasePrice = selectedPerfume ? Number(selectedPerfume.price || 0) : 0;
  const sizeBasePrice = selectedSize ? Number(selectedSize.price || 0) : 0;
  const combinedBasePrice = perfumeBasePrice + sizeBasePrice;
  const concentrationPrice = selectedOil ? Number(selectedOil.price || 0) : 0;
  const bottleAdditionalPrice = selectedBottle ? Number(selectedBottle.additionalPrice || 0) : 0;

  const unitPrice = combinedBasePrice + concentrationPrice + bottleAdditionalPrice;
  const totalPrice = unitPrice * quantity;

  const isBottleCompatible =
    !selectedBottle || !selectedSize || selectedBottle.capacityMl === selectedSize.sizeMl;
  const bottleRequiredButMissing = compatibleBottles.length > 0 && !selectedBottle;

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

  return {
    perfumes,
    sizes,
    oilOptions,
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
    unitPrice,
    totalPrice,
    canOrder,
    handleSelectSize,
    handleSelectBottle,
    handleAddToCart,
    handleWhatsAppOrder,
  };
}

// ============================================================
// COMPLETE PERFUME DETAILS & FRAGRANCE NOTES PANEL
// ============================================================
export function CustomPerfumeDetailsPanel({
  perfume,
  collapsibleNotes = false,
}: {
  perfume: CustomPerfumeProduct;
  collapsibleNotes?: boolean;
}) {
  const [activeImg, setActiveImg] = useState(perfume.mainImage);
  const [notesOpen, setNotesOpen] = useState(!collapsibleNotes);

  useEffect(() => {
    setActiveImg(perfume.mainImage);
  }, [perfume.id, perfume.mainImage]);

  const gallery = [perfume.mainImage, ...(perfume.additionalImages || [])].filter(Boolean);
  const hasNotes =
    (perfume.topNotes?.length || 0) > 0 ||
    (perfume.middleNotes?.length || 0) > 0 ||
    (perfume.baseNotes?.length || 0) > 0;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-brand-ivory-light/80 border border-brand-gold/30 space-y-4 animate-fadeIn">
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
        {/* Image & Gallery */}
        <div className="sm:w-44 space-y-2 flex-shrink-0">
          <div className="relative aspect-square w-full max-w-[260px] mx-auto sm:max-w-none rounded-2xl overflow-hidden border border-brand-gold/40 bg-white">
            <Image src={activeImg} alt={perfume.name} fill className="object-cover" />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto justify-center sm:justify-start">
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
        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-beige/60 pb-2">
            <div className="min-w-0">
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

          {/* Collapsible / Always-open Top / Middle / Base Notes */}
          {hasNotes && (
            <div className="pt-1">
              {collapsibleNotes && (
                <button
                  type="button"
                  onClick={() => setNotesOpen((prev) => !prev)}
                  aria-expanded={notesOpen}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-brand-gold/40 text-xs font-bold uppercase tracking-wider text-brand-black"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-gold-dark" />
                    Fragrance Notes (Top / Middle / Base)
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-brand-gold-dark transition-transform duration-200 ${
                      notesOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}

              {notesOpen && (
                <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2.5 ${collapsibleNotes ? "pt-2.5" : ""}`}>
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
              )}
            </div>
          )}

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
// STEP 2: PERFUME SIZE
// ============================================================
export function SizeStepCard({
  sizes,
  selectedSize,
  onSelectSize,
  stepNumber = 2,
}: {
  sizes: PerfumeSizeOption[];
  selectedSize: PerfumeSizeOption | null;
  onSelectSize: (sz: PerfumeSizeOption) => void;
  stepNumber?: number;
}) {
  return (
    <div className="bg-white p-5 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-4">
      <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center flex-shrink-0">
            {stepNumber}
          </span>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-brand-black uppercase">SELECT PERFUME SIZE</h3>
            <p className="text-xs text-brand-espresso/70">
              Select your final perfume size first to see its calibrated oil concentration options.
            </p>
          </div>
        </div>
        <Ruler className="w-5 h-5 text-brand-gold flex-shrink-0" />
      </div>

      <div className="grid grid-cols-3 divide-x divide-brand-beige/70 rounded-2xl border border-brand-beige/70 bg-white overflow-hidden shadow-sm">
        {sizes.map((sz) => {
          const isSel = selectedSize?.id === sz.id;
          return (
            <button
              key={sz.id}
              type="button"
              onClick={() => onSelectSize(sz)}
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
  );
}

// ============================================================
// STEP 3: OIL CONCENTRATION
// ============================================================
export function OilStepCard({
  selectedSize,
  compatibleOils,
  selectedOil,
  onSelectOil,
  stepNumber = 3,
}: {
  selectedSize: PerfumeSizeOption | null;
  compatibleOils: OilConcentrationOption[];
  selectedOil: OilConcentrationOption | null;
  onSelectOil: (opt: OilConcentrationOption) => void;
  stepNumber?: number;
}) {
  return (
    <div className="bg-white p-5 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-4">
      <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center flex-shrink-0">
            {stepNumber}
          </span>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-brand-black uppercase">
              SELECT OIL CONCENTRATION
            </h3>
            <p className="text-xs text-brand-espresso/70">
              Exact pure perfume oil concentrate options calibrated for{" "}
              <strong>{selectedSize?.label || "selected size"}</strong>.
            </p>
          </div>
        </div>
        <Droplets className="w-5 h-5 text-brand-gold flex-shrink-0" />
      </div>

      {!selectedSize ? (
        <p className="text-xs text-brand-espresso/60 py-4">Please select a Perfume Size first.</p>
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
                onClick={() => onSelectOil(opt)}
                aria-pressed={isSel}
                className={`relative flex flex-col items-center justify-center min-w-0 px-1.5 pt-5 pb-3.5 sm:px-4 sm:py-4 text-center transition-all cursor-pointer ${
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
                <h4 className="font-serif font-bold text-[11px] sm:text-base md:text-lg leading-tight px-0.5 break-words w-full">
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
  );
}

// ============================================================
// STEP 4: CHOOSE YOUR BOTTLE
// ============================================================
export function BottleStepCard({
  bottles,
  compatibleBottles,
  selectedSize,
  selectedBottle,
  onSelectBottle,
  stepNumber = 4,
  compactMobileGrid = false,
}: {
  bottles: PerfumeBottle[];
  compatibleBottles: PerfumeBottle[];
  selectedSize: PerfumeSizeOption | null;
  selectedBottle: PerfumeBottle | null;
  onSelectBottle: (b: PerfumeBottle) => void;
  stepNumber?: number;
  compactMobileGrid?: boolean;
}) {
  return (
    <div className="bg-white p-5 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-luxury space-y-4">
      <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-brand-black text-brand-gold font-serif font-bold text-sm flex items-center justify-center flex-shrink-0">
            {stepNumber}
          </span>
          <div>
            <h3 className="font-serif font-bold text-base sm:text-lg text-brand-black uppercase">CHOOSE YOUR BOTTLE</h3>
            <p className="text-xs text-brand-espresso/70">
              Click any available bottle picture below. Showing bottles for{" "}
              <strong>{selectedSize?.label || "your selected size"}</strong>.
            </p>
          </div>
        </div>
        <Package className="w-5 h-5 text-brand-gold flex-shrink-0" />
      </div>

      {bottles.length === 0 ? (
        <div className="p-6 rounded-2xl bg-brand-ivory-light/60 border border-dashed border-brand-beige text-center space-y-1">
          <p className="text-xs font-bold text-brand-black">No bottle designs are currently uploaded.</p>
          <p className="text-[11px] text-brand-espresso/70">
            Bottle options uploaded in Admin Panel → Customize Your Perfume Management → Perfume Bottle Management will appear here automatically.
          </p>
        </div>
      ) : compatibleBottles.length === 0 ? (
        <div className="p-6 rounded-2xl bg-brand-ivory-light/60 border border-dashed border-brand-beige text-center space-y-1">
          <p className="text-xs font-bold text-brand-black">
            No bottles available for {selectedSize?.label || "this size"}.
          </p>
          <p className="text-[11px] text-brand-espresso/70">
            Please select another perfume size or upload a matching {selectedSize?.label} bottle in the Admin Panel.
          </p>
        </div>
      ) : (
        <div
          className={
            compactMobileGrid
              ? "grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4"
              : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          }
        >
          {compatibleBottles.map((bot) => {
            const isSel = selectedBottle?.id === bot.id;

            return (
              <button
                key={bot.id}
                type="button"
                onClick={() => onSelectBottle(bot)}
                className={`group relative rounded-2xl border-2 text-left overflow-hidden transition-all flex flex-col ${
                  isSel
                    ? "border-brand-gold bg-brand-ivory-light ring-2 ring-brand-gold/50 shadow-md"
                    : "border-brand-beige/40 hover:border-brand-gold/60 bg-white"
                }`}
              >
                <div
                  className={`relative w-full bg-brand-ivory-light overflow-hidden ${
                    compactMobileGrid ? "aspect-square sm:aspect-[4/3]" : "aspect-[4/3]"
                  }`}
                >
                  <Image
                    src={bot.imageUrl}
                    alt={bot.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {isSel && (
                    <span className="absolute top-2 right-2 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-brand-gold text-brand-black flex items-center justify-center shadow-md">
                      <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                    </span>
                  )}
                  <span className="absolute bottom-2 left-2 bg-brand-black/85 text-brand-gold text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {bot.capacityLabel || `${bot.capacityMl} ML`}
                  </span>
                </div>

                <div className={`${compactMobileGrid ? "p-2.5 sm:p-4" : "p-4"} flex-1 flex flex-col justify-between space-y-1.5 sm:space-y-2`}>
                  <div>
                    <h4 className={`font-serif font-bold text-brand-black ${compactMobileGrid ? "text-xs sm:text-sm line-clamp-2" : "text-sm"}`}>
                      {bot.name}
                    </h4>
                    {bot.description && (
                      <p className={`text-[11px] text-brand-espresso/70 mt-1 line-clamp-2 ${compactMobileGrid ? "hidden sm:block" : ""}`}>
                        {bot.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-1.5 sm:pt-2 border-t border-brand-beige/40 flex items-center justify-between text-xs gap-1">
                    <span className="text-[10px] sm:text-[11px] font-semibold text-brand-espresso/70">
                      {bot.capacityLabel || `${bot.capacityMl} ML`}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase text-brand-gold-dark whitespace-nowrap">
                      {isSel ? "✓ Selected" : "Select"}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================
// QUANTITY CARD
// ============================================================
export function QuantityStepCard({
  quantity,
  setQuantity,
}: {
  quantity: number;
  setQuantity: React.Dispatch<React.SetStateAction<number>>;
}) {
  return (
    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-brand-beige/50 shadow-luxury flex items-center justify-between">
      <div>
        <h3 className="font-serif font-bold text-base sm:text-lg text-brand-black uppercase">QUANTITY</h3>
        <p className="text-xs text-brand-espresso/60">Number of customized bottles</p>
      </div>
      <div className="flex items-center border border-brand-beige rounded-2xl bg-brand-ivory-light p-1">
        <button
          type="button"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          className="w-10 h-10 flex items-center justify-center font-bold text-lg"
          aria-label="Decrease quantity"
        >
          -
        </button>
        <span className="w-12 text-center font-bold text-base">{quantity}</span>
        <button
          type="button"
          onClick={() => setQuantity((q) => q + 1)}
          className="w-10 h-10 flex items-center justify-center font-bold text-lg"
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>
    </div>
  );
}

// ============================================================
// CUSTOMIZATION SUMMARY CARD
// ============================================================
export function CustomizationSummaryCard({
  selectedPerfume,
  selectedBottle,
  selectedSize,
  selectedOil,
  quantity,
  totalPrice,
  validationError,
  addedNotice,
  canOrder,
  onAddToCart,
  onWhatsAppOrder,
}: {
  selectedPerfume: CustomPerfumeProduct | null;
  selectedBottle: PerfumeBottle | null;
  selectedSize: PerfumeSizeOption | null;
  selectedOil: OilConcentrationOption | null;
  quantity: number;
  totalPrice: number;
  validationError: string | null;
  addedNotice: boolean;
  canOrder: boolean;
  onAddToCart: () => void;
  onWhatsAppOrder: () => void;
}) {
  return (
    <div className="bg-brand-black text-white rounded-3xl p-6 sm:p-7 border border-brand-gold/40 shadow-2xl relative overflow-hidden space-y-4">
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-brand-gold-light via-brand-gold to-brand-gold-dark" />

      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-brand-gold" />
        <h3 className="font-serif font-bold text-lg text-brand-ivory tracking-wider">
          CUSTOMIZATION SUMMARY
        </h3>
      </div>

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

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!canOrder}
          className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-4 rounded-xl font-serif font-bold text-sm uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ShoppingBag className="w-4 h-4" /> ADD TO CART
        </button>

        <button
          type="button"
          onClick={onWhatsAppOrder}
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
  );
}
