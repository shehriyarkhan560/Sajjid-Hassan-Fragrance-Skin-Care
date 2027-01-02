"use client";

import React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Sparkles, ShoppingBag, AlertTriangle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import {
  useCustomPerfumeStudioData,
  CustomPerfumeDetailsPanel,
  SizeStepCard,
  OilStepCard,
  BottleStepCard,
  QuantityStepCard,
  CustomizationSummaryCard,
} from "@/components/custom-perfume/CustomPerfumeParts";

export default function CustomizePerfumeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawSlug = Array.isArray(params?.slug) ? params.slug[0] : (params?.slug as string) || "";

  const {
    sizes,
    bottles,
    loading,
    selectedPerfume,
    selectedSize,
    selectedOil,
    setSelectedOil,
    selectedBottle,
    quantity,
    setQuantity,
    addedNotice,
    validationError,
    compatibleOils,
    compatibleBottles,
    totalPrice,
    canOrder,
    handleSelectSize,
    handleSelectBottle,
    handleAddToCart,
    handleWhatsAppOrder,
  } = useCustomPerfumeStudioData({ initialPerfumeSlug: rawSlug });

  const handleBack = () => {
    router.push("/custom-perfume");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-ivory flex items-center justify-center p-12">
        <div className="text-center">
          <Sparkles className="w-8 h-8 text-brand-gold animate-spin mx-auto mb-3" />
          <p className="text-sm font-serif font-bold text-brand-black uppercase tracking-wider">
            Loading Perfume Customizer...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedPerfume) {
    return (
      <div className="min-h-screen bg-brand-ivory py-16 px-4 flex items-center justify-center">
        <div className="bg-white rounded-3xl border border-brand-beige/60 shadow-luxury p-8 max-w-md w-full text-center space-y-4">
          <h1 className="font-serif text-2xl font-bold text-brand-black">Perfume Not Found</h1>
          <p className="text-xs text-brand-espresso/70">
            The custom perfume you requested could not be found or is currently unavailable.
          </p>
          <Link
            href="/custom-perfume"
            className="inline-flex items-center gap-2 bg-brand-black text-brand-gold px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Perfumes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-ivory pt-6 pb-28 md:py-12 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-brand-beige text-xs font-bold uppercase tracking-wider text-brand-black hover:border-brand-gold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-brand-gold-dark" /> Back to Perfumes
          </button>

          <span className="text-[11px] font-bold uppercase tracking-widest text-brand-gold-dark">
            Bespoke Studio
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* LEFT / MAIN FLOW */}
          <div className="lg:col-span-8 space-y-5 sm:space-y-8 min-w-0">
            {/* Perfume Image, Name & Collapsible Notes */}
            <div className="bg-white p-4 sm:p-6 rounded-3xl border border-brand-beige/50 shadow-luxury">
              <CustomPerfumeDetailsPanel perfume={selectedPerfume} collapsibleNotes />
            </div>

            {/* Step 1: Perfume Size */}
            <SizeStepCard
              sizes={sizes}
              selectedSize={selectedSize}
              onSelectSize={handleSelectSize}
              stepNumber={1}
            />

            {/* Step 2: Oil Concentration */}
            <OilStepCard
              selectedSize={selectedSize}
              compatibleOils={compatibleOils}
              selectedOil={selectedOil}
              onSelectOil={setSelectedOil}
              stepNumber={2}
            />

            {/* Step 3: Choose Your Bottle (Compact 2-column grid on mobile) */}
            <BottleStepCard
              bottles={bottles}
              compatibleBottles={compatibleBottles}
              selectedSize={selectedSize}
              selectedBottle={selectedBottle}
              onSelectBottle={handleSelectBottle}
              stepNumber={3}
              compactMobileGrid
            />

            {/* Quantity */}
            <QuantityStepCard quantity={quantity} setQuantity={setQuantity} />
          </div>

          {/* SUMMARY */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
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

      {/* MOBILE STICKY BOTTOM BAR (< 768px) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-brand-black border-t border-brand-gold/40 px-4 py-3 shadow-2xl">
        {validationError && (
          <div className="mb-2 px-3 py-1.5 rounded-lg bg-rose-950/90 border border-rose-500/50 text-rose-200 text-[11px] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{validationError}</span>
          </div>
        )}
        {addedNotice && (
          <div className="mb-2 px-3 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[11px] font-semibold text-center">
            ✓ Added to your Cart!
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold block">
              Total Price
            </span>
            <span className="font-sans font-bold text-xl text-white tracking-tight block">
              {formatPrice(totalPrice)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!canOrder}
            className="flex-1 max-w-[210px] bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3 px-4 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-4 h-4" /> ADD TO CART
          </button>
        </div>
      </div>
    </div>
  );
}
