"use client";

import React, { useState, useEffect } from "react";
import { Star, CheckCircle2, XCircle, Trash2, ShieldCheck, Filter, RefreshCw } from "lucide-react";
import { Review } from "@/types";
import { adminFetch } from "@/lib/admin-fetch";

export function AdminReviewsTab() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterState, setFilterState] = useState<"ALL" | "APPROVED" | "PENDING">("ALL");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchReviews = async () => {
    try {
      setIsLoading(true);
      const res = await adminFetch("/api/reviews?all=true");
      const data = await res.json();
      if (data.success && data.reviews) {
        setReviews(data.reviews);
      }
    } catch (e) {
      console.error("Fetch reviews error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleToggleApproval = async (revId: string, currentStatus: boolean | undefined) => {
    const newStatus = !currentStatus;
    try {
      const res = await adminFetch("/api/reviews", {
        method: "PATCH",
        body: JSON.stringify({ reviewId: revId, isApproved: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) =>
          prev.map((r) => (r.id === revId ? { ...r, isApproved: newStatus } : r))
        );
        setSuccessMsg(`Review ${newStatus ? "approved" : "hidden"} successfully.`);
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (err) {
      console.error("Review moderation error:", err);
    }
  };

  const handleDelete = async (revId: string) => {
    if (!confirm("Are you sure you want to permanently delete this customer review?")) return;
    try {
      const res = await adminFetch(`/api/reviews?id=${revId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) => prev.filter((r) => r.id !== revId));
        setSuccessMsg("Review deleted.");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (err) {
      console.error("Delete review error:", err);
    }
  };

  const filtered = reviews.filter((r) => {
    if (filterState === "APPROVED") return r.isApproved !== false;
    if (filterState === "PENDING") return r.isApproved === false;
    return true;
  });

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Phase 8: Customer Reviews & Ratings
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Review Moderation System</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Approve verified customer feedback, moderate inappropriate content, and maintain luxury brand trust.
          </p>
        </div>

        <button
          onClick={fetchReviews}
          className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige/60 text-xs font-bold uppercase tracking-wider text-brand-espresso hover:text-brand-gold-dark transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Reviews
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 text-xs font-semibold">
        <button
          onClick={() => setFilterState("ALL")}
          className={`px-4 py-2 rounded-xl transition-all ${
            filterState === "ALL"
              ? "bg-brand-black text-brand-gold font-bold"
              : "bg-brand-ivory-light text-brand-espresso hover:text-brand-black"
          }`}
        >
          All Reviews ({reviews.length})
        </button>
        <button
          onClick={() => setFilterState("APPROVED")}
          className={`px-4 py-2 rounded-xl transition-all ${
            filterState === "APPROVED"
              ? "bg-brand-black text-brand-gold font-bold"
              : "bg-brand-ivory-light text-brand-espresso hover:text-brand-black"
          }`}
        >
          Approved & Live ({reviews.filter((r) => r.isApproved !== false).length})
        </button>
        <button
          onClick={() => setFilterState("PENDING")}
          className={`px-4 py-2 rounded-xl transition-all ${
            filterState === "PENDING"
              ? "bg-brand-black text-brand-gold font-bold"
              : "bg-brand-ivory-light text-brand-espresso hover:text-brand-black"
          }`}
        >
          Pending / Hidden ({reviews.filter((r) => r.isApproved === false).length})
        </button>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">Loading customer reviews...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60 bg-brand-ivory-light/20 rounded-2xl border border-dashed border-brand-beige">
            No reviews found matching the filter.
          </div>
        ) : (
          filtered.map((rev) => (
            <div
              key={rev.id}
              className="p-5 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/20 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-beige/30 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                      />
                    ))}
                  </div>
                  <span className="font-bold text-xs text-brand-black">{rev.title || `${rev.rating} Stars`}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                      <ShieldCheck className="w-3 h-3" /> Verified Purchase
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-brand-espresso/60">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      rev.isApproved !== false
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {rev.isApproved !== false ? "Live on Store" : "Hidden"}
                  </span>
                </div>
              </div>

              <p className="text-xs text-brand-black italic">&quot;{rev.comment}&quot;</p>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-brand-espresso/70 pt-2 border-t border-brand-beige/30">
                <div>
                  <span className="font-bold text-brand-black">{rev.authorName}</span>
                  {rev.authorCity && <span> • {rev.authorCity}</span>}
                  <span className="text-brand-espresso/50 ml-2">(Product: {rev.productId})</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleApproval(rev.id, rev.isApproved)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                      rev.isApproved !== false
                        ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    }`}
                  >
                    {rev.isApproved !== false ? "Hide Review" : "Approve & Publish"}
                  </button>

                  <button
                    onClick={() => handleDelete(rev.id)}
                    className="p-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100"
                    title="Delete Review"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
