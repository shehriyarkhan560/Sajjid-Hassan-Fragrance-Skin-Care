import React from "react";
import Link from "next/link";
import { STORE_ADDRESS } from "@/lib/utils";

export default function TermsAndConditionsPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center">
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
            Store Terms
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">
            TERMS & CONDITIONS
          </h1>
          <div className="w-16 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="text-xs sm:text-sm text-brand-espresso/70">
            Terms of service and store guidelines for SAJID HASSAN FRAGRANCE & SKIN CARE
          </p>
        </div>

        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-brand-beige/50 shadow-sm space-y-6 text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">1. Store Identity & Operations</h2>
            <p>
              This website is operated by <strong>SAJID HASSAN – FRAGRANCE & SKIN CARE</strong>, having its registered physical boutique at Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi, Pakistan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">2. Product Pricing & Currency</h2>
            <p>
              All prices displayed on this website are in Pakistani Rupees (PKR / Rs.) and are inclusive of standard local packaging. We reserve the right to correct any inadvertent clerical pricing errors.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">3. Order Acceptance & Verification</h2>
            <p>
              Upon placing an order online or via WhatsApp, you will receive an order confirmation number. For Cash on Delivery orders, our team may verify your delivery phone number via call or WhatsApp prior to package dispatch.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif font-bold text-base text-brand-black">4. Intellectual Property</h2>
            <p>
              All trademarks, product photography taken in our Ocean Mall boutique, brand graphics, and custom bottle emblems are the intellectual property of SAJID HASSAN. Unauthorized reproduction is prohibited.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
