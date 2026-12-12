"use client";

import React, { useState } from "react";
import { Truck, CheckCircle2, ShieldCheck, MapPin, Building2, Globe, ExternalLink, Save } from "lucide-react";
import { getStoreSettings, saveStoreSettings } from "@/lib/store";
import { formatPrice } from "@/lib/utils";

export function AdminShippingTab() {
  const [settings, setSettings] = useState(getStoreSettings());
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveStoreSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const courierPartners = [
    {
      name: "TCS Express",
      coverage: "Nationwide (All Major Cities & Remote Areas)",
      speed: "1-2 Business Days",
      apiStatus: "Integrated Architecture Ready (Sandbox/Production Webhook API)",
      endpoint: "https://apis.tcsexpress.com/rest/tracking",
    },
    {
      name: "Leopards Courier",
      coverage: "Karachi, Lahore, Islamabad, Multan, Faisalabad, Peshawar, Quetta",
      speed: "1-3 Business Days",
      apiStatus: "Integrated Architecture Ready (Consignment Booking API)",
      endpoint: "https://merchant.leopardscourier.com/api/track",
    },
    {
      name: "Trax Logistics (E-Commerce COD)",
      coverage: "Pakistani E-commerce Specialist (Cash on Delivery)",
      speed: "1-2 Days Karachi / 2-3 Days Nationwide",
      apiStatus: "Integrated Architecture Ready (Auto-Waybill & Courier Status Sync)",
      endpoint: "https://trax.pk/api/tracking",
    },
    {
      name: "PostEx (Instant COD Settlement)",
      coverage: "Over 500+ postal zones across Pakistan",
      speed: "Fast E-commerce Dispatch",
      apiStatus: "Integrated Architecture Ready (API Key Authentication)",
      endpoint: "https://api.postex.pk/services/integration/api/order/v1/track-order",
    },
  ];

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-8">
      {/* Header */}
      <div className="border-b border-brand-beige/40 pb-5">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
          Phase 4: Advanced Shipping & Logistics
        </span>
        <h3 className="font-serif font-bold text-2xl text-brand-black">Shipping & Courier Management</h3>
        <p className="text-xs text-brand-espresso/70 mt-0.5">
          Configure Karachi local rates, nationwide delivery rates, free shipping thresholds, and Pakistani courier API integrations (TCS, Leopards, Trax, PostEx).
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Delivery configurations updated and applied to customer checkout!</span>
        </div>
      )}

      {/* Shipping Rate Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <h4 className="font-serif font-bold text-lg text-brand-black border-b border-brand-beige/30 pb-2">
          Rate Rules & Free Delivery
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
          <div className="space-y-1.5 p-4 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/50">
            <label className="font-bold uppercase tracking-wider text-brand-black block">
              Karachi Delivery Fee (PKR)
            </label>
            <p className="text-[11px] text-brand-espresso/60 mb-2">Ocean Mall boutique rider delivery</p>
            <input
              type="number"
              min={0}
              value={settings.shippingFeeKarachi}
              onChange={(e) => setSettings({ ...settings, shippingFeeKarachi: Number(e.target.value) })}
              className="w-full bg-white border border-brand-beige rounded-xl p-3 font-bold text-sm text-brand-black focus:outline-none focus:border-brand-gold"
            />
          </div>

          <div className="space-y-1.5 p-4 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/50">
            <label className="font-bold uppercase tracking-wider text-brand-black block">
              Nationwide Delivery Fee (PKR)
            </label>
            <p className="text-[11px] text-brand-espresso/60 mb-2">Outside Karachi (TCS / Leopards / Trax)</p>
            <input
              type="number"
              min={0}
              value={settings.shippingFeeNationwide}
              onChange={(e) => setSettings({ ...settings, shippingFeeNationwide: Number(e.target.value) })}
              className="w-full bg-white border border-brand-beige rounded-xl p-3 font-bold text-sm text-brand-black focus:outline-none focus:border-brand-gold"
            />
          </div>

          <div className="space-y-1.5 p-4 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/50">
            <label className="font-bold uppercase tracking-wider text-brand-black block">
              Free Shipping Threshold (PKR)
            </label>
            <p className="text-[11px] text-brand-espresso/60 mb-2">Orders above this amount get FREE delivery</p>
            <input
              type="number"
              min={0}
              value={settings.freeShippingThreshold}
              onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
              className="w-full bg-white border border-brand-beige rounded-xl p-3 font-bold text-sm text-emerald-800 focus:outline-none focus:border-brand-gold"
            />
          </div>
        </div>

        <button
          type="submit"
          className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-8 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> Save Shipping Settings
        </button>
      </form>

      {/* Courier Integrations Matrix */}
      <div className="space-y-4 pt-4 border-t border-brand-beige/40">
        <h4 className="font-serif font-bold text-lg text-brand-black">Pakistani Courier Partners & API Architecture</h4>
        <p className="text-xs text-brand-espresso/70">
          When dispatching an order in the Orders tab, selecting a courier generates verified tracking links that customers can follow directly on our Track Order page.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courierPartners.map((c) => (
            <div key={c.name} className="p-5 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/20 space-y-2">
              <div className="flex items-center justify-between">
                <h5 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
                  <Truck className="w-4 h-4 text-brand-gold-dark" /> {c.name}
                </h5>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                  {c.speed}
                </span>
              </div>
              <p className="text-xs text-brand-espresso/80">
                <strong>Coverage:</strong> {c.coverage}
              </p>
              <div className="p-2.5 rounded-xl bg-white border border-brand-beige/40 text-[11px] font-mono text-brand-espresso/70 truncate">
                Endpoint: {c.endpoint}
              </div>
              <p className="text-[11px] text-emerald-700 font-semibold">{c.apiStatus}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
