"use client";

import React, { useState, useEffect } from "react";
import { MessageCircle, CheckCircle2, Save, Send, Sparkles, Copy, Check } from "lucide-react";
import { WhatsAppTemplate } from "@/types";
import { createWhatsAppChatUrl } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

export function AdminWhatsAppTab() {
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [testPhone, setTestPhone] = useState("03212378401");
  const [copiedTrigger, setCopiedTrigger] = useState("");

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      const res = await adminFetch("/api/whatsapp");
      const data = await res.json();
      if (data.success && data.templates) {
        setTemplates(data.templates);
      }
    } catch (e) {
      console.error("Fetch whatsapp templates error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleUpdateTemplate = (trigger: string, newContent: string) => {
    setTemplates((prev) =>
      prev.map((t) => (t.trigger === trigger ? { ...t, content: newContent } : t))
    );
  };

  const handleSaveTemplate = async (template: WhatsAppTemplate) => {
    try {
      const res = await adminFetch("/api/whatsapp", {
        method: "POST",
        body: JSON.stringify(template),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Template '${template.name}' saved successfully!`);
        setTimeout(() => setSuccessMsg(""), 3500);
      }
    } catch (err) {
      console.error("Save template error:", err);
    }
  };

  const testSend = (content: string) => {
    const preview = content
      .replace(/{{customer_name}}/g, "Kamran Khan")
      .replace(/{{order_number}}/g, "SH-2026-1001")
      .replace(/{{total_amount}}/g, "12,650")
      .replace(/{{payment_method}}/g, "Cash on Delivery")
      .replace(/{{courier}}/g, "TCS Express")
      .replace(/{{tracking_number}}/g, "7192841920")
      .replace(/{{tracking_url}}/g, "https://tcsexpress.com/tracking?consignment=7192841920");

    window.open(createWhatsAppChatUrl(preview), "_blank");
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="border-b border-brand-beige/40 pb-5">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
          Phase 5B: WhatsApp Integration & Notifications
        </span>
        <h3 className="font-serif font-bold text-2xl text-brand-black">WhatsApp Notification Templates</h3>
        <p className="text-xs text-brand-espresso/70 mt-0.5">
          Configure automated customer message templates for Order Received, Confirmed, Payment Verified, Dispatched, Delivered, and Cancelled.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Available Variables Guide */}
      <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 text-xs space-y-2">
        <h4 className="font-bold text-brand-black flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-brand-gold-dark" /> Supported Dynamic Template Variables:
        </h4>
        <div className="flex flex-wrap gap-2 text-[11px] font-mono">
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{customer_name}}"}
          </span>
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{order_number}}"}
          </span>
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{total_amount}}"}
          </span>
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{payment_method}}"}
          </span>
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{courier}}"}
          </span>
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{tracking_number}}"}
          </span>
          <span className="bg-white px-2.5 py-1 rounded-lg border border-brand-beige text-brand-black font-bold">
            {"{{tracking_url}}"}
          </span>
        </div>
      </div>

      {/* Templates List */}
      <div className="space-y-5">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="p-5 rounded-2xl border border-brand-beige/60 bg-white hover:border-brand-gold/50 transition-all space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-beige/30 pb-2">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <h4 className="font-serif font-bold text-base text-brand-black">{tpl.name}</h4>
                <span className="font-mono text-[10px] text-brand-espresso/60 bg-brand-ivory-light px-2 py-0.5 rounded">
                  Trigger: {tpl.trigger}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => testSend(tpl.content)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all"
                >
                  <Send className="w-3 h-3" /> Test in WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveTemplate(tpl)}
                  className="px-4 py-1.5 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all"
                >
                  <Save className="w-3 h-3" /> Save Template
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={tpl.content}
              onChange={(e) => handleUpdateTemplate(tpl.trigger, e.target.value)}
              className="w-full bg-brand-ivory-light/40 border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
