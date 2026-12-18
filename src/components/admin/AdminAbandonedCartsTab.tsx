"use client";

import React, { useState, useEffect } from "react";
import { ShoppingCart, MessageCircle, RefreshCw, CheckCircle2, Clock, Phone, Mail } from "lucide-react";
import { AbandonedCart } from "@/types";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

export function AdminAbandonedCartsTab() {
  const [carts, setCarts] = useState<AbandonedCart[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCarts = async () => {
    try {
      setIsLoading(true);
      const res = await adminFetch("/api/abandoned-carts");
      const data = await res.json();
      if (data.success && data.carts) {
        setCarts(data.carts);
      }
    } catch (e) {
      console.error("Fetch abandoned carts error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCarts();
  }, []);

  const handleToggleRecovered = async (cart: AbandonedCart) => {
    const updated = { ...cart, recovered: !cart.recovered };
    try {
      const res = await adminFetch("/api/abandoned-carts", {
        method: "POST",
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      if (data.success) {
        setCarts((prev) => prev.map((c) => (c.id === cart.id ? updated : c)));
      }
    } catch (err) {
      console.error("Toggle recovered error:", err);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Phase 9: Abandoned Cart Recovery
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Cart Abandonment Tracking & Recovery</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Identify visitors who initiated checkout but didn&apos;t complete. Offer personalized WhatsApp assistance or exclusive promo codes.
          </p>
        </div>

        <button
          onClick={fetchCarts}
          className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige/60 text-xs font-bold uppercase tracking-wider text-brand-espresso hover:text-brand-gold-dark transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </button>
      </div>

      {/* Carts List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">Loading abandoned checkouts...</div>
        ) : carts.length === 0 ? (
          <div className="p-12 text-center text-xs text-brand-espresso/60 bg-brand-ivory-light/20 rounded-2xl border border-dashed border-brand-beige">
            <ShoppingCart className="w-10 h-10 text-brand-gold mx-auto mb-2 opacity-50" />
            <p className="font-bold text-brand-black">No abandoned checkouts currently recorded</p>
            <p className="text-brand-espresso/60 mt-1">
              When customers enter their details at checkout and drop off without completing, their details will display here for recovery.
            </p>
          </div>
        ) : (
          carts.map((c) => (
            <div
              key={c.id}
              className={`p-5 rounded-2xl border transition-all space-y-3 ${
                c.recovered
                  ? "bg-emerald-50/40 border-emerald-200"
                  : "bg-brand-ivory-light/30 border-brand-beige/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-beige/30 pb-2">
                <div>
                  <span className="font-serif font-bold text-base text-brand-black">
                    {c.customerName || "Anonymous Shopper"}
                  </span>
                  <span className="text-xs text-brand-espresso/60 ml-3">
                    Abandoned: {new Date(c.abandonedAt).toLocaleString("en-PK")}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                      c.recovered
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : "bg-amber-50 text-amber-800 border-amber-300"
                    }`}
                  >
                    {c.recovered ? "Recovered Order" : "Pending Recovery"}
                  </span>
                  <button
                    onClick={() => handleToggleRecovered(c)}
                    className="text-xs font-semibold underline text-brand-espresso hover:text-brand-black ml-2"
                  >
                    {c.recovered ? "Mark Pending" : "Mark Recovered"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-brand-espresso/80">
                <div>
                  <span className="font-bold text-brand-black block uppercase text-[10px]">Contact Info:</span>
                  <p>{c.customerPhone || "Phone not entered"}</p>
                  <p>{c.customerEmail || "Email not entered"}</p>
                </div>

                <div>
                  <span className="font-bold text-brand-black block uppercase text-[10px]">Cart Subtotal:</span>
                  <p className="font-mono font-bold text-sm text-brand-gold-dark">{formatPrice(c.subtotal)}</p>
                  <p className="text-[11px] text-brand-espresso/60">{c.items.length} items left in cart</p>
                </div>

                <div className="flex items-center justify-end">
                  {c.customerPhone && (
                    <a
                      href={createWhatsAppChatUrl(
                        `Assalam-o-Alaikum ${c.customerName || "valued customer"}! We noticed you left some luxury fragrances in your cart at Sajid Hassan Fragrance. Can we help answer any questions or apply code LUXURY10 for 10% off?`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Recovery Message
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
