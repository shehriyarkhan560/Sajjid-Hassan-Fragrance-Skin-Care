"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Shield, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{
    message: string;
    emailSent: boolean;
    devPreviewResetUrl?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Could not process reset request.");
        return;
      }
      setResult({
        message: data.message,
        emailSent: Boolean(data.emailSent),
        devPreviewResetUrl: data.devPreviewResetUrl,
      });
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-black flex flex-col justify-center py-12 px-4 text-brand-ivory">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo variant="light" size="lg" className="justify-center mb-5" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-3">
          <Shield className="w-3 h-3" /> Password Recovery
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">Reset Admin Password</h1>
        <p className="mt-2 text-xs text-brand-ivory/65">
          Enter your verified administrator email to receive a secure single-use reset link.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#141418] p-8 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-5">
          {result ? (
            <div className="text-center space-y-4">
              <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
              <p className="text-xs text-brand-ivory/85 leading-relaxed">{result.message}</p>
              {result.devPreviewResetUrl && (
                <div className="text-xs text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded-xl p-3 text-left">
                  <p className="font-bold mb-1">Local Dev Preview Link:</p>
                  <a href={result.devPreviewResetUrl} className="text-brand-gold underline break-all">
                    {result.devPreviewResetUrl}
                  </a>
                </div>
              )}
              <Link
                href="/admin/login"
                className="inline-flex items-center justify-center gap-2 w-full bg-brand-gold text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider"
              >
                Back to Admin Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div role="alert" className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your admin email"
                    className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider shadow-gold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending Link...
                  </>
                ) : (
                  "Send Password Reset Link"
                )}
              </button>
              <div className="text-center pt-2">
                <Link href="/admin/login" className="inline-flex items-center gap-1.5 text-xs text-brand-ivory/65 hover:text-brand-gold">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
