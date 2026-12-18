"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, ShoppingBag, ArrowRight, MessageCircle, Star, Calendar } from "lucide-react";
import { Product } from "@/types";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { formatPrice, createWhatsAppChatUrl, generateProductInquiryMessage } from "@/lib/utils";
import { useCart } from "@/context/CartContext";

function SignatureProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  const handleAddToCart = () => {
    addToCart(product, undefined, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const handleWhatsApp = () => {
    const msg = generateProductInquiryMessage(product);
    window.open(createWhatsAppChatUrl(msg), "_blank");
  };

  const discount = product.discountPercentage ||
    (product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0);

  return (
    <div className="group bg-[#111115] border border-brand-gold/20 rounded-3xl overflow-hidden hover:border-brand-gold/50 transition-all duration-500 hover:shadow-[0_0_40px_rgba(197,160,88,0.15)] flex flex-col">
      {/* Product Image */}
      <div className="relative aspect-[4/5] overflow-hidden bg-[#0d0d10]">
        <Image
          src={product.images?.[0] || "/images/products/imported-perfume.jpg"}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-gold text-brand-black text-[10px] font-bold uppercase tracking-wider shadow-sm">
            <Star className="w-2.5 h-2.5" /> Signature
          </span>
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
              New Launch
            </span>
          )}
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-sm">
              -{discount}%
            </span>
          )}
        </div>

        {/* Launch date */}
        {product.signatureLaunchDate && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 border border-brand-gold/30">
            <Calendar className="w-2.5 h-2.5 text-brand-gold" />
            <span className="text-[10px] text-brand-gold font-semibold">
              {new Date(product.signatureLaunchDate).toLocaleDateString("en-PK", { month: "short", year: "numeric" })}
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-5 flex flex-col flex-1 gap-3">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold/70 block mb-1">
            {product.brand}
          </span>
          <h3 className="font-serif font-bold text-base text-white leading-tight">
            {product.name}
          </h3>
          <p className="text-xs text-white/50 mt-1.5 leading-relaxed line-clamp-2">
            {product.shortDescription}
          </p>
        </div>

        {/* Fragrance notes tags (if available) */}
        {product.fragranceNotes?.mainAccords && product.fragranceNotes.mainAccords.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {product.fragranceNotes.mainAccords.slice(0, 3).map((a) => (
              <span key={a} className="px-2 py-0.5 rounded-full bg-brand-gold/10 border border-brand-gold/20 text-[10px] font-semibold text-brand-gold/80">
                {a}
              </span>
            ))}
          </div>
        )}

        {/* Price */}
        <div className="mt-auto">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="font-sans font-bold text-xl text-brand-gold">
              {formatPrice(product.price)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="text-xs text-white/30 line-through">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              className={`flex-1 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                added
                  ? "bg-emerald-600 text-white"
                  : "bg-brand-gold hover:bg-brand-gold-light text-brand-black"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {added ? "Added!" : "Add to Cart"}
            </button>
            <button
              type="button"
              onClick={handleWhatsApp}
              className="px-3 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 text-emerald-400 transition-all"
              title="Order via WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-2 w-full py-2 rounded-xl border border-brand-gold/20 hover:border-brand-gold/50 text-[11px] font-semibold text-white/50 hover:text-brand-gold uppercase tracking-wider transition-all flex items-center justify-center gap-1"
          >
            View Details <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SignatureCollectionPage() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const all = getAllProducts();
    setProducts(all.filter((p) => p.isSignaturePerfume && p.isActive));

    syncProductsFromServer(true).then((list) => {
      setProducts(list.filter((p) => p.isSignaturePerfume && p.isActive));
    });

    const handleUpdate = () => {
      const updated = getAllProducts();
      setProducts(updated.filter((p) => p.isSignaturePerfume && p.isActive));
    };
    window.addEventListener("sh_products_updated", handleUpdate);
    return () => window.removeEventListener("sh_products_updated", handleUpdate);
  }, []);

  return (
    <div className="min-h-screen bg-[#09090d]">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background texture */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(197,160,88,0.08)_0%,_transparent_70%)]" />
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-brand-gold/40 to-transparent" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-gold/30 bg-brand-gold/10 text-brand-gold text-xs uppercase tracking-widest font-bold mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Exclusive Original Fragrances
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-bold text-white tracking-tight mb-4">
            OUR SIGNATURE{" "}
            <span className="text-brand-gold">COLLECTION</span>
          </h1>

          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-brand-gold to-transparent mx-auto mb-6" />

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-white/60 leading-relaxed mb-8">
            Original fragrances developed exclusively by Sajid Hassan Fragrance — unique olfactory journeys
            crafted with the finest imported ingredients. These are our own creations, not found anywhere else in the world.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/40">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
              100% Original Formulations
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
              Premium Imported Oils
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
              Luxury Packaging
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" />
              Available at Ocean Mall, Clifton
            </span>
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-brand-gold/20 to-transparent" />
      </div>

      {/* Products Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {products.length > 0 ? (
          <>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="font-serif font-bold text-xl text-white">
                  {products.length} Signature Fragrance{products.length !== 1 ? "s" : ""}
                </h2>
                <p className="text-xs text-white/40 mt-1">Each bottle is a unique Sajid Hassan original creation</p>
              </div>
              <Link
                href="/custom-perfume"
                className="text-xs font-semibold text-brand-gold hover:text-brand-gold-light flex items-center gap-1.5 transition-colors border border-brand-gold/30 hover:border-brand-gold px-3.5 py-2 rounded-xl"
              >
                Build Custom Perfume <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
                <SignatureProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        ) : (
          /* Coming Soon State */
          <div className="text-center py-24">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full border border-brand-gold/30 bg-brand-gold/5 mb-6">
              <Sparkles className="w-10 h-10 text-brand-gold/60" />
            </div>
            <h2 className="font-serif font-bold text-2xl sm:text-3xl text-white mb-3">
              Coming Soon
            </h2>
            <div className="w-16 h-0.5 bg-brand-gold/40 mx-auto mb-5" />
            <p className="text-sm text-white/50 leading-relaxed max-w-md mx-auto mb-8">
              Our original signature fragrances are currently in development. We are carefully crafting unique
              olfactory experiences exclusively under the Sajid Hassan Fragrance brand.
            </p>
            <p className="text-xs text-brand-gold/60 font-semibold mb-8 uppercase tracking-widest">
              — Stay tuned for our exclusive launch —
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/custom-perfume"
                className="inline-flex items-center gap-2 bg-brand-gold hover:bg-brand-gold-light text-brand-black px-6 py-3 rounded-xl font-serif font-bold text-sm uppercase tracking-wider transition-all shadow-gold"
              >
                <Sparkles className="w-4 h-4" /> Build Your Custom Perfume
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 border border-brand-gold/30 hover:border-brand-gold text-white/70 hover:text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all"
              >
                Browse All Products <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTA Strip */}
      <div className="border-t border-brand-gold/10 bg-[#07070a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-serif font-bold text-lg text-white mb-1">
              Can&apos;t find what you&apos;re looking for?
            </h3>
            <p className="text-sm text-white/50">
              Create your own custom perfume with our Bespoke Perfumery Studio.
            </p>
          </div>
          <Link
            href="/custom-perfume"
            className="inline-flex items-center gap-2 bg-brand-gold hover:bg-brand-gold-light text-brand-black px-7 py-3.5 rounded-xl font-serif font-bold text-sm uppercase tracking-wider transition-all shadow-gold flex-shrink-0"
          >
            <Sparkles className="w-4 h-4" /> Custom Perfume Studio
          </Link>
        </div>
      </div>
    </div>
  );
}
