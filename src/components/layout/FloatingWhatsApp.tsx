"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY } from "@/lib/utils";

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    setShowTooltip(false);
  }, [pathname]);

  const hasMobileStickyBar =
    pathname?.startsWith("/custom-perfume") ||
    pathname?.startsWith("/customize") ||
    pathname?.startsWith("/checkout");

  const defaultMsg = "Hello Sajid Hassan team! I am visiting your website and would like assistance with perfumes & beauty products.";
  const url = createWhatsAppChatUrl(defaultMsg);

  return (
    <div
      onMouseLeave={() => setShowTooltip(false)}
      className={`fixed right-3 sm:right-6 z-40 flex items-center gap-3 pointer-events-none ${
        hasMobileStickyBar ? "bottom-24 md:bottom-6" : "bottom-3 sm:bottom-6"
      }`}
    >
      {/* Tooltip speech bubble */}
      {showTooltip && (
        <div className="hidden sm:flex pointer-events-auto bg-brand-black text-white text-xs border border-brand-gold/40 py-2 px-3 rounded-xl shadow-xl items-center gap-2 animate-fadeIn">
          <span>Need help? Chat with us on WhatsApp ({STORE_PHONE_DISPLAY})</span>
          <button
            type="button"
            onClick={() => setShowTooltip(false)}
            className="text-brand-ivory/60 hover:text-white"
            aria-label="Close WhatsApp tooltip"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Button */}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setShowTooltip(true)}
        className="pointer-events-auto relative group w-11 h-11 sm:w-14 sm:h-14 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110"
        aria-label="Contact on WhatsApp"
      >
        {/* Pulsating Ring */}
        <span className="absolute -inset-1 rounded-full bg-emerald-500 opacity-60 animate-ping group-hover:opacity-100 pointer-events-none" />
        <MessageCircle className="w-5 h-5 sm:w-7 sm:h-7 relative z-10" />
      </a>
    </div>
  );
}
