"use client";

import React, { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY } from "@/lib/utils";

export function FloatingWhatsApp() {
  const [showTooltip, setShowTooltip] = useState(false);

  const defaultMsg = "Hello Sajid Hassan team! I am visiting your website and would like assistance with perfumes & beauty products.";
  const url = createWhatsAppChatUrl(defaultMsg);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-3">
      {/* Tooltip speech bubble */}
      {showTooltip && (
        <div className="hidden sm:flex bg-brand-black text-white text-xs border border-brand-gold/40 py-2 px-3 rounded-xl shadow-xl items-center gap-2 animate-fadeIn">
          <span>Need help? Chat with us on WhatsApp ({STORE_PHONE_DISPLAY})</span>
          <button onClick={() => setShowTooltip(false)} className="text-brand-ivory/60 hover:text-white">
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
        className="relative group w-12 h-12 sm:w-14 sm:h-14 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 hover:scale-110"
        aria-label="Contact on WhatsApp"
      >
        {/* Pulsating Ring */}
        <span className="absolute -inset-1 rounded-full bg-emerald-500 opacity-70 animate-ping group-hover:opacity-100" />
        <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7 relative z-10" />
      </a>
    </div>
  );
}
