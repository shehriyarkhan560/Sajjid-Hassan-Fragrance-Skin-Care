"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  Search,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
  Phone,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";

interface TrackedOrder {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  updatedAt?: string;
  city: string;
  courierInfo?: {
    company: string;
    trackingNumber: string;
    trackingUrl: string;
  } | null;
  itemsCount: number;
  totalAmount: number;
  statusHistory: Array<{
    status: string;
    timestamp: string;
    note?: string;
  }>;
  items: Array<{
    productName: string;
    quantity: number;
    variantDetails?: string;
    imageUrl?: string;
  }>;
}

const ORDER_STEPS = [
  { status: "Pending", label: "Order Received" },
  { status: "Confirmed", label: "Order Confirmed" },
  { status: "Processing", label: "In Preparation" },
  { status: "Packed", label: "Packed at Boutique" },
  { status: "Shipped", label: "Dispatched with Courier" },
  { status: "Delivered", label: "Delivered" },
];

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setOrder(null);

    const cleanOrderNum = orderNumber.trim();
    const cleanPhone = phone.trim();

    if (!cleanOrderNum || !cleanPhone) {
      setErrorMsg("Please enter both your Order Number and registered phone number.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(cleanOrderNum)}&phone=${encodeURIComponent(cleanPhone)}`
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Unable to find order matching these details.");
      } else {
        setOrder(data.order);
      }
    } catch (err) {
      console.error("Track order error:", err);
      setErrorMsg("Network error checking order. Please try again or contact WhatsApp support.");
    } finally {
      setIsLoading(false);
    }
  };

  const getStepIndex = (currentStatus: string) => {
    if (currentStatus === "Delivered") return 5;
    if (currentStatus === "Shipped") return 4;
    if (currentStatus === "Packed") return 3;
    if (currentStatus === "Processing") return 2;
    if (currentStatus === "Confirmed" || currentStatus === "Payment Verification Pending") return 1;
    return 0;
  };

  const currentStep = order ? getStepIndex(order.orderStatus) : 0;

  return (
    <div className="bg-brand-ivory min-h-screen py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Title */}
        <div className="text-center space-y-2">
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block">
            Real-Time Logistics
          </span>
          <h1 className="font-serif font-bold text-3xl sm:text-4xl text-brand-black">
            TRACK YOUR LUXURY SHIPMENT
          </h1>
          <p className="text-xs sm:text-sm text-brand-espresso/70 max-w-lg mx-auto">
            Enter your Sajid Hassan Order Number and the phone number used at checkout to track real-time delivery progress.
          </p>
        </div>

        {/* Tracking Input Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-beige/60 shadow-luxury space-y-4">
          <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5 space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                Order Number *
              </label>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g. SH-2026-1001"
                className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs font-mono font-bold uppercase focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="sm:col-span-4 space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-brand-black">
                Registered Phone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0321-1234567"
                className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs font-mono focus:outline-none focus:border-brand-gold"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? "Searching..." : "Track Order"}
              </button>
            </div>
          </form>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Order Details Display Card */}
        {order && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-brand-beige/60 shadow-luxury space-y-8 animate-fadeIn">
            {/* Top Order Summary Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
              <div>
                <span className="text-xs font-bold text-brand-espresso/60 uppercase block">Consignment Reference</span>
                <h3 className="font-serif font-bold text-2xl text-brand-black">#{order.orderNumber}</h3>
                <p className="text-xs text-brand-espresso/70 mt-0.5">
                  Placed on {new Date(order.createdAt).toLocaleDateString("en-PK", { dateStyle: "long" })}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase bg-brand-gold/15 text-brand-gold-dark border border-brand-gold/30">
                  Status: {order.orderStatus}
                </span>
                <span className="px-3 py-1.5 rounded-full text-xs font-semibold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Payment: {order.paymentStatus}
                </span>
              </div>
            </div>

            {/* Delivery Progress Stepper */}
            <div className="space-y-4">
              <h4 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand-gold" /> Shipment Progress
              </h4>

              {order.orderStatus === "Cancelled" ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  This order was cancelled. Please contact our WhatsApp concierge if you have questions.
                </div>
              ) : (
                <div className="relative pt-2">
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                    {ORDER_STEPS.map((s, idx) => {
                      const isComplete = idx <= currentStep;
                      const isCurrent = idx === currentStep;
                      return (
                        <div key={s.status} className="flex flex-col items-center space-y-2">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                              isComplete
                                ? "bg-brand-black text-brand-gold ring-4 ring-brand-gold/20"
                                : "bg-gray-100 text-gray-400 border border-gray-200"
                            }`}
                          >
                            {isComplete ? <CheckCircle2 className="w-4 h-4 text-brand-gold" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[11px] uppercase tracking-wider font-semibold ${
                              isCurrent ? "font-bold text-brand-black underline decoration-brand-gold decoration-2" : isComplete ? "text-brand-black" : "text-gray-400"
                            }`}
                          >
                            {s.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Courier Tracking Partner Card */}
            {order.courierInfo && order.courierInfo.trackingNumber && (
              <div className="p-5 rounded-2xl bg-brand-ivory-light border border-brand-beige space-y-2 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold uppercase text-[10px] text-brand-espresso/60 block">Assigned Courier Partner:</span>
                    <h5 className="font-serif font-bold text-base text-brand-black">{order.courierInfo.company}</h5>
                    <p className="font-mono text-brand-gold-dark font-bold text-sm">
                      Tracking / Consignment #: {order.courierInfo.trackingNumber}
                    </p>
                  </div>

                  {order.courierInfo.trackingUrl && (
                    <a
                      href={order.courierInfo.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-5 py-2.5 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm self-start sm:self-auto"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View on {order.courierInfo.company} Portal
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Items in Consignment */}
            <div className="space-y-3 pt-4 border-t border-brand-beige/40">
              <h4 className="font-serif font-bold text-base text-brand-black">Consignment Package Details</h4>
              <div className="divide-y divide-brand-beige/30">
                {order.items.map((it, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-brand-black">{it.productName}</p>
                      {it.variantDetails && (
                        <p className="text-[11px] text-brand-espresso/60">Specification: {it.variantDetails}</p>
                      )}
                    </div>
                    <span className="font-mono font-bold text-brand-black">Qty: {it.quantity}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center text-sm font-bold text-brand-black pt-3 border-t border-brand-beige/40">
                <span>Total Consignment Value:</span>
                <span className="text-brand-gold-dark text-lg font-serif">{formatPrice(order.totalAmount)}</span>
              </div>
            </div>

            {/* Assistance Banner */}
            <div className="p-4 rounded-2xl bg-brand-ivory-light/60 border border-brand-beige/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand-gold flex-shrink-0" />
                <span>Need urgent address correction or special delivery time request?</span>
              </div>
              <a
                href={createWhatsAppChatUrl(`Hello Sajid Hassan Concierge! Regarding my Order #${order.orderNumber}.`)}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-emerald-700 hover:underline flex items-center gap-1 flex-shrink-0"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp Boutique Team
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
