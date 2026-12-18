"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Truck,
  MapPin,
  Clock,
  Gift,
  Tag,
  Star,
  Phone,
} from "lucide-react";
import {
  AnnouncementBarSettings,
  AnnouncementIconType,
  AnnouncementItem,
} from "@/types";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY } from "@/lib/utils";

interface AnnouncementMarqueeBarProps {
  items: AnnouncementItem[];
  settings: AnnouncementBarSettings;
  phoneDisplay?: string;
  whatsappNumber?: string;
  previewMode?: boolean;
}

function renderAnnouncementIcon(icon?: AnnouncementIconType) {
  const cls = "w-3 h-3 text-brand-gold flex-shrink-0";
  switch (icon) {
    case "sparkles":
      return <Sparkles className={cls} />;
    case "truck":
      return <Truck className={cls} />;
    case "map-pin":
      return <MapPin className={cls} />;
    case "clock":
      return <Clock className={cls} />;
    case "gift":
      return <Gift className={cls} />;
    case "tag":
      return <Tag className={cls} />;
    case "star":
      return <Star className={cls} />;
    default:
      return null;
  }
}

export function isAnnouncementScheduledNow(item: AnnouncementItem, todayIso: string): boolean {
  if (!item.isActive) return false;
  if (item.startDate && item.startDate > todayIso) return false;
  if (item.endDate && item.endDate < todayIso) return false;
  return true;
}

export function AnnouncementMarqueeBar({
  items,
  settings,
  phoneDisplay = STORE_PHONE_DISPLAY,
  whatsappNumber,
  previewMode = false,
}: AnnouncementMarqueeBarProps) {
  if (!settings.isEnabled && !previewMode) {
    return null;
  }

  const todayIso = new Date().toISOString().split("T")[0];
  const activeItems = [...items]
    .filter((item) => isAnnouncementScheduledNow(item, todayIso))
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  const safeSpeed = Math.min(120, Math.max(8, Number(settings.speedSeconds) || 28));
  const dirClass = settings.direction === "rtl" ? "sh-marquee-rtl" : "sh-marquee-ltr";
  const pauseClass = settings.pauseOnHover ? "sh-marquee-pause" : "";

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
        "Hello Sajid Hassan team! I have an inquiry."
      )}`
    : createWhatsAppChatUrl("Hello Sajid Hassan team! I have an inquiry.");

  const renderSegment = (copyKey: string) => (
    <div
      key={copyKey}
      className="flex items-center flex-shrink-0 gap-7 sm:gap-10 pr-7 sm:pr-10"
      aria-hidden={copyKey === "copy-b" ? true : undefined}
    >
      {activeItems.map((item) => {
        const inner = (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] sm:text-[11px] font-medium tracking-[0.12em] uppercase text-brand-ivory/90 hover:text-brand-gold transition-colors">
            {renderAnnouncementIcon(item.icon)}
            <span>{item.text}</span>
            <span className="ml-5 sm:ml-7 text-brand-gold/45 select-none">•</span>
          </span>
        );

        if (item.link && item.link.trim()) {
          const isExternal = /^https?:\/\//i.test(item.link.trim());
          if (isExternal) {
            return (
              <a
                key={`${copyKey}-${item.id}`}
                href={item.link.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center"
              >
                {inner}
              </a>
            );
          }
          return (
            <Link
              key={`${copyKey}-${item.id}`}
              href={item.link.trim()}
              className="inline-flex items-center"
            >
              {inner}
            </Link>
          );
        }

        return (
          <span key={`${copyKey}-${item.id}`} className="inline-flex items-center">
            {inner}
          </span>
        );
      })}
    </div>
  );

  return (
    <div
      role="region"
      aria-label="Store announcements"
      className="w-full bg-[#050507] text-brand-ivory border-b border-brand-gold/25 py-1.5 sm:py-2 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Moving Marquee Track (never overflows viewport) */}
        <div
          className={`sh-marquee-container flex-1 min-w-0 overflow-hidden ${pauseClass}`}
        >
          {activeItems.length > 0 ? (
            <div
              className={`sh-marquee-track ${dirClass}`}
              style={{ animationDuration: `${safeSpeed}s` }}
            >
              {renderSegment("copy-a")}
              {renderSegment("copy-b")}
            </div>
          ) : (
            <div className="text-[10px] sm:text-[11px] text-brand-ivory/60 tracking-wider uppercase truncate">
              SAJID HASSAN — LUXURY IN EVERY DROP
            </div>
          )}
        </div>

        {/* Stationary Right Area: Track Order (md+) & Fixed Contact Phone */}
        <div className="flex-shrink-0 flex items-center gap-2.5 sm:gap-4 pl-2.5 sm:pl-4 border-l border-brand-gold/25 bg-[#050507] z-10">
          <Link
            href="/track-order"
            className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-brand-gold hover:text-white transition-colors whitespace-nowrap"
          >
            <Truck className="w-3 h-3" />
            <span>Track Order</span>
          </Link>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
            aria-label={`Contact Sajid Hassan at ${phoneDisplay}`}
          >
            <Phone className="w-3 h-3 flex-shrink-0" />
            <span>{phoneDisplay}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
