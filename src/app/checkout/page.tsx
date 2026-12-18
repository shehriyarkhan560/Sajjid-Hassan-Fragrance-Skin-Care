"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  Truck,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Building2,
  Smartphone,
  Banknote,
  Globe,
  Tag,
  Copy,
  Lock,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { saveOrderToServer, DEFAULT_STORE_SETTINGS } from "@/lib/store";
import { formatPrice } from "@/lib/utils";
import { OrderItem, PaymentMethodConfig, StoreSettings } from "@/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, subtotal, clearCart } = useCart();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [city, setCity] = useState("Karachi");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // Payment methods
  const [availableMethods, setAvailableMethods] = useState<PaymentMethodConfig[]>([]);
  const [selectedMethodId, setSelectedMethodId] = useState<string>("pm-cod");
  const [transactionId, setTransactionId] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // Coupon states
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [couponMessage, setCouponMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  // Submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Abandoned cart tracking ref
  const abandonedTrackedRef = useRef(false);

  // 1. Fetch live active payment methods and store shipping settings from backend
  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});

    fetch("/api/payment-methods?activeOnly=true")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.methods && data.methods.length > 0) {
          setAvailableMethods(data.methods);
          const firstActive = data.methods.find((m: PaymentMethodConfig) => m.isActive);
          if (firstActive) {
            setSelectedMethodId(firstActive.id);
          }
        }
      })
      .catch((err) => console.warn("Load payment methods error:", err));
  }, []);

  // 2. Track abandoned cart when customer enters contact info
  useEffect(() => {
    if (customerPhone.trim().length >= 10 && !abandonedTrackedRef.current && cart.length > 0) {
      abandonedTrackedRef.current = true;
      fetch("/api/abandoned-carts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || undefined,
          items: cart,
          subtotal,
        }),
      }).catch((e) => console.warn("Cart track note:", e));
    }
  }, [customerName, customerPhone, customerEmail, cart, subtotal]);

  // Dynamic Shipping Fee based on city & threshold
  const isFreeShipping = subtotal >= settings.freeShippingThreshold;
  const shippingFee = isFreeShipping
    ? 0
    : city === "Karachi"
    ? settings.shippingFeeKarachi
    : settings.shippingFeeNationwide;

  // Grand Total calculation
  const total = Math.max(0, subtotal - discountAmount + shippingFee);

  // Selected payment config object
  const selectedMethod = availableMethods.find((m) => m.id === selectedMethodId);

  // Apply Coupon Handler
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponCodeInput.trim().toUpperCase();
    if (!clean) return;

    setIsValidatingCoupon(true);
    setCouponMessage(null);

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: clean,
          subtotal,
        }),
      });
      const data = await res.json();

      if (data.valid) {
        setAppliedCoupon(clean);
        setDiscountAmount(data.discountAmount);
        setCouponMessage({ text: data.message, type: "success" });
      } else {
        setCouponMessage({ text: data.message, type: "error" });
        setAppliedCoupon(null);
        setDiscountAmount(0);
      }
    } catch (err) {
      setCouponMessage({ text: "Error verifying coupon. Please try again.", type: "error" });
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  if (cart.length === 0) {
    return (
      <div className="bg-brand-ivory min-h-screen py-20">
        <div className="max-w-md mx-auto px-4 text-center bg-white p-10 rounded-3xl border border-brand-beige/50">
          <ShoppingBag className="w-12 h-12 text-brand-gold-dark mx-auto mb-3" />
          <h2 className="font-serif font-bold text-xl text-brand-black mb-2">Your Cart is Empty</h2>
          <p className="text-xs text-brand-espresso/60 mb-6">
            Please add luxury items to your cart before proceeding to checkout.
          </p>
          <Link
            href="/products"
            className="bg-brand-black text-brand-gold px-6 py-3 rounded-xl font-bold text-xs uppercase"
          >
            Explore Catalog
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim() || !city.trim()) {
      setErrorMessage("Please fill in all required delivery fields (Name, Phone, City, and Full Address).");
      return;
    }

    setIsSubmitting(true);

    try {
      const orderItems: OrderItem[] = cart.map((item) => {
        if (item.customPerfume) {
          return {
            itemType: "custom_perfume",
            productId: item.customPerfume.basePerfumeId,
            productName: item.customPerfume.basePerfumeName
              ? `Custom ${item.customPerfume.basePerfumeName} (${item.customPerfume.bottleSize})`
              : `Custom ${item.customPerfume.fragranceType} (${item.customPerfume.bottleSize})`,
            variantDetails: `${item.customPerfume.oilQuantityLabel || item.customPerfume.oilConcentration} • ${item.customPerfume.bottleName || "Standard Bottle"}`,
            customPerfumeDetails: item.customPerfume,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            imageUrl:
              item.customPerfume.bottleImage ||
              item.customPerfume.basePerfumeImage ||
              "/images/products/custom-perfume.jpg",
          };
        }
        if (item.giftBundle) {
          return {
            itemType: "gift_bundle",
            productName: `Gift Bundle: ${item.giftBundle.name}`,
            variantDetails: `${item.giftBundle.category} (${item.giftBundle.items.length} products)`,
            bundleDetails: {
              bundleId: item.giftBundle.id,
              bundleName: item.giftBundle.name,
              category: item.giftBundle.category,
              subcategory: item.giftBundle.subcategory,
              giftPackagingInfo: item.giftBundle.giftPackagingInfo,
              giftMessage: item.giftMessage || item.giftBundle.giftMessage,
              packagingCharge: item.giftBundle.packagingCharge,
              originalCombinedPrice: item.giftBundle.originalCombinedPrice,
              bundlePrice: item.giftBundle.bundlePrice,
              items: item.giftBundle.items,
            },
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            imageUrl: item.giftBundle.coverImage || "/images/products/skincare-set.jpg",
          };
        }
        if (item.testerSet) {
          return {
            itemType: "tester_set",
            productName: `Tester Set: ${item.testerSet.name}`,
            variantDetails: `${item.testerSet.collection} (${item.testerSet.testerCount} testers)`,
            testerSetDetails: {
              testerSetId: item.testerSet.id,
              testerSetName: item.testerSet.name,
              collection: item.testerSet.collection,
              packagingDetails: item.testerSet.packagingDetails,
              totalTesters: item.testerSet.testerCount,
              items: item.testerSet.items,
            },
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            imageUrl: item.testerSet.coverImage || "/images/products/custom-perfume.jpg",
          };
        }
        return {
          itemType: "product",
          productId: item.productId,
          productName: item.product?.name || "Product",
          variantDetails: item.variant?.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          imageUrl: item.product?.images?.[0] || "/images/products/imported-perfume.jpg",
        };
      });

      const methodName = selectedMethod ? selectedMethod.name : "Cash on Delivery";
      const isManualPrepaid =
        selectedMethod?.type === "bank" ||
        selectedMethod?.type === "easypaisa" ||
        selectedMethod?.type === "jazzcash";

      const orderPayload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerWhatsapp: customerWhatsapp.trim() || customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        city: city.trim(),
        deliveryAddress: deliveryAddress.trim(),
        orderNotes: orderNotes.trim() || undefined,
        paymentMethod: methodName,
        orderStatus: (isManualPrepaid ? "Payment Verification Pending" : "Pending") as any,
        paymentStatus: (isManualPrepaid ? "Pending" : "Pending") as any,
        paymentDetails: {
          methodId: selectedMethodId,
          methodName,
          transactionId: transactionId.trim() || undefined,
          verificationStatus: (isManualPrepaid ? "Unverified" : undefined) as any,
        },
        couponCode: appliedCoupon || undefined,
        discountAmount: discountAmount || 0,
        items: orderItems,
        subtotal,
        shippingFee,
        totalAmount: total,
      };

      const newOrder = await saveOrderToServer(orderPayload);

      // If manual prepaid with TID, post to verification queue
      if (isManualPrepaid) {
        fetch("/api/payment-verifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: newOrder.id,
            orderNumber: newOrder.orderNumber,
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            paymentMethod: methodName,
            paymentAmount: total,
            transactionId: transactionId.trim() || undefined,
            verificationStatus: "Unverified",
            internalNotes: `Customer checked out via ${methodName}. TID: ${transactionId.trim() || "Pending receipt"}`,
          }),
        }).catch((err) => console.warn("Verification submit note:", err));
      }

      clearCart();
      router.push(`/checkout/success?orderNumber=${newOrder.orderNumber}`);
    } catch (err) {
      console.error(err);
      setErrorMessage(
        (err as any)?.message ||
          "An unexpected error occurred while placing your order. Please try again or order via WhatsApp."
      );
      setIsSubmitting(false);
    }
  };

  const pakistanCities = [
    "Karachi",
    "Lahore",
    "Islamabad",
    "Rawalpindi",
    "Faisalabad",
    "Multan",
    "Peshawar",
    "Quetta",
    "Sialkot",
    "Gujranwala",
    "Hyderabad",
    "Abbottabad",
    "Bahawalpur",
    "Sukkur",
    "Other City",
  ];

  return (
    <div className="bg-brand-ivory min-h-screen py-10 md:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-gold-dark hover:text-brand-black mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Cart
        </Link>

        <h1 className="font-serif font-bold text-3xl sm:text-4xl text-brand-black mb-8">
          SECURE LUXURY CHECKOUT
        </h1>

        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Customer Details & Payment Methods */}
          <div className="lg:col-span-7 space-y-6">
            {/* Delivery Information Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-4">
              <h2 className="font-serif font-bold text-lg text-brand-black border-b border-brand-beige/40 pb-3 flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-gold" /> Delivery & Contact Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Full Name */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Kamran Siddiqui"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Phone Number */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Phone Number (Active for SMS/Delivery) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 0321-1234567"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* WhatsApp Number */}
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    WhatsApp Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={customerWhatsapp}
                    onChange={(e) => setCustomerWhatsapp(e.target.value)}
                    placeholder="e.g. 0321-1234567"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Email Address */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Email Address (For Digital Order Invoice)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="e.g. customer@example.com"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Destination City */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Destination City <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black font-semibold focus:outline-none focus:border-brand-gold"
                  >
                    {pakistanCities.map((c) => (
                      <option key={c} value={c}>
                        {c} {c === "Karachi" ? `(Local Boutique Dispatch: ${settings.shippingFeeKarachi} PKR)` : `(Courier: ${settings.shippingFeeNationwide} PKR)`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Street Address */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Complete Street Address <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Apartment #, Street name, Sector / Area / Phase, Landmark"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Special Instructions */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                    Order Notes / Special Delivery Instructions
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g. Call before delivery, gift wrap, deliver after 5 PM"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Payment Method Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-4">
              <h2 className="font-serif font-bold text-lg text-brand-black border-b border-brand-beige/40 pb-3 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-gold" /> Select Payment Method
                </span>
                <span className="text-[11px] font-sans font-normal text-brand-espresso/60 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-600" /> 256-Bit SSL Encrypted
                </span>
              </h2>

              <div className="space-y-3 pt-2">
                {availableMethods.length === 0 ? (
                  <div className="p-4 text-xs text-brand-espresso/60">Loading payment options...</div>
                ) : (
                  availableMethods.map((m) => (
                    <label
                      key={m.id}
                      className={`block p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                        selectedMethodId === m.id
                          ? "border-brand-gold bg-brand-ivory-light/60 shadow-sm ring-1 ring-brand-gold/30"
                          : "border-brand-beige/40 hover:border-brand-gold/40"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="paymentMethodRadio"
                          checked={selectedMethodId === m.id}
                          onChange={() => setSelectedMethodId(m.id)}
                          className="mt-1 accent-brand-gold"
                        />
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-serif font-bold text-sm text-brand-black">{m.name}</span>
                            <span className="text-[10px] uppercase font-bold text-brand-gold-dark bg-brand-gold/10 px-2 py-0.5 rounded">
                              {m.type === "cod" ? "Pay on Delivery" : "Instant Prepayment"}
                            </span>
                          </div>

                          <p className="text-xs text-brand-espresso/75">{m.instructions}</p>

                          {/* Bank Details Dropdown when selected */}
                          {selectedMethodId === m.id && (m.accountNumber || m.accountTitle || m.iban) && (
                            <div className="mt-3 p-4 rounded-xl bg-white border border-brand-gold/30 text-xs space-y-2 animate-fadeIn">
                              <h5 className="font-bold text-brand-black uppercase text-[10px] tracking-wider text-brand-gold-dark border-b border-brand-gold/20 pb-1">
                                Official Store Account Details:
                              </h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                                {m.accountTitle && (
                                  <div>
                                    <span className="text-brand-espresso/60 block">Account Title:</span>
                                    <strong className="text-brand-black">{m.accountTitle}</strong>
                                  </div>
                                )}
                                {m.bankName && (
                                  <div>
                                    <span className="text-brand-espresso/60 block">Bank / Provider:</span>
                                    <strong className="text-brand-black">{m.bankName}</strong>
                                  </div>
                                )}
                                {m.accountNumber && (
                                  <div className="flex items-center gap-1.5">
                                    <div>
                                      <span className="text-brand-espresso/60 block">Account #:</span>
                                      <strong className="font-mono text-brand-gold-dark text-xs font-bold">
                                        {m.accountNumber}
                                      </strong>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        copyToClipboard(m.accountNumber!, `acc-${m.id}`);
                                      }}
                                      className="p-1 rounded text-brand-espresso/50 hover:text-brand-black"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                    {copiedId === `acc-${m.id}` && (
                                      <span className="text-[9px] text-emerald-600 font-bold">Copied!</span>
                                    )}
                                  </div>
                                )}
                                {m.iban && (
                                  <div className="sm:col-span-2">
                                    <span className="text-brand-espresso/60 block">IBAN:</span>
                                    <strong className="font-mono text-[11px] text-brand-black">{m.iban}</strong>
                                  </div>
                                )}
                              </div>

                              {/* Transaction ID Input */}
                              <div className="pt-2 border-t border-brand-beige/40">
                                <label className="font-bold text-[11px] uppercase tracking-wider text-brand-black block mb-1">
                                  Transaction ID / TID (Optional now, can also send on WhatsApp)
                                </label>
                                <input
                                  type="text"
                                  value={transactionId}
                                  onChange={(e) => setTransactionId(e.target.value)}
                                  placeholder="e.g. EasyPaisa / JazzCash / Bank Ref # (e.g. 7192841)"
                                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:border-brand-gold"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Order Review Summary & Coupons */}
          <div className="lg:col-span-5 sticky top-28 bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-6">
            <h3 className="font-serif font-bold text-xl text-brand-black border-b border-brand-beige/40 pb-4">
              ORDER SUMMARY ({cart.length} {cart.length === 1 ? "Item" : "Items"})
            </h3>

            {/* Items Mini List */}
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1 divide-y divide-brand-beige/30">
              {cart.map((item) => (
                <div key={item.id} className="pt-2 first:pt-0 flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-brand-ivory-light flex-shrink-0 border border-brand-beige/40">
                    <Image
                      src={
                        item.customPerfume
                          ? item.customPerfume.bottleImage || item.customPerfume.basePerfumeImage || "/images/products/custom-perfume.jpg"
                          : item.giftBundle
                          ? item.giftBundle.coverImage || "/images/products/skincare-set.jpg"
                          : item.testerSet
                          ? item.testerSet.coverImage || "/images/products/custom-perfume.jpg"
                          : item.product?.images?.[0] || "/images/products/imported-perfume.jpg"
                      }
                      alt="Thumbnail"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="font-serif font-bold text-xs text-brand-black truncate">
                      {item.customPerfume
                        ? item.customPerfume.basePerfumeName || `Custom ${item.customPerfume.fragranceType}`
                        : item.giftBundle
                        ? `Gift Bundle: ${item.giftBundle.name}`
                        : item.testerSet
                        ? `Tester Box: ${item.testerSet.name}`
                        : item.product?.name}
                    </h5>
                    {item.variant && (
                      <p className="text-[10px] text-brand-espresso/60 truncate">{item.variant.name}</p>
                    )}
                    <p className="text-[10px] text-brand-espresso/60">
                      Qty: {item.quantity} × {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-sans font-bold text-xs text-brand-black">
                    {formatPrice(item.totalPrice)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo / Coupon Input */}
            <div className="pt-2 border-t border-brand-beige/40">
              <label className="text-[10px] font-bold uppercase tracking-wider text-brand-espresso/70 block mb-1">
                Have a Promo Code / Coupon?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCodeInput}
                  onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. LUXURY10"
                  className="flex-1 bg-brand-ivory-light border border-brand-beige rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase focus:outline-none focus:border-brand-gold"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={isValidatingCoupon || !couponCodeInput.trim()}
                  className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
                >
                  {isValidatingCoupon ? "..." : "Apply"}
                </button>
              </div>

              {couponMessage && (
                <p
                  className={`text-[11px] font-semibold mt-1.5 ${
                    couponMessage.type === "success" ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {couponMessage.text}
                </p>
              )}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-2 pt-4 border-t border-brand-beige/40 text-xs sm:text-sm text-brand-espresso/80">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-brand-black">{formatPrice(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" /> Coupon Discount ({appliedCoupon})
                  </span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Delivery ({city})</span>
                <span className="font-bold text-brand-black">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-700 font-bold">FREE DELIVERY</span>
                  ) : (
                    formatPrice(shippingFee)
                  )}
                </span>
              </div>

              <div className="flex justify-between text-lg font-bold text-brand-black pt-3 border-t border-brand-beige/40">
                <span>Grand Total</span>
                <span className="text-brand-gold-dark text-xl">{formatPrice(total)}</span>
              </div>
            </div>

            {/* Place Order Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-4 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all duration-300 shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? "Securing Your Order..." : "PLACE LUXURY ORDER NOW"}
            </button>

            <div className="text-[11px] text-center text-brand-espresso/60 space-y-1">
              <p>Physical Boutique: Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi.</p>
              <p className="text-emerald-700 font-semibold">Order updates will be sent via WhatsApp & SMS.</p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
