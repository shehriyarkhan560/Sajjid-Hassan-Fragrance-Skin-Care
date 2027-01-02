"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

interface BrandLogoProps {
  variant?: "dark" | "light" | "gold";
  size?: "sm" | "md" | "lg";
  className?: string;
  linkToHome?: boolean;
}

export function BrandLogo({
  variant = "light",
  size = "md",
  className = "",
  linkToHome = true,
}: BrandLogoProps) {
  const logoSrc = {
    light: "/images/brand/logo-white.png",
    gold: "/images/brand/logo-gold.png",
    dark: "/images/brand/logo-dark.png",
  }[variant];

  const sizeClasses = {
    sm: "h-7 sm:h-9 w-auto",
    md: "h-8 sm:h-11 lg:h-12 w-auto",
    lg: "h-12 sm:h-16 w-auto",
  }[size];

  const content = (
    <div className={`relative inline-flex items-center max-w-full transition-transform duration-300 hover:scale-105 select-none ${className}`}>
      {/* Official Brand Logo */}
      <img
        src={logoSrc}
        alt="SAJID HASSAN – FRAGRANCE & SKIN CARE"
        className={`${sizeClasses} max-w-full object-contain drop-shadow-sm`}
        loading="eager"
      />
    </div>
  );

  if (!linkToHome) {
    return content;
  }

  return (
    <Link href="/" className="inline-block max-w-full" title="SAJID HASSAN – FRAGRANCE & SKIN CARE">
      {content}
    </Link>
  );
}
