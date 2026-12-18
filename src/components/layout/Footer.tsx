"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Clock,
  Instagram,
  Facebook,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StoreSettings } from "@/types";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store";
import { createWhatsAppChatUrl } from "@/lib/utils";

const ESSENTIAL_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "Shipping & Returns", href: "/shipping-returns" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Track Order", href: "/track-order" },
];

export function Footer() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  useEffect(() => {
    const loadSettings = () => {
      fetch("/api/settings", { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.settings) {
            setSettings(data.settings);
          }
        })
        .catch(() => {});
    };
    loadSettings();
    window.addEventListener("sh_settings_updated", loadSettings);
    return () => window.removeEventListener("sh_settings_updated", loadSettings);
  }, []);

  const whatsappHref = settings.whatsapp
    ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hello Sajid Hassan!")}`
    : createWhatsAppChatUrl("Hello Sajid Hassan!");

  return (
    <footer className="bg-brand-black text-brand-ivory border-t border-brand-gold/30 pt-8 pb-6 sm:pt-12 sm:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-10 pb-8">
          {/* Column 1: Brand Identity & Social Links */}
          <div className="space-y-3">
            <BrandLogo variant="light" size="md" />
            <p className="font-serif italic text-brand-gold tracking-widest text-[11px] uppercase font-bold">
              {settings.tagline || "Luxury in Every Drop."}
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href={settings.socialLinks?.instagram || "https://instagram.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full bg-white/5 border border-brand-gold/40 flex items-center justify-center text-brand-gold hover:text-brand-black hover:bg-brand-gold transition-all"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={settings.socialLinks?.facebook || "https://facebook.com"}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-white/5 border border-brand-gold/40 flex items-center justify-center text-brand-gold hover:text-brand-black hover:bg-brand-gold transition-all"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Contact"
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 hover:text-white hover:bg-emerald-600 text-xs font-semibold transition-all"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Column 2: Essential Links */}
          <div>
            <h4 className="font-serif font-bold text-xs sm:text-sm tracking-wider uppercase text-brand-gold mb-3">
              Customer Care
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-brand-ivory/80">
              {ESSENTIAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-brand-gold transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Business Contact Information (Address, WhatsApp & Hours) */}
          <div className="sm:col-span-2 lg:col-span-1">
            <h4 className="font-serif font-bold text-xs sm:text-sm tracking-wider uppercase text-brand-gold mb-3">
              Store Contact
            </h4>
            <div className="space-y-2 text-xs text-brand-ivory/80">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-gold flex-shrink-0" />
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand-gold transition-colors"
                >
                  WhatsApp: {settings.phoneDisplay}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-gold flex-shrink-0" />
                <span>{settings.businessHours}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-brand-gold/20 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-brand-ivory/60 text-center sm:text-left">
          <p>© {new Date().getFullYear()} {settings.storeName}. All rights reserved.</p>
          <span>Pakistan • PKR (Rs.) • Cash on Delivery</span>
        </div>
      </div>
    </footer>
  );
}
