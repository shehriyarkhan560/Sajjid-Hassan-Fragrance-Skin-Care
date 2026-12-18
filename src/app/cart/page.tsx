"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, MessageCircle, Sparkles, ShieldCheck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store";
import { StoreSettings } from "@/types";

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, subtotal, shippingFee, total } = useCart();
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

  const handleWhatsAppCartOrder = () => {
    let message = `*SAJID HASSAN – FULL CART ORDER INQUIRY*\n----------------------------------------\n`;
    cart.forEach((item, idx) => {
      if (item.customPerfume) {
        message += `${idx + 1}. *CUSTOM SIGNATURE PERFUME*${item.customPerfume.basePerfumeName ? ` (${item.customPerfume.basePerfumeName})` : ""}\n   Collection: ${item.customPerfume.fragranceType}\n   Oil: ${item.customPerfume.oilQuantityLabel || item.customPerfume.oilConcentration}\n   Bottle: ${item.customPerfume.bottleName || "Standard"}\n   Size: ${item.customPerfume.bottleSize}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      } else if (item.giftBundle) {
        message += `${idx + 1}. *GIFT BUNDLE: ${item.giftBundle.name}*\n   Includes: ${item.giftBundle.items.map((bi) => `${bi.quantity}× ${bi.productName}`).join(", ")}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      } else if (item.testerSet) {
        message += `${idx + 1}. *TESTER SET: ${item.testerSet.name}*\n   Testers: ${item.testerSet.items.map((ti) => `${ti.quantity}× ${ti.productName} (${ti.sizeLabel})`).join(", ")}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      } else {
        message += `${idx + 1}. *${item.product?.name}*${item.variant?.name ? ` (${item.variant.name})` : ""}\n   Qty: ${item.quantity} × ${formatPrice(item.unitPrice)} = ${formatPrice(item.totalPrice)}\n\n`;
      }
    });

    message += `----------------------------------------\n*Subtotal:* ${formatPrice(subtotal)}\n*Delivery Fee:* ${formatPrice(shippingFee)}\n*Estimated Total:* ${formatPrice(total)}\n\nPlease advise regarding dispatch to my city!`;

    window.open(createWhatsAppChatUrl(message), "_blank");
  };

  if (cart.length === 0) {
    return (
      <div className="bg-brand-ivory min-h-screen py-20">
        <div className="max-w-2xl mx-auto px-4 text-center bg-white p-12 rounded-3xl border border-brand-beige/50 shadow-sm">
          <div className="w-20 h-20 rounded-full bg-brand-ivory-light flex items-center justify-center mx-auto text-brand-gold-dark mb-4">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <h1 className="font-serif font-bold text-2xl text-brand-black mb-2">Your Shopping Cart is Empty</h1>
          <p className="text-xs sm:text-sm text-brand-espresso/70 mb-8 max-w-md mx-auto">
            You haven&apos;t added any luxury perfumes, bakhoor burners, or beauty items to your cart yet.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/products"
              className="bg-brand-black hover:bg-brand-gold text-white hover:text-brand-black px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all"
            >
              Explore Products
            </Link>
            <Link
              href="/custom-perfume"
              className="border border-brand-gold text-brand-gold-dark hover:bg-brand-gold/10 px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-brand-gold" /> Custom Perfume
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-ivory min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif font-bold text-3xl sm:text-4xl text-brand-black mb-8">
          YOUR SHOPPING BAG ({cart.length} {cart.length === 1 ? "Item" : "Items"})
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Cart Items Table */}
          <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm divide-y divide-brand-beige/40">
            {cart.map((item) => (
              <div key={item.id} className="py-6 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-6">
                {/* Product Thumbnail */}
                <div className="relative w-28 h-28 rounded-2xl overflow-hidden bg-brand-ivory-light border border-brand-beige/40 flex-shrink-0">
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
                    alt={item.customPerfume?.basePerfumeName || item.giftBundle?.name || item.testerSet?.name || item.product?.name || "Product"}
                    fill
                    className="object-cover"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        {item.customPerfume ? (
                          <>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold-dark">
                              Handcrafted Custom Fragrance • {item.customPerfume.fragranceType}
                            </span>
                            <h3 className="font-serif font-bold text-lg text-brand-black">
                              {item.customPerfume.basePerfumeName || `Custom ${item.customPerfume.fragranceType}`}
                            </h3>
                            <div className="text-xs text-brand-espresso/70 mt-1 space-y-0.5">
                              <p>Final Size: <span className="font-semibold text-brand-black">{item.customPerfume.bottleSize}</span></p>
                              <p>Oil: <span className="font-semibold text-brand-black">{item.customPerfume.oilQuantityLabel || item.customPerfume.oilConcentration}</span></p>
                              {item.customPerfume.bottleName && (
                                <p>Bottle: <span className="font-semibold text-brand-black">{item.customPerfume.bottleName}</span></p>
                              )}
                            </div>
                          </>
                        ) : item.giftBundle ? (
                          <>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold-dark">
                              Gift Bundle • {item.giftBundle.category}
                            </span>
                            <h3 className="font-serif font-bold text-lg text-brand-black">
                              {item.giftBundle.name}
                            </h3>
                            <p className="text-xs text-brand-espresso/70 mt-1">
                              Includes: {item.giftBundle.items.map((bi) => `${bi.quantity}× ${bi.productName}`).join(", ")}
                            </p>
                          </>
                        ) : item.testerSet ? (
                          <>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold-dark">
                              Perfume Tester Set • {item.testerSet.collection}
                            </span>
                            <h3 className="font-serif font-bold text-lg text-brand-black">
                              {item.testerSet.name}
                            </h3>
                            <p className="text-xs text-brand-espresso/70 mt-1">
                              {item.testerSet.items.map((ti) => `${ti.quantity}× ${ti.productName} (${ti.sizeLabel})`).join(", ")}
                            </p>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold-dark">
                              {item.product?.brand}
                            </span>
                            <h3 className="font-serif font-bold text-lg text-brand-black">
                              {item.product?.name}
                            </h3>
                            {item.variant && (
                              <p className="text-xs text-brand-espresso/70 mt-1">
                                Option: <span className="font-semibold text-brand-black">{item.variant.name}</span>
                              </p>
                            )}
                          </>
                        )}
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-brand-espresso/40 hover:text-rose-600 transition-colors p-1"
                        title="Remove Item"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Quantity Stepper & Price */}
                  <div className="flex items-center justify-between pt-4 mt-2">
                    <div className="flex items-center border border-brand-beige rounded-xl bg-brand-ivory-light p-1">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-brand-black hover:text-brand-gold-dark font-bold text-sm"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-bold text-xs text-brand-black">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-brand-black hover:text-brand-gold-dark font-bold text-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-brand-espresso/50 block">Total</span>
                      <span className="font-sans font-bold text-base sm:text-lg text-brand-black">
                        {formatPrice(item.totalPrice)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary Box */}
          <div className="lg:col-span-4 bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-6">
            <h3 className="font-serif font-bold text-xl text-brand-black pb-4 border-b border-brand-beige/40">
              ORDER SUMMARY
            </h3>

            <div className="space-y-3 text-xs sm:text-sm text-brand-espresso/80">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-brand-black">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Shipping</span>
                <span className="font-bold text-brand-black">
                  {shippingFee === 0 ? <span className="text-emerald-700 font-bold">FREE</span> : formatPrice(shippingFee)}
                </span>
              </div>
              {shippingFee > 0 && (
                <p className="text-[11px] text-brand-gold-dark">
                  *Orders above Rs. {settings.freeShippingThreshold.toLocaleString()} enjoy FREE shipping in Karachi!
                </p>
              )}
              <div className="flex justify-between text-lg font-bold text-brand-black pt-4 border-t border-brand-beige/40">
                <span>Total</span>
                <span className="text-brand-gold-dark text-xl">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-2">
              <Link
                href="/checkout"
                className="w-full bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-4 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md group"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <button
                type="button"
                onClick={handleWhatsAppCartOrder}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-sans font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                <MessageCircle className="w-4 h-4" /> Order Cart on WhatsApp
              </button>
            </div>

            <div className="pt-4 border-t border-brand-beige/40 text-[11px] text-brand-espresso/70 space-y-2">
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Cash on Delivery available all over Pakistan.</span>
              </p>
              <p className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                <span>Packed with signature Sajid Hassan gift wrapping.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
