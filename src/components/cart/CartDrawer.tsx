"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, MessageCircle, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store";
import { StoreSettings } from "@/types";

export function CartDrawer() {
  const { cart, removeFromCart, updateQuantity, isCartOpen, setIsCartOpen, subtotal, shippingFee, total } = useCart();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  useEffect(() => {
    const loadSettings = () => {
      fetch("/api/settings", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data?.success && data.settings) setSettings(data.settings);
        })
        .catch(() => {});
    };
    loadSettings();
    window.addEventListener("sh_settings_updated", loadSettings);
    return () => window.removeEventListener("sh_settings_updated", loadSettings);
  }, []);

  if (!isCartOpen) return null;

  const freeShippingNeeded = Math.max(0, settings.freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / settings.freeShippingThreshold) * 100);

  const handleWhatsAppCartOrder = () => {
    let message = `*SAJID HASSAN – QUICK CART INQUIRY & ORDER*\n----------------------------------------\n`;
    cart.forEach((item, idx) => {
      if (item.customPerfume) {
        message += `${idx + 1}. *CUSTOM PERFUME BLEND*${item.customPerfume.basePerfumeName ? ` (${item.customPerfume.basePerfumeName})` : ""}\n   Collection: ${item.customPerfume.fragranceType}\n   Oil: ${item.customPerfume.oilQuantityLabel || item.customPerfume.oilConcentration}\n   Bottle: ${item.customPerfume.bottleName || "Standard"}\n   Size: ${item.customPerfume.bottleSize}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      } else if (item.giftBundle) {
        message += `${idx + 1}. *GIFT BUNDLE: ${item.giftBundle.name}*\n   Items: ${item.giftBundle.items.map((bi) => `${bi.quantity}x ${bi.productName}`).join(", ")}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      } else if (item.testerSet) {
        message += `${idx + 1}. *TESTER SET: ${item.testerSet.name}*\n   Testers: ${item.testerSet.items.map((ti) => `${ti.quantity}x ${ti.productName} (${ti.sizeLabel})`).join(", ")}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      } else {
        message += `${idx + 1}. *${item.product?.name}*${item.variant?.name ? ` (${item.variant.name})` : ""}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      }
    });

    message += `----------------------------------------\n*Subtotal:* ${formatPrice(subtotal)}\n*Delivery Fee:* ${formatPrice(shippingFee)}\n*Estimated Total:* ${formatPrice(total)}\n\nPlease let me know the estimated delivery time to Karachi/Pakistan!`;

    window.open(createWhatsAppChatUrl(message), "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="fixed inset-0 bg-brand-black/70 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex">
        <div className="w-screen max-w-md sm:max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-5 bg-brand-black text-white flex items-center justify-between border-b border-brand-gold/30">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-brand-gold" />
              <h2 className="font-serif font-bold text-lg tracking-wider text-brand-ivory">SHOPPING CART</h2>
              <span className="text-xs bg-brand-gold text-brand-black font-bold px-2 py-0.5 rounded-full">
                {cart.length}
              </span>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="text-brand-ivory/70 hover:text-white p-1 rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="bg-brand-ivory-light px-5 py-3 border-b border-brand-beige/30">
            {freeShippingNeeded > 0 ? (
              <p className="text-xs text-brand-black font-medium">
                Add <span className="font-bold text-brand-gold-dark">{formatPrice(freeShippingNeeded)}</span> more for{" "}
                <span className="font-bold text-emerald-700">FREE SHIPPING</span> in Karachi!
              </p>
            ) : (
              <p className="text-xs text-emerald-800 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-gold" /> Congratulations! You unlocked FREE SHIPPING!
              </p>
            )}
            <div className="w-full bg-brand-beige/40 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-brand-gold h-full rounded-full transition-all duration-500"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-brand-beige/30">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 rounded-full bg-brand-ivory-light flex items-center justify-center text-brand-espresso/40 mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-lg font-bold text-brand-black mb-1">Your cart is empty</h3>
                <p className="text-xs text-brand-espresso/60 max-w-xs mb-6">
                  Explore our luxury perfumes, royal bakhoor, and skincare collections to begin.
                </p>
                <Link
                  href="/products"
                  onClick={() => setIsCartOpen(false)}
                  className="bg-brand-black hover:bg-brand-gold text-white hover:text-brand-black font-semibold text-xs uppercase tracking-widest px-6 py-3 rounded-lg transition-colors"
                >
                  Explore Collection
                </Link>
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="py-4 flex gap-4">
                  {/* Thumbnail */}
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-brand-ivory-light flex-shrink-0 border border-brand-beige/40">
                    <Image
                      src={
                        item.customPerfume
                          ? item.customPerfume.bottleImage || item.customPerfume.basePerfumeImage || "/images/products/custom-perfume.jpg"
                          : item.giftBundle
                          ? item.giftBundle.coverImage || "/images/products/skincare-set.jpg"
                          : item.testerSet
                          ? item.testerSet.coverImage || "/images/products/custom-perfume.jpg"
                          : item.product?.images?.[0] || "/images/products/imported-perfume.jpg"
                      }
                      alt={
                        item.customPerfume?.basePerfumeName ||
                        item.giftBundle?.name ||
                        item.testerSet?.name ||
                        item.product?.name ||
                        "Product"
                      }
                      fill
                      className="object-cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        {item.customPerfume ? (
                          <div>
                            <span className="text-[10px] font-bold text-brand-gold-dark tracking-wider uppercase">
                              Signature Blend • {item.customPerfume.fragranceType}
                            </span>
                            <h4 className="font-serif font-bold text-sm text-brand-black">
                              {item.customPerfume.basePerfumeName || `Custom ${item.customPerfume.fragranceType}`}
                            </h4>
                          </div>
                        ) : item.giftBundle ? (
                          <div>
                            <span className="text-[10px] font-bold text-brand-gold-dark tracking-wider uppercase">
                              Gift Bundle • {item.giftBundle.category}
                            </span>
                            <h4 className="font-serif font-bold text-sm text-brand-black line-clamp-1">
                              {item.giftBundle.name}
                            </h4>
                          </div>
                        ) : item.testerSet ? (
                          <div>
                            <span className="text-[10px] font-bold text-brand-gold-dark tracking-wider uppercase">
                              Tester Box • {item.testerSet.collection}
                            </span>
                            <h4 className="font-serif font-bold text-sm text-brand-black line-clamp-1">
                              {item.testerSet.name}
                            </h4>
                          </div>
                        ) : (
                          <h4 className="font-serif font-bold text-sm text-brand-black line-clamp-1">
                            {item.product?.name}
                          </h4>
                        )}
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-brand-espresso/40 hover:text-rose-600 transition-colors p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Variant / Custom Specs / Bundle / Tester Specs */}
                      {item.customPerfume ? (
                        <div className="text-[11px] text-brand-espresso/70 mt-0.5 space-y-0.5">
                          <p>Size: <span className="font-semibold text-brand-black">{item.customPerfume.bottleSize}</span></p>
                          <p>Oil: <span className="font-semibold text-brand-black">{item.customPerfume.oilQuantityLabel || item.customPerfume.oilConcentration}</span></p>
                          {item.customPerfume.bottleName && (
                            <p>Bottle: <span className="font-semibold text-brand-black">{item.customPerfume.bottleName}</span></p>
                          )}
                        </div>
                      ) : item.giftBundle ? (
                        <p className="text-[11px] text-brand-espresso/70 mt-0.5 line-clamp-2">
                          Includes: {item.giftBundle.items.map((bi) => `${bi.quantity}× ${bi.productName}`).join(", ")}
                        </p>
                      ) : item.testerSet ? (
                        <p className="text-[11px] text-brand-espresso/70 mt-0.5 line-clamp-2">
                          Includes {item.testerSet.testerCount} testers: {item.testerSet.items.map((ti) => `${ti.productName} (${ti.sizeLabel})`).join(", ")}
                        </p>
                      ) : item.variant ? (
                        <p className="text-[11px] text-brand-espresso/70 mt-0.5">
                          Option: <span className="font-semibold text-brand-black">{item.variant.name}</span>
                        </p>
                      ) : null}
                    </div>

                    {/* Stepper & Price */}
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-brand-beige rounded-lg bg-brand-ivory-card">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-1 hover:text-brand-gold-dark transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-brand-black">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1 hover:text-brand-gold-dark transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-sans font-bold text-sm text-brand-black">
                        {formatPrice(item.totalPrice)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout */}
          {cart.length > 0 && (
            <div className="p-5 border-t border-brand-beige/40 bg-brand-ivory-card space-y-3">
              <div className="space-y-1.5 text-xs text-brand-espresso/80">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-brand-black">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Delivery</span>
                  <span className="font-bold text-brand-black">
                    {shippingFee === 0 ? <span className="text-emerald-700">FREE</span> : formatPrice(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-brand-black pt-2 border-t border-brand-beige/40">
                  <span>Total</span>
                  <span className="text-brand-gold-dark">{formatPrice(total)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="w-full bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-3.5 rounded-xl font-serif font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md group"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              {/* WhatsApp Quick Order Button */}
              <button
                onClick={handleWhatsAppCartOrder}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                <MessageCircle className="w-4 h-4" /> Order Cart on WhatsApp
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
