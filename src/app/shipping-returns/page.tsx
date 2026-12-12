import React from "react";
import Link from "next/link";
import { Truck, RotateCcw, ShieldCheck, Phone } from "lucide-react";
import { STORE_PHONE_DISPLAY, createWhatsAppChatUrl } from "@/lib/utils";

export default function ShippingReturnsPage() {
  return (
    <div className="bg-brand-ivory min-h-screen py-12 md:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center">
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
            Store Policies
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-brand-black">
            SHIPPING & RETURNS POLICY
          </h1>
          <div className="w-16 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="text-xs sm:text-sm text-brand-espresso/70">
            Clear, transparent policies for all deliveries across Karachi and nationwide Pakistan.
          </p>
        </div>

        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-brand-beige/50 shadow-sm space-y-8 text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
          {/* Section 1: Shipping */}
          <section className="space-y-3">
            <h2 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
              <Truck className="w-5 h-5 text-brand-gold" /> 1. Nationwide Delivery Information
            </h2>
            <p>
              We dispatch orders daily from our boutique located at <strong>Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi</strong>.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li>
                <strong>Karachi Express Delivery:</strong> 24 to 48 hours. Flat delivery rate of Rs. 200. Orders above Rs. 5,000 qualify for <strong>FREE DELIVERY</strong>.
              </li>
              <li>
                <strong>Nationwide Courier (Lahore, Islamabad, Rawalpindi, Peshawar, Quetta, Multan, Faisalabad, etc.):</strong> 2 to 4 business days via TCS / Leopards Courier. Flat delivery fee of Rs. 250.
              </li>
              <li>
                <strong>In-Store Pickup:</strong> Free instant collection is available at our Ocean Mall store during operational hours (11:30 AM – 11:00 PM).
              </li>
            </ul>
          </section>

          {/* Section 2: Cash on Delivery */}
          <section className="space-y-3 pt-6 border-t border-brand-beige/40">
            <h2 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-gold" /> 2. Cash on Delivery (COD) Protocol
            </h2>
            <p>
              Cash on Delivery is available across Pakistan. Our courier partner will collect the exact invoice amount in Pakistani Rupees (PKR) at the time of delivery. Please inspect the outer packaging prior to signing receipt.
            </p>
          </section>

          {/* Section 3: Returns & Exchange */}
          <section className="space-y-3 pt-6 border-t border-brand-beige/40">
            <h2 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-brand-gold" /> 3. Returns, Damages & Replacements
            </h2>
            <p>
              Due to hygiene and cosmetic preservation standards:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li>
                <strong>Transit Damages / Defective Items:</strong> If your perfume, candle, diffuser, or bakhoor burner arrives damaged during transit, please contact us on WhatsApp ({STORE_PHONE_DISPLAY}) within 24 hours of receiving the parcel with photographs of the item. We will dispatch an immediate replacement at zero extra cost.
              </li>
              <li>
                <strong>Custom Perfumes:</strong> Because custom signature perfumes are bespoke and hand-blended specifically according to the customer&apos;s chosen oil concentration, they cannot be returned unless damaged during shipping.
              </li>
              <li>
                <strong>Unopened Products:</strong> Factory-sealed products in their original packaging can be exchanged within 7 days at our Ocean Mall Clifton branch with presentation of the purchase invoice.
              </li>
            </ul>
          </section>

          {/* Contact Helpline */}
          <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-serif font-bold text-sm text-brand-black">Have a question regarding your parcel?</h4>
              <p className="text-xs text-brand-espresso/70">Reach our dispatch team immediately on WhatsApp.</p>
            </div>
            <a
              href={createWhatsAppChatUrl("Hello! I have a shipping inquiry.")}
              target="_blank"
              rel="noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" /> WhatsApp Support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
