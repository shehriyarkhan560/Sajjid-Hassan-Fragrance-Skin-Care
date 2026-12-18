import React from "react";
import { Award, Truck, MapPin } from "lucide-react";

const TRUST_BENEFITS = [
  {
    icon: Award,
    label: "Authentic Fragrances",
  },
  {
    icon: Truck,
    label: "Cash on Delivery",
  },
  {
    icon: MapPin,
    label: "Physical Store at Ocean Mall",
  },
];

export function WhyChooseSection() {
  return (
    <section aria-label="Why Choose Sajid Hassan" className="py-7 sm:py-10 bg-brand-ivory">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-serif text-lg sm:text-2xl font-bold text-brand-black text-center mb-4 sm:mb-6">
          Why Choose Sajid Hassan
        </h2>

        <div className="grid grid-cols-3 gap-2 sm:gap-6">
          {TRUST_BENEFITS.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-xl bg-white border border-brand-beige/60 shadow-sm text-center sm:text-left"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="font-serif font-semibold text-[11px] sm:text-sm text-brand-black leading-tight">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
