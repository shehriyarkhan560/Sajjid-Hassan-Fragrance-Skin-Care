"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  MapPin,
  Phone,
  Clock,
  Mail,
  Send,
  MessageCircle,
  Sparkles,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { STORE_ADDRESS, STORE_PHONE_DISPLAY, createWhatsAppChatUrl } from "@/lib/utils";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Product Inquiry");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          subject,
          message: message.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed to send inquiry");
      setSubmitted(true);
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppContact = () => {
    const defaultMsg = `Hello Sajid Hassan team! I am writing to you from your website contact page regarding an inquiry.`;
    window.open(createWhatsAppChatUrl(defaultMsg), "_blank");
  };

  return (
    <div className="bg-brand-ivory min-h-screen py-12 md:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header Title */}
        <div className="text-center max-w-3xl mx-auto">
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-2">
            Visit Our Boutique or Connect Online
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-brand-black tracking-tight">
            CONTACT & STORE LOCATION
          </h1>
          <div className="w-20 h-0.5 bg-brand-gold mx-auto my-4" />
          <p className="text-sm sm:text-base text-brand-espresso/80 font-sans leading-relaxed">
            We welcome you to experience our exquisite collection in person at Ocean Mall, Clifton, Karachi,
            or contact our dedicated fragrance concierge via WhatsApp.
          </p>
        </div>

        {/* Contact Info & Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Store Details & Actual Photographs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-6">
              <h2 className="font-serif font-bold text-xl text-brand-black border-b border-brand-beige/40 pb-4">
                Boutique Information
              </h2>

              <div className="space-y-4 text-xs sm:text-sm text-brand-espresso/80">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-brand-black">Physical Store Address:</h4>
                    <p className="mt-0.5 text-xs text-brand-espresso leading-relaxed">
                      Shop #139, 1st Floor, Ocean Mall, Khayaban-e-Iqbal, Block 9, Clifton, Karachi, Pakistan.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-brand-black">WhatsApp & Phone Support:</h4>
                    <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                      {STORE_PHONE_DISPLAY} (Direct WhatsApp & Calls)
                    </p>
                    <p className="text-[11px] text-brand-espresso/60">International: +92 321 2378401</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-brand-black">Boutique Operating Hours:</h4>
                    <p className="mt-0.5 text-xs text-brand-espresso">
                      Monday to Sunday: 11:30 AM – 11:00 PM (Open 7 Days a Week)
                    </p>
                  </div>
                </div>
              </div>

              {/* Direct WhatsApp Call to Action */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleWhatsAppContact}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-sans font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <MessageCircle className="w-4 h-4" /> Instant Chat on WhatsApp
                </button>
              </div>
            </div>

            {/* Authentic Store Photographs Showcase */}
            <div className="grid grid-cols-2 gap-4">
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-brand-gold/40 shadow-sm">
                <Image
                  src="/images/brand/store-entrance.jpg"
                  alt="Sajid Hassan Shop Entrance at Ocean Mall"
                  fill
                  className="object-cover"
                />
                <div className="absolute bottom-2 inset-x-2 p-2 bg-brand-black/80 backdrop-blur-xs rounded-lg text-white text-[10px] text-center font-bold">
                  Shop #139 Ocean Mall
                </div>
              </div>
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-brand-gold/40 shadow-sm">
                <Image
                  src="/images/brand/store-interior-shelves.jpg"
                  alt="Sajid Hassan Display Shelves"
                  fill
                  className="object-cover"
                />
                <div className="absolute bottom-2 inset-x-2 p-2 bg-brand-black/80 backdrop-blur-xs rounded-lg text-white text-[10px] text-center font-bold">
                  Bakhoor & Attar Gallery
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Inquiry Form & Google Map */}
          <div className="lg:col-span-7 space-y-6">
            {/* Contact Inquiry Form */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-6">
              <div>
                <h2 className="font-serif font-bold text-xl text-brand-black">Send Us a Message</h2>
                <p className="text-xs text-brand-espresso/70 mt-1">
                  Have a question about a particular fragrance, bulk gifting, or custom perfume blending? Fill out the form below.
                </p>
              </div>

              {submitted && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span>Thank you! Your inquiry has been delivered. We will respond via WhatsApp or phone shortly.</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tariq Mehmood"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0321-1234567"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Topic / Inquiry Type</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-semibold"
                  >
                    <option value="Product Inquiry">Product Inquiry</option>
                    <option value="Custom Perfume Blending">Custom Perfume Blending</option>
                    <option value="Bakhoor & Electric Burners">Bakhoor & Electric Burners</option>
                    <option value="Order Tracking">Order Tracking</option>
                    <option value="Corporate / Wedding Gifting">Corporate / Wedding Gifting</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Message *</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe how we can assist you..."
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-8 py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" /> {isSubmitting ? "Submitting..." : "Submit Inquiry"}
                  </button>
                </div>
              </form>
            </div>

            {/* Google Maps Embed & Location Visual */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-beige/50 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-lg text-brand-black">Ocean Mall Location Map</h3>
                  <p className="text-xs text-brand-espresso/70">Shop #139, 1st Floor, Ocean Mall, Clifton, Karachi</p>
                </div>
                <a
                  href="https://maps.google.com/?q=Ocean+Mall+Clifton+Karachi"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold uppercase tracking-wider text-brand-gold-dark hover:underline flex items-center gap-1"
                >
                  Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Map Embed Frame */}
              <div className="w-full h-64 rounded-2xl overflow-hidden border border-brand-beige/50 relative bg-brand-ivory-light">
                <iframe
                  title="Ocean Mall Karachi Location"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3621.365313360408!2d67.03233837604588!3d24.816656047022067!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3eb33d71239965b7%3A0xe54d6fa7c207d571!2sThe%20Ocean%20Mall!5e0!3m2!1sen!2s!4v1700000000000!5m2!1sen!2s"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
