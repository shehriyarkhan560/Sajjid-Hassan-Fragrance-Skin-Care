"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, MessageCircle, ArrowRight, ShoppingBag, MapPin, Phone, Sparkles } from "lucide-react";
import { getOrderById } from "@/lib/store";
import { Order } from "@/types";
import { formatPrice, createWhatsAppChatUrl, generateOrderWhatsAppMessage, STORE_PHONE_DISPLAY } from "@/lib/utils";

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber");

  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (orderNumber) {
      const found = getOrderById(orderNumber);
      if (found) {
        setOrder(found);
      }
    }
  }, [orderNumber]);

  const handleSendToWhatsApp = () => {
    if (!order) return;
    const msg = generateOrderWhatsAppMessage(order);
    window.open(createWhatsAppChatUrl(msg), "_blank");
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6">
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-brand-beige/50 shadow-luxury text-center space-y-6">
        {/* Success Check Icon */}
        <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border-2 border-emerald-200">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-1">
            Order Confirmed & Received
          </span>
          <h1 className="font-serif font-bold text-3xl sm:text-4xl text-brand-black">
            THANK YOU FOR YOUR ORDER!
          </h1>
          <p className="text-xs sm:text-sm text-brand-espresso/70 mt-2 max-w-lg mx-auto">
            Your order has been recorded into our system. Our team at Ocean Mall, Clifton is preparing your signature fragrance package.
          </p>
        </div>

        {/* Order Details Banner */}
        <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 inline-flex flex-col sm:flex-row items-center justify-center gap-4 text-xs font-semibold text-brand-black">
          <span>Order Number: <strong className="font-serif text-brand-gold-dark text-sm">{orderNumber || "SH-2026-CONFIRMED"}</strong></span>
          <span className="hidden sm:inline">•</span>
          <span>Status: <strong className="text-emerald-700 uppercase">Pending Confirmation</strong></span>
          <span className="hidden sm:inline">•</span>
          <span>Est. Delivery: <strong>1 - 3 Days</strong></span>
        </div>

        {/* WhatsApp Direct Confirmation Button */}
        {order && (
          <div className="p-6 rounded-2xl bg-emerald-950/10 border border-emerald-500/30 text-left space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <h4 className="font-serif font-bold text-sm text-brand-black">
                Fast-Track Your Dispatch Via WhatsApp
              </h4>
            </div>
            <p className="text-xs text-brand-espresso/80">
              Click the button below to send your order summary directly to our WhatsApp Concierge ({STORE_PHONE_DISPLAY}) for instant confirmation and dispatch updates.
            </p>
            <button
              type="button"
              onClick={handleSendToWhatsApp}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
            >
              <MessageCircle className="w-4 h-4" /> Send Order Details to WhatsApp
            </button>
          </div>
        )}

        {/* Ordered Items Summary */}
        {order && (
          <div className="text-left border-t border-brand-beige/40 pt-6 space-y-4">
            <h3 className="font-serif font-bold text-base text-brand-black">Order Summary</h3>
            <div className="space-y-3 divide-y divide-brand-beige/30">
              {order.items.map((item, idx) => (
                <div key={idx} className="pt-2 first:pt-0 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-brand-black">{item.productName}</p>
                    {item.variantDetails && (
                      <p className="text-[11px] text-brand-espresso/60">Option: {item.variantDetails}</p>
                    )}
                    <p className="text-[11px] text-brand-espresso/60">
                      Qty: {item.quantity} × {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-bold font-sans text-brand-black">{formatPrice(item.totalPrice)}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-brand-beige/40 space-y-1.5 text-xs text-brand-espresso/80">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-brand-black">{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Fee</span>
                <span className="font-bold text-brand-black">
                  {order.shippingFee === 0 ? "FREE" : formatPrice(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-brand-black pt-2 border-t border-brand-beige/40">
                <span>Grand Total</span>
                <span className="text-brand-gold-dark text-base">{formatPrice(order.totalAmount)}</span>
              </div>
            </div>

            {/* Delivery Details */}
            <div className="pt-4 border-t border-brand-beige/40 text-xs text-brand-espresso/80">
              <p className="font-bold text-brand-black mb-1">Delivering To:</p>
              <p>{order.customerName} ({order.customerPhone})</p>
              <p>{order.deliveryAddress}, {order.city}</p>
              <p className="mt-1 font-semibold text-brand-gold-dark">Payment: {order.paymentMethod}</p>
            </div>
          </div>
        )}

        {/* Action CTAs */}
        <div className="pt-6 border-t border-brand-beige/40 flex flex-wrap justify-center gap-4">
          <Link
            href={`/track-order?orderNumber=${orderNumber || ""}`}
            className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5"
          >
            Track Order Live →
          </Link>
          <Link
            href="/products"
            className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all"
          >
            Continue Shopping
          </Link>
          <Link
            href="/account"
            className="border border-brand-beige hover:border-brand-gold px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider text-brand-black transition-all"
          >
            View Order History
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-16">
      <Suspense fallback={<div className="text-center py-20 text-xs text-brand-espresso/60">Loading order receipt...</div>}>
        <OrderSuccessContent />
      </Suspense>
    </div>
  );
}
