"use client";

import React, { useState, useEffect } from "react";
import { Tag, Plus, Trash2, Edit2, CheckCircle2, Clock, Copy, Save, X, Percent, DollarSign } from "lucide-react";
import { Coupon } from "@/types";
import { formatPrice } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

export function AdminCouponsTab() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [copiedCode, setCopiedCode] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Form states
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minOrderValue, setMinOrderValue] = useState<number>(3000);
  const [maxDiscountLimit, setMaxDiscountLimit] = useState<number>(2000);
  const [usageLimit, setUsageLimit] = useState<number>(500);
  const [expiryDate, setExpiryDate] = useState("");
  const [isActive, setIsActive] = useState(true);

  const fetchCoupons = async () => {
    try {
      setIsLoading(true);
      const res = await adminFetch("/api/coupons");
      const data = await res.json();
      if (data.success && data.coupons) {
        setCoupons(data.coupons);
      }
    } catch (e) {
      console.error("Fetch coupons error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setCode("");
    setDiscountType("percentage");
    setDiscountValue(10);
    setMinOrderValue(3000);
    setMaxDiscountLimit(2000);
    setUsageLimit(500);
    const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    setExpiryDate(in30Days);
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (c: Coupon) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setMinOrderValue(c.minOrderValue);
    setMaxDiscountLimit(c.maxDiscountLimit || 0);
    setUsageLimit(c.usageLimit || 0);
    setExpiryDate(c.expiryDate ? c.expiryDate.split("T")[0] : "");
    setIsActive(c.isActive);
    setIsModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;

    const payload: Coupon = {
      id: editingCoupon ? editingCoupon.id : `cpn-${Date.now()}`,
      code: cleanCode,
      discountType,
      discountValue: Number(discountValue),
      minOrderValue: Number(minOrderValue),
      maxDiscountLimit: maxDiscountLimit ? Number(maxDiscountLimit) : undefined,
      usageLimit: usageLimit ? Number(usageLimit) : undefined,
      usedCount: editingCoupon ? editingCoupon.usedCount : 0,
      expiryDate: new Date(expiryDate).toISOString(),
      isActive,
    };

    try {
      const res = await adminFetch("/api/coupons", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setCoupons(data.coupons);
        setIsModalOpen(false);
        setSuccessMessage(`Coupon '${payload.code}' saved successfully!`);
        setTimeout(() => setSuccessMessage(""), 4000);
      }
    } catch (err) {
      console.error("Save coupon error:", err);
    }
  };

  const handleDeleteCoupon = async (id: string, codeName: string) => {
    if (!confirm(`Are you sure you want to delete coupon '${codeName}'?`)) return;
    try {
      const res = await adminFetch(`/api/coupons?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setCoupons(data.coupons);
        setSuccessMessage(`Coupon deleted.`);
        setTimeout(() => setSuccessMessage(""), 3000);
      }
    } catch (err) {
      console.error("Delete coupon error:", err);
    }
  };

  const copyCode = (cCode: string) => {
    navigator.clipboard.writeText(cCode);
    setCopiedCode(cCode);
    setTimeout(() => setCopiedCode(""), 2000);
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Phase 7: Discounts & Coupon Management
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Discounts & Promo Codes</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Create percentage or fixed-amount discount codes. All coupons are calculated and validated securely on the backend server.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black text-xs font-serif font-bold uppercase tracking-wider px-5 py-3 rounded-xl transition-all shadow-md flex items-center gap-2 flex-shrink-0"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Coupons Table */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60 bg-brand-ivory-light/20 rounded-2xl border border-dashed border-brand-beige">
            No active discount coupons found. Click &quot;Create Coupon&quot; to launch a promotion.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-brand-beige text-brand-espresso/60 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4 font-bold">Code</th>
                  <th className="py-3 px-4 font-bold">Discount</th>
                  <th className="py-3 px-4 font-bold">Min Order</th>
                  <th className="py-3 px-4 font-bold">Max Cap</th>
                  <th className="py-3 px-4 font-bold">Redemptions</th>
                  <th className="py-3 px-4 font-bold">Expires</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-beige/40">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-brand-ivory-light/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-brand-black bg-brand-ivory-light px-2.5 py-1 rounded-lg border border-brand-beige">
                          {c.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCode(c.code)}
                          title="Copy Promo Code"
                          className="text-brand-espresso/40 hover:text-brand-gold-dark"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {copiedCode === c.code && (
                          <span className="text-[9px] font-bold text-emerald-600">Copied!</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-brand-gold-dark">
                      {c.discountType === "percentage" ? `${c.discountValue}% OFF` : `PKR ${c.discountValue} OFF`}
                    </td>
                    <td className="py-3 px-4 text-brand-espresso">{formatPrice(c.minOrderValue)}</td>
                    <td className="py-3 px-4 text-brand-espresso">
                      {c.maxDiscountLimit ? formatPrice(c.maxDiscountLimit) : "None"}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {c.usedCount} / {c.usageLimit || "&infin;"}
                    </td>
                    <td className="py-3 px-4 text-brand-espresso">
                      {new Date(c.expiryDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          c.isActive
                            ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                            : "bg-gray-100 text-gray-600 border-gray-300"
                        }`}
                      >
                        {c.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(c)}
                        className="p-1.5 rounded-lg bg-brand-ivory-light border border-brand-beige text-brand-espresso hover:text-brand-gold-dark"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCoupon(c.id, c.code)}
                        className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-5 my-8">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-3">
                <h4 className="font-serif font-bold text-xl text-brand-black">
                  {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : "Create Promotional Coupon"}
                </h4>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-7 h-7 rounded-full bg-brand-ivory-light flex items-center justify-center text-brand-espresso"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCoupon} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Coupon Code (Uppercase) *
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g. LUXURY10 or EID2026"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-mono font-bold text-sm tracking-wider uppercase focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                      Discount Type
                    </label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as any)}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-semibold focus:outline-none focus:border-brand-gold"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed PKR Amount</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                      Discount Value *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(Number(e.target.value))}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-bold focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                      Min Order Value (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={minOrderValue}
                      onChange={(e) => setMinOrderValue(Number(e.target.value))}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                    />
                  </div>

                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                      Max Discount Cap (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={maxDiscountLimit}
                      onChange={(e) => setMaxDiscountLimit(Number(e.target.value))}
                      placeholder="Optional limit"
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                      Usage Limit
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={usageLimit}
                      onChange={(e) => setUsageLimit(Number(e.target.value))}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                    />
                  </div>

                  <div>
                    <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                      Expiry Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-xs pt-2">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 accent-brand-gold"
                    />
                    <span>Active: Customers can apply this code during checkout</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-brand-beige/40">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-brand-beige font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-7 py-2.5 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-serif font-bold uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" /> Save Coupon
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
