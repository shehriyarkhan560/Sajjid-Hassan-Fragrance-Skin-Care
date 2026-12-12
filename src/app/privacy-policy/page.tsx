import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { STORE_ADDRESS, STORE_PHONE_DISPLAY } from "@/lib/utils";

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center">
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
            Legal & Trust
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">
            PRIVACY POLICY
          </h1>
          <div className="w-16 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="text-xs sm:text-sm text-brand-espresso/70">
            Last updated: November 2026 • SAJID HASSAN FRAGRANCE & SKIN CARE
          </p>
        </div>

        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-brand-beige/50 shadow-sm space-y-6 text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">1. Customer Information We Collect</h2>
            <p>
              When you place an order or create an account with SAJID HASSAN, we collect strictly necessary details including your name, delivery address, phone number, WhatsApp number, and optional email address. This information is utilized exclusively to process and dispatch your orders.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">2. Security & Confidentiality</h2>
            <p>
              Your personal details are treated with utmost confidentiality. We do not sell, rent, or lease customer contact information to any third parties. Delivery contact details are shared only with our trusted courier personnel (TCS / Leopards) solely for parcel delivery.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">3. WhatsApp Communications</h2>
            <p>
              When you choose to order or inquire via our official WhatsApp Business ({STORE_PHONE_DISPLAY}), your conversations remain protected within WhatsApp&apos;s end-to-end encryption.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">4. Contacting Us Regarding Your Data</h2>
            <p>
              If you wish to update or delete your customer account information, you can visit us at <strong>{STORE_ADDRESS}</strong> or message us directly on WhatsApp.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
