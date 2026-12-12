import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, Award, ShieldCheck, MapPin, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function AboutPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-12 md:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Header Hero */}
        <div className="text-center max-w-3xl mx-auto">
          <BrandLogo variant="dark" size="lg" className="justify-center mb-6" />
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
            The Story of Olfactory Artistry
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-brand-black tracking-tight">
            ABOUT SAJID HASSAN
          </h1>
          <div className="w-20 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="font-serif italic text-base sm:text-lg text-brand-gold-dark font-medium">
            &ldquo;LUXURY IN EVERY DROP.&rdquo;
          </p>
        </div>

        {/* Brand Mission & Story */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center bg-white p-8 sm:p-12 rounded-3xl border border-brand-beige/50 shadow-sm">
          <div className="lg:col-span-6 space-y-5 text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
            <h2 className="font-serif font-bold text-2xl text-brand-black">
              A Passion For Pure, Authentic Scent
            </h2>
            <p>
              Founded on the belief that a fragrance is a person&apos;s invisible yet unforgettable signature,{" "}
              <strong>SAJID HASSAN – FRAGRANCE & SKIN CARE</strong> was established to bring true international
              perfumery standards to Pakistan.
            </p>
            <p>
              Nestled at <strong>Shop #139, 1st Floor, Ocean Mall in Clifton, Karachi</strong>, our boutique
              bridges centuries-old oriental agarwood traditions with contemporary French perfume science.
              Every bottle, every crystal attar decanter, and every electric bakhoor burner in our collection
              is personally selected for its purity and longevity.
            </p>
            <p>
              Unlike mass-market sprays loaded with harsh alcohols, our bespoke fragrance formulations utilize
              premium concentrated oils (up to 48% oil concentration in our custom line) to ensure radiant sillage
              that lingers effortlessly from morning to evening.
            </p>

            <div className="pt-2">
              <Link
                href="/custom-perfume"
                className="inline-flex items-center gap-2 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-6 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all"
              >
                <Sparkles className="w-4 h-4" /> Experience Custom Blending
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-brand-gold/40 shadow-luxury">
              <Image
                src="/images/brand/store-entrance.jpg"
                alt="Sajid Hassan Ocean Mall Storefront"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Brand Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-3 text-center">
            <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-lg text-brand-black">Authentic French & Arabian Oils</h3>
            <p className="text-xs text-brand-espresso/70 leading-relaxed">
              We never compromise on ingredient authenticity. We procure authentic distillations from France and the UAE.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-3 text-center">
            <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-lg text-brand-black">Bespoke Customizer</h3>
            <p className="text-xs text-brand-espresso/70 leading-relaxed">
              Our signature custom perfume builder gives clients total control over fragrance families, volume, and exact oil concentrations.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-3 text-center">
            <div className="w-12 h-12 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mx-auto">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-lg text-brand-black">Physical Retail Trust</h3>
            <p className="text-xs text-brand-espresso/70 leading-relaxed">
              Visit our brick-and-mortar storefront at Ocean Mall Clifton, Karachi, where you can sample all notes in a serene environment.
            </p>
          </div>
        </div>

        {/* Real Brand Packaging Display */}
        <div className="bg-brand-black text-white p-8 sm:p-12 rounded-3xl border border-brand-gold/40 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="text-xs uppercase font-bold tracking-widest text-brand-gold">The Unboxing Ritual</span>
              <h3 className="font-serif font-bold text-2xl sm:text-3xl text-brand-ivory">
                LUXURY BRAND PACKAGING
              </h3>
              <p className="text-xs sm:text-sm text-brand-ivory/80 leading-relaxed">
                Whether receiving an order at your home in Karachi, Lahore, or Islamabad, or walking out of our Ocean Mall store,
                every product is presented in our bespoke gold-embossed black tote bags or natural brown kraft luxury packaging.
              </p>
              <div className="pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-gold hover:underline"
                >
                  Explore All Collections <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-brand-gold/30">
                <Image
                  src="/images/brand/black-gold-bag.jpg"
                  alt="Sajid Hassan Black and Gold shopping bag"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-brand-gold/30">
                <Image
                  src="/images/brand/kraft-shopping-bag.jpg"
                  alt="Sajid Hassan kraft branded shopping bag"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
