import React from "react";
import Image from "next/image";
import { MapPin, ArrowUpRight } from "lucide-react";

export function OceanMallStoreSection() {
  return (
    <section
      aria-label="Sajid Hassan Ocean Mall Store"
      className="py-7 sm:py-10 bg-brand-ivory-light border-t border-brand-beige/40"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-brand-beige/60 shadow-sm overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-center">
          <div className="sm:col-span-5 relative aspect-[16/10] sm:aspect-[4/3] w-full h-full">
            <Image
              src="/images/brand/store-entrance.jpg"
              alt="Sajid Hassan at Ocean Mall, Clifton"
              fill
              sizes="(max-width: 640px) 100vw, 42vw"
              className="object-cover object-center"
            />
          </div>

          <div className="sm:col-span-7 p-4 sm:p-7 flex flex-col items-start justify-center gap-3">
            <h2 className="font-serif text-lg sm:text-2xl font-bold text-brand-black leading-snug">
              Sajid Hassan – Ocean Mall
            </h2>

            <p className="flex items-start gap-2 text-xs sm:text-sm text-brand-espresso/80 font-sans">
              <MapPin className="w-4 h-4 text-brand-gold-dark flex-shrink-0 mt-0.5" />
              <span>Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi</span>
            </p>

            <a
              href="https://maps.google.com/?q=Ocean+Mall+Clifton+Karachi"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-sm"
            >
              <span>Get Directions</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
