"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Gift, ShoppingBag, CheckCircle2, Sparkles, X, Eye } from "lucide-react";
import { GiftBundle } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/context/CartContext";

interface BundleCardProps {
  bundle: GiftBundle & { stockStatus?: { canPurchase: boolean; effectiveStock: number; reason?: string } };
}

export function BundleCard({ bundle }: BundleCardProps) {
  const { addGiftBundleToCart } = useCart();
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const canPurchase = bundle.stockStatus ? bundle.stockStatus.canPurchase : bundle.isAvailable && bundle.stockQuantity > 0;
  const effectivePrice = Number(bundle.bundlePrice) + Number(bundle.packagingCharge || 0);
  const savings = Math.max(0, Number(bundle.originalCombinedPrice) - Number(bundle.bundlePrice));

  return (
    <>
      <div className="group relative flex flex-col bg-white border border-brand-gold/40 rounded-2xl overflow-hidden shadow-sm hover:shadow-luxury transition-all duration-300">
        {/* Top Image */}
        <div className="relative aspect-square w-full overflow-hidden bg-brand-ivory-light">
          <Image
            src={bundle.coverImage || "/images/products/skincare-set.jpg"}
            alt={bundle.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />

          {/* Top Left Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
            <span className="inline-flex items-center gap-1 bg-brand-black text-brand-gold text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-brand-gold/40 shadow-sm">
              <Gift className="w-3 h-3" /> Gift Bundle
            </span>
            {bundle.discountPercentage > 0 && (
              <span className="inline-block w-fit bg-red-700 text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shadow-sm">
                Save {bundle.discountPercentage}%
              </span>
            )}
          </div>

          {/* Availability */}
          <span
            className={`absolute bottom-2.5 right-2.5 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full backdrop-blur-md ${
              canPurchase
                ? "bg-emerald-950/85 text-emerald-300 border border-emerald-500/40"
                : "bg-rose-950/85 text-rose-300 border border-rose-500/40"
            }`}
          >
            {canPurchase ? "● Ready to Gift" : "Out of Stock"}
          </span>
        </div>

        {/* Body */}
        <div className="flex flex-col flex-1 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-gold-dark">
            <span>{bundle.category} Gift Set</span>
            <span>{bundle.items.length} Products</span>
          </div>

          <h3 className="font-serif font-bold text-sm sm:text-base text-brand-black line-clamp-2">{bundle.name}</h3>

          {bundle.description && (
            <p className="text-xs text-brand-espresso/70 line-clamp-2 leading-relaxed">{bundle.description}</p>
          )}

          {/* Included Products */}
          <div className="p-2.5 rounded-xl bg-brand-ivory-light/70 border border-brand-beige/50 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-black block">
              Products Included:
            </span>
            <ul className="text-[11px] text-brand-espresso/85 space-y-0.5">
              {bundle.items.slice(0, 4).map((it) => (
                <li key={it.productId} className="truncate flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                  <span>
                    {it.quantity}× {it.productName}
                  </span>
                </li>
              ))}
              {bundle.items.length > 4 && (
                <li className="text-[10px] font-bold text-brand-gold-dark">
                  +{bundle.items.length - 4} more item(s)
                </li>
              )}
            </ul>
          </div>

          {!canPurchase && bundle.stockStatus?.reason && (
            <p className="text-[10px] text-rose-700 font-semibold">{bundle.stockStatus.reason}</p>
          )}

          {/* Pricing & CTA */}
          <div className="mt-auto pt-3 border-t border-brand-beige/40 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="font-sans font-bold text-lg text-brand-black">{formatPrice(effectivePrice)}</span>
                {bundle.originalCombinedPrice > bundle.bundlePrice && (
                  <span className="text-xs text-brand-espresso/45 line-through ml-2">
                    {formatPrice(bundle.originalCombinedPrice)}
                  </span>
                )}
              </div>
              {savings > 0 && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Save {formatPrice(savings)}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={!canPurchase}
                onClick={() => addGiftBundleToCart(bundle, 1)}
                className="flex-1 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-2.5 px-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> {canPurchase ? "Add Bundle" : "Unavailable"}
              </button>
              <button
                type="button"
                onClick={() => setShowDetailsModal(true)}
                className="p-2.5 rounded-xl border border-brand-beige hover:border-brand-gold text-brand-black"
                title="View Bundle Contents"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bundle Details Modal */}
      {showDetailsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-brand-gold/40 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-brand-beige/40 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark">
                  {bundle.category} • Gift Bundle
                </span>
                <h3 className="font-serif font-bold text-xl text-brand-black">{bundle.name}</h3>
              </div>
              <button type="button" onClick={() => setShowDetailsModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {bundle.description && <p className="text-xs text-brand-espresso/80 leading-relaxed">{bundle.description}</p>}

            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase text-brand-black">All Included Products:</h4>
              {bundle.items.map((it) => (
                <div
                  key={it.productId}
                  className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige/50 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-brand-black">
                      {it.quantity}× {it.productName}
                    </p>
                    <p className="text-[10px] text-brand-espresso/60">Individual Value: {formatPrice(it.unitPrice)} each</p>
                  </div>
                  <span className="font-bold text-brand-black">{formatPrice(it.unitPrice * it.quantity)}</span>
                </div>
              ))}
            </div>

            {bundle.giftPackagingInfo && (
              <div className="p-3 rounded-xl bg-brand-gold/10 border border-brand-gold/30 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                <span>{bundle.giftPackagingInfo}</span>
              </div>
            )}

            <div className="pt-3 border-t border-brand-beige/40 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-espresso/60 block">Bundle Price</span>
                <span className="font-sans font-bold text-xl text-brand-black">{formatPrice(effectivePrice)}</span>
                {bundle.originalCombinedPrice > bundle.bundlePrice && (
                  <span className="text-xs text-brand-espresso/45 line-through ml-2">
                    {formatPrice(bundle.originalCombinedPrice)}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={!canPurchase}
                onClick={() => {
                  addGiftBundleToCart(bundle, 1);
                  setShowDetailsModal(false);
                }}
                className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-5 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider disabled:opacity-40"
              >
                Add Bundle to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
