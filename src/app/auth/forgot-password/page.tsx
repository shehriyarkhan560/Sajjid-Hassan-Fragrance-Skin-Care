"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, ArrowRight, AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ code?: string; token?: string; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!email.trim()) {
      setError("Please provide your email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setLoading(false);

      if (data.success) {
        setResult(data);
      } else {
        setError(data.error || "Failed to process recovery request.");
      }
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || "Network error. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#07070a] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
        <BrandLogo variant="light" size="lg" className="justify-center mb-6" />
        <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-gold">
          PASSWORD RECOVERY
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-brand-ivory/70">
          Enter your registered email address to receive password reset instructions.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0 relative z-10">
        <div className="bg-[#0e0e14] py-8 px-6 sm:px-10 rounded-3xl border border-brand-gold/30 shadow-2xl space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Reset Request Sent</span>
                </div>
                <p className="text-brand-ivory/80 leading-relaxed">
                  We have prepared your password reset authorization.
                </p>
                {result.code && (
                  <div className="p-3 bg-[#151520] border border-brand-gold/30 rounded-xl mt-3 text-center">
                    <span className="text-[11px] text-brand-ivory/60 block mb-1">Your 6-Digit Verification Code:</span>
                    <span className="font-mono text-xl font-bold tracking-widest text-brand-gold">{result.code}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/auth/reset-password?email=${encodeURIComponent(email)}&code=${result.code || ""}&token=${result.token || ""}`
                  )
                }
                className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-widest transition-all shadow-gold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Reset Password</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/90 block mb-1.5">
                  Your Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl pl-10 pr-4 py-3 text-xs text-brand-ivory placeholder:text-brand-ivory/30 focus:outline-none focus:border-brand-gold transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-widest transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer mt-2"
              >
                {loading ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-brand-gold/15 text-center text-xs text-brand-ivory/70">
            Remember your credentials?{" "}
            <Link href="/auth/login" className="font-bold text-brand-gold hover:underline">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
