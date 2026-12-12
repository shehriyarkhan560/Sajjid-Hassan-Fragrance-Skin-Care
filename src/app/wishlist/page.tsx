"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag, ArrowRight } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import { ProductCard } from "@/components/product/ProductCard";

export default function WishlistPage() {
  const { wishlist, wishlistCount } = useWishlist();

  if (wishlistCount === 0) {
    return (
      <div className="bg-brand-ivory min-h-screen py-20">
        <div className="max-w-md mx-auto px-4 text-center bg-white p-12 rounded-3xl border border-brand-beige/50 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-brand-ivory-light flex items-center justify-center mx-auto text-brand-gold-dark mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h1 className="font-serif font-bold text-2xl text-brand-black mb-2">Your Wishlist is Empty</h1>
          <p className="text-xs text-brand-espresso/60 mb-6">
            Save your favorite perfumes, incense burners, and skincare products to your wishlist for later.
          </p>
          <Link
            href="/products"
            className="bg-brand-black text-brand-gold px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider"
          >
            Explore Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-ivory min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-brand-beige/40">
          <div>
            <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-1">
              Saved Favorites
            </span>
            <h1 className="font-serif font-bold text-3xl text-brand-black">MY WISHLIST ({wishlistCount})</h1>
          </div>
          <Link
            href="/products"
            className="text-xs uppercase tracking-wider font-bold text-brand-gold-dark hover:text-brand-black flex items-center gap-1"
          >
            Continue Shopping <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}
