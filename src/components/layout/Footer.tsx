"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Sparkles,
  Send,
  Instagram,
  Facebook,
  CheckCircle2,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY, STORE_ADDRESS } from "@/lib/utils";

export function Footer() {
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      const stored = localStorage.getItem("sh_newsletter_subscribers");
      const list = stored ? JSON.parse(stored) : [];
      list.push({ email: email.trim(), date: new Date().toISOString() });
      localStorage.setItem("sh_newsletter_subscribers", JSON.stringify(list));
    } catch (err) {
      console.error(err);
    }

    setIsSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="bg-brand-black text-brand-ivory border-t border-brand-gold/30 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pb-12 border-b border-brand-gold/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-gold/10 border border-brand-gold/40 flex items-center justify-center text-brand-gold flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-white">100% Authentic Scents</h4>
              <p className="text-xs text-brand-ivory/60">Imported French oils & Arabian ouds</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-gold/10 border border-brand-gold/40 flex items-center justify-center text-brand-gold flex-shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-white">Cash on Delivery</h4>
              <p className="text-xs text-brand-ivory/60">Safe nationwide delivery in Pakistan</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-gold/10 border border-brand-gold/40 flex items-center justify-center text-brand-gold flex-shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-white">Physical Retail Store</h4>
              <p className="text-xs text-brand-ivory/60">Shop #139, Ocean Mall, Clifton</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-gold/10 border border-brand-gold/40 flex items-center justify-center text-brand-gold flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-serif font-bold text-sm text-white">Bespoke Perfumery</h4>
              <p className="text-xs text-brand-ivory/60">Custom fragrance concentration</p>
            </div>
          </div>
        </div>

        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 py-12">
          {/* Column 1: Brand & Bio */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo variant="light" size="lg" />
            <p className="text-xs text-brand-ivory/70 leading-relaxed max-w-sm mt-3">
              SAJID HASSAN – Luxury Fragrance & Skin Care is a premier perfume boutique based at Ocean Mall, Clifton,
              Karachi. We curate authentic French and Arabian fragrances, bespoke perfume formulations, royal bakhoor,
              scented candles, and world-class beauty essentials.
            </p>
            <p className="font-serif italic text-brand-gold tracking-widest text-xs uppercase font-bold">
              LUXURY IN EVERY DROP.
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-white/5 border border-brand-gold/40 flex items-center justify-center text-brand-gold hover:text-white hover:bg-brand-gold transition-all"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-white/5 border border-brand-gold/40 flex items-center justify-center text-brand-gold hover:text-white hover:bg-brand-gold transition-all"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={createWhatsAppChatUrl("Hello Sajid Hassan!")}
                target="_blank"
                rel="noreferrer"
                className="w-8 h-8 rounded-full bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 hover:text-white hover:bg-emerald-600 transition-all"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="font-serif font-bold text-sm tracking-wider uppercase text-brand-gold mb-4">
              Explore Collections
            </h4>
            <ul className="space-y-2.5 text-xs text-brand-ivory/75">
              <li>
                <Link href="/categories/bakhoor-and-burners" className="hover:text-brand-gold transition-colors">
                  Bakhoor & Burners
                </Link>
              </li>
              <li>
                <Link href="/categories/french-perfumes" className="hover:text-brand-gold transition-colors">
                  French Perfumes
                </Link>
              </li>
              <li>
                <Link href="/categories/arabic-perfumes" className="hover:text-brand-gold transition-colors">
                  Arabic Perfumes & Oud
                </Link>
              </li>
              <li>
                <Link href="/categories/perfume-oils-and-attar" className="hover:text-brand-gold transition-colors">
                  Perfume Oils & Attar
                </Link>
              </li>
              <li>
                <Link href="/custom-perfume" className="text-brand-gold-light font-bold hover:underline">
                  Custom Perfume Builder
                </Link>
              </li>
              <li>
                <Link href="/categories/body-sprays" className="hover:text-brand-gold transition-colors">
                  Body Sprays
                </Link>
              </li>
              <li>
                <Link href="/categories/hair-care" className="hover:text-brand-gold transition-colors">
                  Hair Care & Color
                </Link>
              </li>
              <li>
                <Link href="/categories/skin-care" className="hover:text-brand-gold transition-colors">
                  Skin Care & Beauty
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Care & Policies */}
          <div>
            <h4 className="font-serif font-bold text-sm tracking-wider uppercase text-brand-gold mb-4">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-xs text-brand-ivory/75">
              <li>
                <Link href="/about" className="hover:text-brand-gold transition-colors">
                  About Our Brand
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-gold transition-colors">
                  Contact & Store Location
                </Link>
              </li>
              <li>
                <Link href="/shipping-returns" className="hover:text-brand-gold transition-colors">
                  Shipping & Returns Policy
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-brand-gold transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-and-conditions" className="hover:text-brand-gold transition-colors">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-brand-gold transition-colors flex items-center gap-1">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-brand-gold/60 hover:text-brand-gold transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact & Newsletter */}
          <div>
            <h4 className="font-serif font-bold text-sm tracking-wider uppercase text-brand-gold mb-4">
              Store & Newsletter
            </h4>
            <div className="space-y-2 text-xs text-brand-ivory/75 mb-4">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
                <span>{STORE_ADDRESS}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-gold flex-shrink-0" />
                <span>WhatsApp: {STORE_PHONE_DISPLAY}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-gold flex-shrink-0" />
                <span>Daily: 11:30 AM - 11:00 PM</span>
              </p>
            </div>

            {/* Newsletter Subscription */}
            <form onSubmit={handleSubscribe} className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-brand-gold-light">
                VIP Fragrance Club
              </label>
              <div className="flex">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="bg-white/10 border border-brand-gold/40 text-white placeholder-brand-ivory/40 text-xs px-3 py-2 rounded-l-lg focus:outline-none flex-1"
                />
                <button
                  type="submit"
                  className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-3 py-2 rounded-r-lg font-bold transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              {isSubscribed && (
                <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1">
                  <CheckCircle2 className="w-3 h-3" /> Thank you for subscribing!
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-brand-gold/20 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-brand-ivory/50">
          <p>© {new Date().getFullYear()} SAJID HASSAN – FRAGRANCE & SKIN CARE. All rights reserved.</p>
          <div className="flex items-center gap-4 text-brand-ivory/70">
            <span>Primary Market: Pakistan</span>
            <span>•</span>
            <span>Currency: PKR (Rs.)</span>
            <span>•</span>
            <span>Cash on Delivery Available</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
