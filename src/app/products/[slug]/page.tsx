"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Sparkles,
  MessageCircle,
  MapPin,
  Clock,
  ChevronRight,
} from "lucide-react";
import { getProductBySlug, getAllProducts, syncProductsFromServer } from "@/lib/store";
import { Product, ProductVariant } from "@/types";
import { formatPrice, createWhatsAppChatUrl, generateProductInquiryMessage, STORE_PHONE_DISPLAY } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductImageGallery } from "@/components/product/ProductImageGallery";
import { ProductReviewsSection } from "@/components/product/ProductReviewsSection";

export default function ProductDetailPage({ params: propParams }: { params?: { slug?: string } }) {
  const routerParams = useParams();
  const router = useRouter();
  const slug = (propParams?.slug || routerParams?.slug) as string;

  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [product, setProduct] = useState<Product | null>(() => {
    if (slug) {
      return getProductBySlug(slug) || null;
    }
    return null;
  });
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(() => {
    if (slug) {
      const found = getProductBySlug(slug);
      return found?.variants && found.variants.length > 0 ? found.variants[0] : undefined;
    }
    return undefined;
  });
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"description" | "details" | "shipping">("description");

  useEffect(() => {
    if (!slug) return;
    const found = getProductBySlug(slug);
    if (found) {
      setProduct(found);
      if (found.variants && found.variants.length > 0) {
        setSelectedVariant(found.variants[0]);
      }
    }
    syncProductsFromServer(true).then((list) => {
      const serverFound = list.find((p) => p.slug === slug || p.id === slug);
      if (serverFound) {
        setProduct(serverFound);
        if (serverFound.variants && serverFound.variants.length > 0) {
          setSelectedVariant((prev) => prev || serverFound.variants![0]);
        }
      }
    });
  }, [slug]);

  if (!product) {
    return (
      <div className="min-h-screen bg-brand-ivory flex flex-col items-center justify-center p-6 text-center">
        <h2 className="font-serif text-2xl font-bold text-brand-black mb-2">Product Not Found</h2>
        <p className="text-xs text-brand-espresso/60 mb-6">
          The requested luxury product could not be located or may have been updated.
        </p>
        <Link
          href="/products"
          className="bg-brand-black text-brand-gold px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const isWishlisted = isInWishlist(product.id);
  const currentPrice = selectedVariant ? selectedVariant.price : product.price;
  const currentStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;
  const allImages = product.images?.length > 0 ? product.images : ["/images/products/imported-perfume.jpg"];

  const handleAddToCart = () => {
    addToCart(product, selectedVariant, quantity);
  };

  const handleBuyNow = () => {
    addToCart(product, selectedVariant, quantity);
    router.push("/checkout");
  };

  const handleWhatsAppInquiry = () => {
    const msg = generateProductInquiryMessage(product, selectedVariant?.name);
    window.open(createWhatsAppChatUrl(msg), "_blank");
  };

  const relatedProducts = getAllProducts()
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="bg-brand-ivory min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-brand-espresso/60 mb-8 overflow-x-auto whitespace-nowrap">
          <Link href="/" className="hover:text-brand-gold-dark">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/products" className="hover:text-brand-gold-dark">Products</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href={`/categories/${product.categorySlug}`} className="hover:text-brand-gold-dark">{product.category}</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-brand-black truncate max-w-xs">{product.name}</span>
        </nav>

        {/* Product Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 bg-white p-4 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl border border-brand-beige/50 shadow-sm">
          {/* Left Column: Multi-Image Responsive Gallery with Touch Swipe & Zoom */}
          <div className="lg:col-span-6">
            <ProductImageGallery
              images={allImages}
              productName={product.name}
              isBestSeller={product.isBestSeller}
              isNewArrival={product.isNewArrival}
              discountPercent={
                product.discountPercentage ||
                (product.compareAtPrice && product.compareAtPrice > currentPrice
                  ? Math.round(((product.compareAtPrice - currentPrice) / product.compareAtPrice) * 100)
                  : null)
              }
            />
          </div>

          {/* Right Column: Details & Actions */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div>
              {/* Brand & Category */}
              <div className="flex items-center justify-between text-xs text-brand-espresso/60 mb-2">
                <span className="font-bold uppercase tracking-widest text-brand-gold-dark">{product.brand}</span>
                <span>Category: {product.category}</span>
              </div>

              {/* Title */}
              <h1 className="font-serif font-bold text-2xl sm:text-3xl text-brand-black leading-tight">
                {product.name}
              </h1>

              {/* Price & SKU */}
              <div className="mt-4 flex items-baseline gap-4 pb-4 border-b border-brand-beige/40">
                <span className="font-sans font-bold text-3xl text-brand-black">
                  {formatPrice(currentPrice)}
                </span>
                {product.compareAtPrice && product.compareAtPrice > currentPrice && (
                  <span className="text-sm text-brand-espresso/50 line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
                <span
                  className={`ml-auto text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                    currentStock > 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"
                  }`}
                >
                  {currentStock > 0 ? `In Stock (${currentStock} available)` : "Out of Stock"}
                </span>
              </div>

              {/* Short Bio */}
              <p className="text-xs sm:text-sm text-brand-espresso/80 font-sans leading-relaxed my-4">
                {product.shortDescription}
              </p>

              {/* Variants Selector (If available) */}
              {product.variants && product.variants.length > 0 && (
                <div className="space-y-3 pt-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black block">
                    Select Available Size / Option:
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`py-2 px-4 rounded-xl border text-xs font-semibold transition-all ${
                          selectedVariant?.id === v.id
                            ? "border-brand-gold bg-brand-gold/15 text-brand-gold-dark shadow-sm"
                            : "border-brand-beige/60 text-brand-black hover:border-brand-gold/50"
                        }`}
                      >
                        {v.name} – {formatPrice(v.price)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity Stepper */}
              <div className="flex items-center gap-4 pt-4">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-black">Quantity:</span>
                <div className="flex items-center border border-brand-beige rounded-xl bg-brand-ivory-light p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 flex items-center justify-center text-brand-black hover:text-brand-gold-dark font-bold"
                  >
                    -
                  </button>
                  <span className="w-10 text-center font-bold text-xs text-brand-black">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 flex items-center justify-center text-brand-black hover:text-brand-gold-dark font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="space-y-3 pt-4 border-t border-brand-beige/40">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={currentStock <= 0}
                  className="w-full bg-brand-black hover:bg-brand-black/90 text-brand-gold py-4 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" /> Add to Cart
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={currentStock <= 0}
                  className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-4 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  Buy Now <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* WhatsApp Inquiry & Wishlist */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleWhatsAppInquiry}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-sans font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" /> Inquire via WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  className={`p-3 rounded-xl border transition-all ${
                    isWishlisted
                      ? "border-red-500 bg-red-50 text-red-500"
                      : "border-brand-beige text-brand-black hover:border-brand-gold"
                  }`}
                  title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                >
                  <Heart className={`w-5 h-5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
                </button>
              </div>
            </div>

            {/* Store Pickup Notice */}
            <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/50 text-xs text-brand-espresso/80 space-y-2">
              <p className="flex items-center gap-2 font-semibold text-brand-black">
                <MapPin className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                <span>Available for immediate pickup at Shop #139, Ocean Mall, Clifton, Karachi.</span>
              </p>
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
                <span>Karachi same-day/next-day dispatch. Nationwide COD via express courier (2-4 business days).</span>
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Tabs Section */}
        <div className="mt-12 bg-white rounded-3xl p-6 sm:p-10 border border-brand-beige/50">
          <div className="flex border-b border-brand-beige/40 gap-6 text-sm font-serif font-bold">
            <button
              onClick={() => setActiveTab("description")}
              className={`pb-3 uppercase tracking-wider transition-colors ${
                activeTab === "description" ? "border-b-2 border-brand-gold text-brand-gold-dark" : "text-brand-espresso/50 hover:text-brand-black"
              }`}
            >
              Full Description
            </button>
            <button
              onClick={() => setActiveTab("details")}
              className={`pb-3 uppercase tracking-wider transition-colors ${
                activeTab === "details" ? "border-b-2 border-brand-gold text-brand-gold-dark" : "text-brand-espresso/50 hover:text-brand-black"
              }`}
            >
              Product Specifications
            </button>
            <button
              onClick={() => setActiveTab("shipping")}
              className={`pb-3 uppercase tracking-wider transition-colors ${
                activeTab === "shipping" ? "border-b-2 border-brand-gold text-brand-gold-dark" : "text-brand-espresso/50 hover:text-brand-black"
              }`}
            >
              Delivery & Authenticity
            </button>
          </div>

          <div className="py-6 text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
            {activeTab === "description" && (
              <div className="space-y-4">
                <p>{product.description}</p>
                {product.details?.usageInstructions && (
                  <div className="mt-4 p-4 rounded-xl bg-brand-ivory-light border border-brand-beige/30">
                    <h5 className="font-serif font-bold text-brand-black mb-1">Recommended Application:</h5>
                    <p>{product.details.usageInstructions}</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "details" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 border-b border-brand-beige/30 flex justify-between">
                  <span className="font-semibold text-brand-black">Brand:</span>
                  <span>{product.brand}</span>
                </div>
                <div className="p-3 border-b border-brand-beige/30 flex justify-between">
                  <span className="font-semibold text-brand-black">Category:</span>
                  <span>{product.category}</span>
                </div>
                {product.details?.volume && (
                  <div className="p-3 border-b border-brand-beige/30 flex justify-between">
                    <span className="font-semibold text-brand-black">Volume / Weight:</span>
                    <span>{product.details.volume}</span>
                  </div>
                )}
                {product.details?.origin && (
                  <div className="p-3 border-b border-brand-beige/30 flex justify-between">
                    <span className="font-semibold text-brand-black">Country of Origin:</span>
                    <span>{product.details.origin}</span>
                  </div>
                )}
                {product.sku && (
                  <div className="p-3 border-b border-brand-beige/30 flex justify-between">
                    <span className="font-semibold text-brand-black">SKU:</span>
                    <span>{product.sku}</span>
                  </div>
                )}
              </div>
            )}

            {activeTab === "shipping" && (
              <div className="space-y-3">
                <p>
                  • <strong>Karachi Deliveries:</strong> Dispatched via dedicated courier. Typical delivery within 24–48 hours. Delivery charge is Rs. 200 (FREE on orders over Rs. 5,000).
                </p>
                <p>
                  • <strong>Nationwide Delivery (Pakistan):</strong> Dispatched via TCS / Leopards Courier with live tracking code. 2–4 business days delivery time. Standard rate Rs. 250.
                </p>
                <p>
                  • <strong>Authenticity Guarantee:</strong> All products are 100% genuine and inspected personally at our Ocean Mall Clifton branch prior to packaging.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews & Star Ratings Section */}
        <ProductReviewsSection productId={product.id} productName={product.name} />

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h3 className="font-serif font-bold text-2xl text-brand-black mb-6 text-center sm:text-left">
              YOU MAY ALSO ADORE
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
