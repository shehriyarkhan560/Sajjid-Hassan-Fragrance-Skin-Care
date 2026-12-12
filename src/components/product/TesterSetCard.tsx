"use client";

import React, { useState } from "react";
import Image from "next/image";
import { FlaskConical, ShoppingBag, Eye, X, Sparkles, CheckCircle2 } from "lucide-react";
import { TesterSet } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/context/CartContext";

interface TesterSetCardProps {
  testerSet: TesterSet & { stockStatus?: { canPurchase: boolean; effectiveStock: number; reason?: string } };
}

export function TesterSetCard({ testerSet }: TesterSetCardProps) {
  const { addTesterSetToCart } = useCart();
  const [showDetails, setShowDetails] = useState(false);

  const canPurchase = testerSet.stockStatus
    ? testerSet.stockStatus.canPurchase
    : testerSet.isAvailable && testerSet.stockQuantity > 0;
  const totalTesters = testerSet.testerCount || testerSet.items.reduce((s, it) => s + it.quantity, 0);

  return (
    <>
      <div className="group relative flex flex-col bg-white border border-brand-gold/40 rounded-2xl overflow-hidden shadow-sm hover:shadow-luxury transition-all duration-300">
        <div className="relative aspect-square w-full overflow-hidden bg-brand-ivory-light">
          <Image
            src={testerSet.coverImage || "/images/products/custom-perfume.jpg"}
            alt={testerSet.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />

          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
            <span className="inline-flex items-center gap-1 bg-brand-black text-brand-gold text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-brand-gold/40 shadow-sm">
              <FlaskConical className="w-3 h-3" /> Tester Box ({totalTesters} Testers)
            </span>
            <span className="inline-block w-fit bg-brand-gold text-brand-black text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full shadow-sm">
              {testerSet.collection}
            </span>
          </div>

          <span
            className={`absolute bottom-2.5 right-2.5 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full backdrop-blur-md ${
              canPurchase
                ? "bg-emerald-950/85 text-emerald-300 border border-emerald-500/40"
                : "bg-rose-950/85 text-rose-300 border border-rose-500/40"
            }`}
          >
            {canPurchase ? "● In Stock" : "Out of Stock"}
          </span>
        </div>

        <div className="flex flex-col flex-1 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-gold-dark">
            <span>Perfume Discovery Box</span>
            <span>{totalTesters} Samples</span>
          </div>

          <h3 className="font-serif font-bold text-sm sm:text-base text-brand-black line-clamp-2">{testerSet.name}</h3>

          {testerSet.description && (
            <p className="text-xs text-brand-espresso/70 line-clamp-2 leading-relaxed">{testerSet.description}</p>
          )}

          {/* Included Perfumes + ML Sizes */}
          <div className="p-2.5 rounded-xl bg-brand-ivory-light/70 border border-brand-beige/50 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-black block">
              Perfumes Included ({testerSet.items.length}):
            </span>
            <ul className="text-[11px] text-brand-espresso/85 space-y-0.5 max-h-28 overflow-y-auto">
              {testerSet.items.map((it, idx) => (
                <li key={`${it.productId}-${idx}`} className="flex items-center justify-between gap-2">
                  <span className="truncate flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-brand-gold-dark flex-shrink-0" />
                    {it.quantity}× {it.productName}
                  </span>
                  <span className="font-bold text-brand-black flex-shrink-0 text-[10px]">{it.sizeLabel}</span>
                </li>
              ))}
            </ul>
          </div>

          {!canPurchase && testerSet.stockStatus?.reason && (
            <p className="text-[10px] text-rose-700 font-semibold">{testerSet.stockStatus.reason}</p>
          )}

          <div className="mt-auto pt-3 border-t border-brand-beige/40 space-y-2.5">
            <div className="flex items-baseline gap-2">
              <span className="font-sans font-bold text-lg text-brand-black">
                {formatPrice(testerSet.bundlePrice)}
              </span>
              {testerSet.originalPrice && testerSet.originalPrice > testerSet.bundlePrice && (
                <span className="text-xs text-brand-espresso/45 line-through">
                  {formatPrice(testerSet.originalPrice)}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={!canPurchase}
                onClick={() => addTesterSetToCart(testerSet, 1)}
                className="flex-1 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-2.5 px-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> {canPurchase ? "Add Tester Box" : "Unavailable"}
              </button>
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="p-2.5 rounded-xl border border-brand-beige hover:border-brand-gold text-brand-black"
                title="View Included Perfumes"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {showDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-brand-gold/40 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-brand-beige/40 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark">
                  {testerSet.collection} • {totalTesters}-Piece Tester Box
                </span>
                <h3 className="font-serif font-bold text-xl text-brand-black">{testerSet.name}</h3>
              </div>
              <button type="button" onClick={() => setShowDetails(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {testerSet.description && (
              <p className="text-xs text-brand-espresso/80 leading-relaxed">{testerSet.description}</p>
            )}

            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase text-brand-black">Included Perfume Testers:</h4>
              {testerSet.items.map((it, idx) => (
                <div
                  key={`${it.productId}-${idx}`}
                  className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige/50 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {it.imageUrl && (
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-brand-beige/50 flex-shrink-0">
                        <Image src={it.imageUrl} alt={it.productName} fill className="object-cover" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-brand-black truncate">{it.productName}</p>
                      <p className="text-[10px] text-brand-espresso/65">Quantity: {it.quantity}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-brand-black text-brand-gold font-bold text-[10px]">
                    {it.sizeLabel}
                  </span>
                </div>
              ))}
            </div>

            {testerSet.packagingDetails && (
              <div className="p-3 rounded-xl bg-brand-gold/10 border border-brand-gold/30 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                <span>{testerSet.packagingDetails}</span>
              </div>
            )}

            <div className="pt-3 border-t border-brand-beige/40 flex items-center justify-between">
              <span className="font-sans font-bold text-xl text-brand-black">
                {formatPrice(testerSet.bundlePrice)}
              </span>
              <button
                type="button"
                disabled={!canPurchase}
                onClick={() => {
                  addTesterSetToCart(testerSet, 1);
                  setShowDetails(false);
                }}
                className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-5 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider disabled:opacity-40"
              >
                Add Tester Box to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
