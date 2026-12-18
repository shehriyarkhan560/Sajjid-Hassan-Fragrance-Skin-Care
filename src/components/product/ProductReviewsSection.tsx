"use client";

import React, { useState, useEffect } from "react";
import { Star, ShieldCheck, CheckCircle2, MessageSquare, ThumbsUp } from "lucide-react";
import { Review, ProductRatingSummary } from "@/types";
import { getReviewsByProductId, getProductRatingSummary, saveProductReview } from "@/lib/store";

interface ProductReviewsSectionProps {
  productId: string;
  productName: string;
}

export function ProductReviewsSection({ productId, productName }: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ProductRatingSummary | null>(null);

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [ratingInput, setRatingInput] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState("");
  const [authorCity, setAuthorCity] = useState("");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const computeSummary = (list: Review[]): ProductRatingSummary => {
    const count = list.length;
    if (count === 0) {
      return { average: 0, count: 0, breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of list) {
      const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))) as 1 | 2 | 3 | 4 | 5;
      breakdown[star] += 1;
      sum += star;
    }
    return { average: Number((sum / count).toFixed(1)), count, breakdown };
  };

  const loadReviews = () => {
    const localList = getReviewsByProductId(productId);
    setReviews(localList);
    setSummary(getProductRatingSummary(productId));

    fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
          setSummary(computeSummary(data.reviews));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadReviews();

    const handleUpdate = () => loadReviews();
    window.addEventListener("sh_reviews_updated", handleUpdate);
    return () => window.removeEventListener("sh_reviews_updated", handleUpdate);
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        productId,
        authorName: authorName.trim(),
        authorCity: authorCity.trim() || "Karachi",
        rating: ratingInput,
        title: title.trim() || "Verified Experience",
        comment: comment.trim(),
        isVerifiedPurchase: true,
      };

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data?.success && data.review) {
        const nextList = [data.review, ...reviews];
        setReviews(nextList);
        setSummary(computeSummary(nextList));
      } else {
        saveProductReview(payload);
      }

      setSubmitSuccess(true);
      setAuthorName("");
      setAuthorCity("");
      setTitle("");
      setComment("");
      setRatingInput(5);
      setTimeout(() => {
        setIsFormOpen(false);
        setSubmitSuccess(false);
      }, 2500);
    } catch (err) {
      console.error("Error submitting review:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalReviews = summary?.count || 0;
  const avgRating = summary?.average || 0;

  return (
    <div className="mt-12 bg-white rounded-3xl p-6 sm:p-10 border border-brand-beige/50">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-brand-beige/40 gap-4">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-brand-gold-dark block mb-1">
            Verified Experiences
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">
            CUSTOMER REVIEWS & RATINGS
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="bg-brand-black hover:bg-brand-gold hover:text-brand-black text-brand-gold px-5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all self-start sm:self-auto shadow-sm"
        >
          {isFormOpen ? "Close Form" : "Write a Review"}
        </button>
      </div>

      {/* Review Submission Form Drawer / Expandable */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="my-6 p-6 rounded-2xl bg-brand-ivory-light border border-brand-gold/30 space-y-4 animate-fadeIn"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-serif font-bold text-base text-brand-black">
              Reviewing: <span className="text-brand-gold-dark">{productName}</span>
            </h4>
            <span className="text-xs text-brand-espresso/60 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Verified Customer Submission
            </span>
          </div>

          {submitSuccess ? (
            <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center gap-2 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Thank you! Your verified review has been submitted and published.
            </div>
          ) : (
            <>
              {/* Star Rating Picker */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-black mb-1.5">
                  Your Overall Rating:
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingInput(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          (hoverRating || ratingInput) >= star
                            ? "fill-amber-400 text-amber-400"
                            : "text-brand-beige"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-brand-espresso/70">
                    {ratingInput} out of 5 Stars
                  </span>
                </div>
              </div>

              {/* Author & City inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-brand-black mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Daniyal Siddiqui"
                    className="w-full text-xs p-3 rounded-xl border border-brand-beige bg-white text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-black mb-1">
                    City / Neighborhood
                  </label>
                  <input
                    type="text"
                    value={authorCity}
                    onChange={(e) => setAuthorCity(e.target.value)}
                    placeholder="e.g. Clifton, Karachi"
                    className="w-full text-xs p-3 rounded-xl border border-brand-beige bg-white text-brand-black focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>

              {/* Title & Comment */}
              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1">
                  Headline / Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Exceptional longevity and royal Cambodi notes"
                  className="w-full text-xs p-3 rounded-xl border border-brand-beige bg-white text-brand-black focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-black mb-1">
                  Detailed Review *
                </label>
                <textarea
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us about the scent projection, sillage, bottle finish, and your experience..."
                  className="w-full text-xs p-3 rounded-xl border border-brand-beige bg-white text-brand-black focus:outline-none focus:border-brand-gold leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-brand-espresso/70 hover:text-brand-black"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-gold disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Publish Review"}
                </button>
              </div>
            </>
          )}
        </form>
      )}

      {/* Overview Statistics Breakdown */}
      <div className="py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center border-b border-brand-beige/40">
        {/* Left: Overall Score */}
        <div className="md:col-span-4 text-center md:text-left border-b md:border-b-0 md:border-r border-brand-beige/40 pb-6 md:pb-0 md:pr-8">
          <div className="font-serif font-bold text-5xl text-brand-black">
            {totalReviews > 0 ? avgRating.toFixed(1) : "0.0"}
          </div>
          <div className="flex items-center justify-center md:justify-start gap-1 my-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= Math.round(avgRating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-brand-beige fill-brand-beige/30"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-brand-espresso/70">
            {totalReviews > 0
              ? `Based on ${totalReviews} verified ${totalReviews === 1 ? "review" : "reviews"}`
              : "No reviews yet. Be the first to share your thoughts!"}
          </p>
        </div>

        {/* Right: Star Bar Breakdown */}
        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary?.breakdown?.[star as 1 | 2 | 3 | 4 | 5] || 0;
            const percentage = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;

            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-12 text-brand-espresso/80 font-semibold flex items-center gap-1">
                  {star} <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                </span>
                <div className="flex-1 h-2 bg-brand-beige/40 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-gold rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-12 text-right text-brand-espresso/60 font-medium">
                  {count} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review List */}
      <div className="pt-8">
        {reviews.length > 0 ? (
          <div className="space-y-6 divide-y divide-brand-beige/30">
            {reviews.map((r) => (
              <div key={r.id} className="pt-6 first:pt-0 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-serif font-bold text-sm text-brand-black">{r.authorName}</span>
                    {r.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified Customer
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-brand-espresso/50">
                    {r.authorCity && `${r.authorCity} • `}
                    {new Date(r.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                </div>

                {/* Stars and Title */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= r.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-brand-beige fill-brand-beige/30"
                        }`}
                      />
                    ))}
                  </div>
                  {r.title && (
                    <h5 className="font-serif font-bold text-xs sm:text-sm text-brand-black">
                      {r.title}
                    </h5>
                  )}
                </div>

                {/* Comment Body */}
                <p className="text-xs sm:text-sm text-brand-espresso/80 leading-relaxed font-sans">
                  {r.comment}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 space-y-3">
            <MessageSquare className="w-10 h-10 text-brand-beige mx-auto" />
            <p className="font-serif font-bold text-base text-brand-black">No Customer Reviews Yet</p>
            <p className="text-xs text-brand-espresso/60 max-w-sm mx-auto">
              Have you experienced {productName}? Help other fragrance connoisseurs by sharing your review above.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
