"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  Phone,
  Sparkles,
  MapPin,
  Clock,
  Truck,
  Package,
  LogOut,
  Shield,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { SearchModal } from "@/components/search/SearchModal";
import { createWhatsAppChatUrl, STORE_PHONE_DISPLAY } from "@/lib/utils";

export function Header() {
  const pathname = usePathname();
  const { itemCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, isAdmin, logout } = useAuth();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Ref used to detect outside clicks to close dropdown
  const navRef = useRef<HTMLElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside the nav or user menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
    setIsUserMenuOpen(false);
  }, [pathname]);

  const navLinks = [
    { label: "Home", href: "/" },
    {
      label: "Bakhoor Burner",
      href: "/categories/bakhoor-and-burners",
      subItems: [
        { label: "Electric Bakhoor Burners", href: "/categories/bakhoor-and-burners?sub=electric" },
        { label: "Traditional Brass Burners", href: "/categories/bakhoor-and-burners?sub=traditional" },
        { label: "Royal Oud Bakhoor", href: "/categories/bakhoor-and-burners?sub=oud" },
        { label: "Bakhoor Gift Bundles", href: "/categories/bakhoor-and-burners?view=bundles" },
      ],
    },
    {
      label: "Fragrances",
      href: "/categories/imported-perfumes",
      subItems: [
        { label: "French Perfumes", href: "/categories/french-perfumes" },
        { label: "Arabic Perfumes", href: "/categories/arabic-perfumes" },
        { label: "Perfume Oils & Attar", href: "/categories/perfume-oils-and-attar" },
        { label: "Body Sprays", href: "/categories/body-sprays" },
        { label: "Perfume Gift Sets", href: "/categories/imported-perfumes?view=bundles" },
        { label: "Perfume Tester Sets", href: "/categories/imported-perfumes?view=testers" },
        { label: "All Imported Perfumes", href: "/categories/imported-perfumes" },
      ],
    },
    {
      label: "Home Fragrance",
      href: "/categories/home-fragrance",
      subItems: [
        { label: "Reed Stick Diffusers", href: "/categories/stick-diffusers" },
        { label: "Scented Candles & Pots", href: "/categories/scented-candles" },
        { label: "Humidifiers & Oils", href: "/categories/humidifiers-and-essential-oils" },
        { label: "Room Air Fresheners", href: "/categories/air-fresheners" },
        { label: "Home Fragrance Gift Sets", href: "/categories/home-fragrance?view=bundles" },
      ],
    },
    {
      label: "Hair Care",
      href: "/categories/hair-care",
      subItems: [
        { label: "Hair Color & Shampoos", href: "/categories/hair-care?sub=color" },
        { label: "Hair Serums & Oils", href: "/categories/hair-care?sub=serums" },
        { label: "Hair Styling", href: "/categories/hair-care?sub=styling" },
        { label: "Hair Care Gift Bundles", href: "/categories/hair-care?view=bundles" },
      ],
    },
    {
      label: "Skin Care",
      href: "/categories/skin-care",
      subItems: [
        { label: "Skin Care Gift Bundles", href: "/categories/skin-care?view=bundles" },
        { label: "Facial Kits",           href: "/categories/facial-kits" },
        { label: "Face Wash",             href: "/categories/face-wash" },
        { label: "Cleansers",             href: "/categories/cleansers" },
        { label: "Toners",                href: "/categories/toners" },
        { label: "Face Scrubs",           href: "/categories/face-scrubs" },
        { label: "Massage Creams",        href: "/categories/massage-creams" },
        { label: "Massage Pastes",        href: "/categories/massage-pastes" },
        { label: "Skin Polishes",         href: "/categories/skin-polishes" },
        { label: "Sunscreens",            href: "/categories/sunscreens" },
        { label: "Gels",                  href: "/categories/gels" },
        { label: "Serums",                href: "/categories/serums" },
        { label: "Sheet Masks",           href: "/categories/sheet-masks" },
        { label: "Face Masks",            href: "/categories/face-masks" },
        { label: "Day Creams",            href: "/categories/day-creams" },
        { label: "Night Creams",          href: "/categories/night-creams" },
        { label: "Moisturizing Creams",   href: "/categories/moisturizing-creams" },
        { label: "Skin Care Treatments",  href: "/categories/skin-care-treatments" },
      ],
    },
    { label: "Contact", href: "/contact" },
  ];

  const handleDropdownToggle = (label: string) => {
    setActiveDropdown((prev) => (prev === label ? null : label));
  };

  return (
    <>
      {/* TOP ANNOUNCEMENT TICKER */}
      <div className="bg-[#050507] text-brand-ivory text-[11px] border-b border-brand-gold/20 py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left">
          <div className="flex items-center gap-4 text-brand-ivory/80">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-brand-gold" /> Ocean Mall, Clifton, Karachi
            </span>
            <span className="hidden md:flex items-center gap-1">
              <Clock className="w-3 h-3 text-brand-gold" /> Open Daily: 11:30 AM - 11:00 PM
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-brand-gold font-semibold tracking-wider flex items-center gap-1 text-[10px] sm:text-[11px]">
              <Sparkles className="w-3 h-3 flex-shrink-0" />
              FREE Delivery across Karachi on orders over Rs. 5,000
            </span>
            <Link
              href="/track-order"
              className="hidden sm:flex items-center gap-1 text-brand-gold hover:text-white font-semibold transition-colors"
            >
              <Truck className="w-3 h-3" /> Track Order
            </Link>
            <a
              href={createWhatsAppChatUrl("Hello Sajid Hassan team! I have an inquiry.")}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold"
            >
              <Phone className="w-3 h-3" /> {STORE_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </div>

      {/* MAIN HEADER
          ─────────────────────────────────────────────────────────────
          CRITICAL: overflow must NOT be set to hidden here.
          The dropdown menus are position:absolute children that extend
          BELOW this element. Any overflow:hidden on this element or its
          direct wrapper divs would clip those dropdowns invisibly.
          ─────────────────────────────────────────────────────────────
      */}
      <header
        className="sticky top-0 z-40 bg-brand-black border-b border-brand-gold/30 shadow-dark"
        style={{ overflow: "visible" }}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 xl:px-8">
          <div className="flex items-center h-[60px] sm:h-[68px] lg:h-[72px] xl:h-20 gap-1 sm:gap-2">

            {/* Hamburger — shown on mobile & tablet (below lg) */}
            <div className="flex lg:hidden flex-shrink-0">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-brand-ivory hover:text-brand-gold p-2 rounded-lg transition-colors"
                aria-label="Toggle navigation menu"
              >
                {isMobileMenuOpen
                  ? <X className="w-5 h-5 sm:w-6 sm:h-6" />
                  : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
              </button>
            </div>

            {/* Brand Logo */}
            <div className="flex-shrink-0">
              <BrandLogo variant="light" size="md" />
            </div>

            {/* ─────────────────────────────────────────────────────
                DESKTOP NAV — shown at lg (1024px) and above.
                Uses hover to open AND click to toggle, so both
                mouse and touch-pad users can interact naturally.
                overflow:visible is essential so dropdowns show.
                ───────────────────────────────────────────────────── */}
            <nav
              ref={navRef}
              className="hidden lg:flex flex-1 items-stretch h-full justify-center px-1 xl:px-2 2xl:px-4"
              style={{ overflow: "visible" }}
            >
              {navLinks.map((link) => {
                const hasSub = Boolean(link.subItems && link.subItems.length > 0);
                const isOpen = activeDropdown === link.label;
                const isActive =
                  pathname === link.href ||
                  (link.href !== "/" && pathname.startsWith(link.href));

                return (
                  <div
                    key={link.label}
                    className="relative flex items-stretch"
                    style={{ overflow: "visible" }}
                    /* Hover: open on mouse enter, close on mouse leave */
                    onMouseEnter={() => hasSub && setActiveDropdown(link.label)}
                    onMouseLeave={() => hasSub && setActiveDropdown(null)}
                  >
                    {/* Nav Label — clicking toggles dropdown OR navigates */}
                    <button
                      onClick={() => {
                        if (hasSub) {
                          handleDropdownToggle(link.label);
                        } else {
                          window.location.href = link.href;
                        }
                      }}
                      className={`flex items-center gap-1 px-2 lg:px-2.5 xl:px-3 2xl:px-3.5 text-[10px] lg:text-[10px] xl:text-[11px] 2xl:text-xs uppercase tracking-wide font-semibold whitespace-nowrap border-b-2 transition-all h-full cursor-pointer ${
                        isActive
                          ? "text-brand-gold border-brand-gold bg-white/[0.04]"
                          : "text-brand-ivory/90 hover:text-brand-gold border-transparent hover:border-brand-gold/50"
                      }`}
                    >
                      {link.label}
                      {hasSub && (
                        <ChevronDown
                          className={`w-3 h-3 opacity-70 flex-shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-brand-gold" : ""
                          }`}
                        />
                      )}
                    </button>

                    {/* ─────────────────────────────────────────────────────
                        DROPDOWN PANEL
                        • Single-column for ≤ 6 items (standard menus)
                        • 2-column grid for Skin Care (17 items)
                        • position:absolute + zIndex:9999 — never clipped
                        ───────────────────────────────────────────────────── */}
                    {hasSub && isOpen && (() => {
                      const isSkinCare = link.label === "Skin Care";
                      return (
                        <div
                          className="absolute left-0 bg-brand-black border border-brand-gold/30 rounded-xl shadow-2xl animate-fadeIn"
                          style={{
                            top: "100%",
                            zIndex: 9999,
                            overflow: "visible",
                            /* Skin Care: wider 2-col panel; others: narrow single-col */
                            minWidth: isSkinCare ? "420px" : "200px",
                            padding: isSkinCare ? "12px" : "10px 8px",
                          }}
                        >
                          {/* Skin Care: header + 2-col grid */}
                          {isSkinCare ? (
                            <>
                              {/* "View All Skin Care" top link */}
                              <Link
                                href="/categories/skin-care"
                                onClick={() => setActiveDropdown(null)}
                                className="flex items-center justify-between px-3 py-2 mb-1 text-[10px] font-bold uppercase tracking-widest text-brand-gold hover:text-brand-gold-light border-b border-brand-gold/20 rounded-t-lg transition-colors"
                              >
                                <span>View All Skin Care</span>
                                <span className="text-brand-gold/50">→</span>
                              </Link>
                              {/* 2-column grid of subcategories */}
                              <div className="grid grid-cols-2 gap-x-1 gap-y-0.5 pt-1">
                                {link.subItems!.map((sub) => (
                                  <Link
                                    key={sub.label}
                                    href={sub.href}
                                    onClick={() => setActiveDropdown(null)}
                                    className="block px-3 py-2 text-xs font-medium text-brand-ivory hover:text-brand-gold hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap"
                                  >
                                    {sub.label}
                                  </Link>
                                ))}
                              </div>
                            </>
                          ) : (
                            /* Standard single-column dropdown */
                            link.subItems!.map((sub) => (
                              <Link
                                key={sub.label}
                                href={sub.href}
                                onClick={() => setActiveDropdown(null)}
                                className="block px-3 py-2.5 text-xs font-medium text-brand-ivory hover:text-brand-gold hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap"
                              >
                                {sub.label}
                              </Link>
                            ))
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </nav>

            {/* RIGHT SIDE — Custom Perfume CTA + Action Icons */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 ml-auto lg:ml-0 flex-shrink-0">

              {/* Custom Perfume CTA */}
              <Link
                href="/custom-perfume"
                className="hidden sm:flex items-center gap-1 px-2.5 lg:px-2.5 xl:px-3 py-1.5 rounded-full bg-gradient-to-r from-brand-gold/20 via-brand-gold/40 to-brand-gold/20 border border-brand-gold/60 text-brand-gold-light hover:text-white hover:border-brand-gold text-[9px] lg:text-[10px] xl:text-[11px] uppercase tracking-widest font-bold whitespace-nowrap transition-all shadow-gold"
              >
                <Sparkles className="w-3 h-3 text-brand-gold flex-shrink-0" />
                <span className="hidden md:inline lg:hidden">Custom</span>
                <span className="hidden lg:inline xl:hidden">Custom Perf.</span>
                <span className="hidden xl:inline">Custom Perfume</span>
              </Link>

              {/* Search */}
              <button
                onClick={() => setIsSearchOpen(true)}
                title="Search"
                className="p-1.5 sm:p-2 text-brand-ivory/80 hover:text-brand-gold transition-colors rounded-full"
              >
                <Search className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Wishlist */}
              <Link
                href="/wishlist"
                title="Wishlist"
                className="relative p-1.5 sm:p-2 text-brand-ivory/80 hover:text-brand-gold transition-colors rounded-full hidden sm:flex items-center"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-brand-gold text-brand-black text-[9px] font-bold rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Account Dropdown */}
              {!user ? (
                <Link
                  href="/auth/login"
                  title="Sign In"
                  className="p-1.5 sm:p-2 text-brand-ivory/80 hover:text-brand-gold transition-colors rounded-full flex items-center gap-1.5"
                >
                  <User className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden xl:inline-block text-[11px] font-semibold tracking-wide uppercase">Sign In</span>
                </Link>
              ) : (
                <div ref={userMenuRef} className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="p-1 sm:p-1.5 text-brand-gold hover:text-brand-gold-light transition-all rounded-full flex items-center gap-1.5 cursor-pointer bg-white/5 hover:bg-white/10 border border-brand-gold/30"
                    title={user.fullName}
                  >
                    <div className="w-6 h-6 rounded-full bg-brand-gold text-brand-black flex items-center justify-center text-[10px] font-bold">
                      {user.fullName.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden xl:inline-block text-[11px] font-semibold max-w-[85px] truncate text-brand-ivory pr-0.5">
                      {user.fullName.split(" ")[0]}
                    </span>
                    {isAdmin && (
                      <span className="hidden md:inline-block text-[9px] font-bold bg-brand-gold text-brand-black px-1.5 py-0.5 rounded">
                        ADMIN
                      </span>
                    )}
                    <ChevronDown className={`w-3 h-3 text-brand-gold/70 transition-transform ${isUserMenuOpen ? "rotate-180" : ""}`} />
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-[#0e0e14] border border-brand-gold/30 rounded-2xl shadow-2xl py-2 z-50 text-xs animate-fadeIn">
                      <div className="px-4 py-2 border-b border-brand-gold/15 mb-1">
                        <p className="font-bold text-brand-gold truncate">{user.fullName}</p>
                        <p className="text-[10px] text-brand-ivory/50 truncate">{user.email}</p>
                      </div>

                      <Link
                        href="/account"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-brand-ivory/80 hover:text-brand-gold hover:bg-white/5 transition-colors"
                      >
                        <User className="w-3.5 h-3.5 text-brand-gold" /> My Account
                      </Link>
                      <Link
                        href="/account"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-brand-ivory/80 hover:text-brand-gold hover:bg-white/5 transition-colors"
                      >
                        <Package className="w-3.5 h-3.5 text-brand-gold" /> My Orders
                      </Link>
                      <Link
                        href="/wishlist"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-brand-ivory/80 hover:text-brand-gold hover:bg-white/5 transition-colors"
                      >
                        <Heart className="w-3.5 h-3.5 text-brand-gold" /> Fragrance Wishlist
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-brand-gold hover:bg-brand-gold/10 transition-colors font-bold border-t border-brand-gold/15 mt-1 pt-2"
                        >
                          <Shield className="w-3.5 h-3.5" /> Admin Dashboard
                        </Link>
                      )}

                      <div className="border-t border-brand-gold/15 mt-1 pt-1">
                        <button
                          onClick={async () => {
                            setIsUserMenuOpen(false);
                            await logout();
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-400 hover:bg-rose-950/30 transition-colors text-left cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Cart */}
              <button
                onClick={() => setIsCartOpen(true)}
                title="Cart"
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-brand-gold/10 hover:bg-brand-gold/20 border border-brand-gold/40 text-brand-gold hover:text-brand-gold-light rounded-xl transition-all"
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-xs font-bold font-sans">{itemCount}</span>
              </button>
            </div>
          </div>
        </div>

        {/* MOBILE / TABLET QUICK SCROLL BAR (below lg only) */}
        <div className="lg:hidden bg-[#07070a] border-t border-brand-gold/20 px-3 py-2 overflow-x-auto no-scrollbar flex items-center gap-1.5">
          {navLinks.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap transition-all flex-shrink-0 ${
                  isActive
                    ? "bg-brand-gold text-brand-black shadow-gold font-bold"
                    : "bg-white/5 text-brand-ivory/85 hover:text-brand-gold hover:bg-white/10 border border-brand-gold/20"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/custom-perfume"
            className="px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap bg-brand-gold/20 border border-brand-gold text-brand-gold-light flex-shrink-0 flex items-center gap-1 shadow-sm"
          >
            <Sparkles className="w-3 h-3 text-brand-gold" /> Custom
          </Link>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────── */}
      {/* MOBILE / TABLET DRAWER (below lg)                      */}
      {/* ─────────────────────────────────────────────────────── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 left-0 w-[85vw] max-w-[340px] bg-brand-black border-r border-brand-gold/30 flex flex-col">

            {/* Drawer Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-brand-gold/20 flex-shrink-0">
              <BrandLogo variant="light" size="sm" />
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-brand-ivory/70 hover:text-white p-1.5 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Custom Perfume Promo */}
            <div className="px-5 pt-4 pb-3 flex-shrink-0">
              <Link
                href="/custom-perfume"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block p-3.5 rounded-xl bg-gradient-to-r from-brand-gold/20 via-brand-gold/40 to-brand-gold/20 border border-brand-gold/70 text-center hover:opacity-90 transition-opacity"
              >
                <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-light flex items-center justify-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-brand-gold" /> Build Your Signature Perfume
                </span>
                <p className="text-[10px] text-brand-ivory/80 mt-1">Select size & pure oil concentration</p>
              </Link>
            </div>

            {/* Accordion Nav Links */}
            <div className="flex-1 overflow-y-auto px-5 py-2">
              <MobileNavAccordion
                links={navLinks}
                onClose={() => setIsMobileMenuOpen(false)}
                pathname={pathname}
              />
            </div>

            {/* Drawer Footer */}
            <div className="px-5 py-4 border-t border-brand-gold/20 space-y-3 flex-shrink-0">
              <a
                href={createWhatsAppChatUrl("Hello Sajid Hassan team! I am contacting you from the mobile website.")}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
              >
                <Phone className="w-4 h-4" /> WhatsApp {STORE_PHONE_DISPLAY}
              </a>
              <div className="flex flex-col gap-2 text-xs text-brand-ivory/80 pt-1">
                {user ? (
                  <div className="flex items-center justify-between pb-2 border-b border-brand-gold/15">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-brand-gold text-brand-black flex items-center justify-center text-[10px] font-bold">
                        {user.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-semibold text-brand-gold truncate max-w-[140px]">{user.fullName}</span>
                    </div>
                    <button
                      onClick={async () => {
                        setIsMobileMenuOpen(false);
                        await logout();
                      }}
                      className="text-rose-400 hover:text-rose-300 text-[11px] font-bold uppercase tracking-wider"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/auth/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold py-2 rounded-xl text-center font-bold uppercase tracking-wider block"
                  >
                    Sign In / Register
                  </Link>
                )}

                <div className="flex items-center justify-between pt-1">
                  <Link
                    href="/account"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="hover:text-brand-gold flex items-center gap-1.5 transition-colors py-1"
                  >
                    <User className="w-3.5 h-3.5 text-brand-gold" /> My Account
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="hover:text-brand-gold flex items-center gap-1.5 transition-colors py-1"
                  >
                    <Heart className="w-3.5 h-3.5 text-brand-gold" /> Wishlist ({wishlistCount})
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SEARCH MODAL */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}

/* ─────────────────────────────────────────────────────────── */
/* Mobile Accordion Nav                                        */
/* ─────────────────────────────────────────────────────────── */
interface MobileNavLink {
  label: string;
  href: string;
  subItems?: { label: string; href: string }[];
}

function MobileNavAccordion({
  links,
  onClose,
  pathname,
}: {
  links: MobileNavLink[];
  onClose: () => void;
  pathname: string;
}) {
  const [openItem, setOpenItem] = useState<string | null>(null);

  return (
    <>
      {links.map((link) => {
        const hasSub = Boolean(link.subItems && link.subItems.length > 0);
        const isActive =
          pathname === link.href ||
          (link.href !== "/" && pathname.startsWith(link.href));
        const isOpen = openItem === link.label;

        return (
          <div key={link.label} className="border-b border-brand-gold/10 last:border-0">
            <div className="flex items-center">
              <Link
                href={link.href}
                onClick={hasSub ? undefined : onClose}
                className={`flex-1 py-3 pr-2 text-sm font-semibold uppercase tracking-wider transition-colors ${
                  isActive ? "text-brand-gold" : "text-brand-ivory hover:text-brand-gold"
                }`}
              >
                {link.label}
              </Link>
              {hasSub && (
                <button
                  onClick={() => setOpenItem(isOpen ? null : link.label)}
                  className="p-2 text-brand-ivory/50 hover:text-brand-gold transition-colors"
                  aria-label={isOpen ? "Collapse" : "Expand"}
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-brand-gold" : ""
                    }`}
                  />
                </button>
              )}
            </div>

            {hasSub && isOpen && (
              <div className="pb-2 pl-3 space-y-0.5 border-l-2 border-brand-gold/30 ml-1 mb-2">
                {link.subItems!.map((sub) => (
                  <Link
                    key={sub.label}
                    href={sub.href}
                    onClick={onClose}
                    className="block py-2 pl-3 text-xs text-brand-ivory/70 hover:text-brand-gold rounded transition-colors hover:bg-white/5"
                  >
                    {sub.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
