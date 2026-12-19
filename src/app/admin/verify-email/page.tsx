"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Shield } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing from this link.");
      return;
    }

    fetch("/api/admin/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (ok && data.success) {
          setStatus("success");
          setVerifiedEmail(data.email || "");
          setMessage(data.message || "Your email address has been verified.");
        } else {
          setStatus("error");
          setMessage(data.error || "Verification link is invalid or expired.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Unable to verify email right now. Please try again.");
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-brand-black flex flex-col justify-center py-12 px-4 text-brand-ivory">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo variant="light" size="lg" className="justify-center mb-5" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-4">
          <Shield className="w-3 h-3" /> Email Verification
        </div>
        <div className="bg-[#141418] p-8 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-5">
          {status === "verifying" && (
            <>
              <Loader2 className="w-10 h-10 text-brand-gold animate-spin mx-auto" />
              <p className="text-sm text-brand-ivory/80">Verifying your administrator email...</p>
            </>
          )}
          {status === "success" && (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h1 className="font-serif text-2xl font-bold text-white">Account Activated</h1>
              <p className="text-xs text-brand-ivory/80 leading-relaxed">
                {message} {verifiedEmail && <strong className="text-brand-gold block mt-1">{verifiedEmail}</strong>}
              </p>
              <Link
                href="/admin/login"
                className="block w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider shadow-gold"
              >
                Sign In to Admin Panel
              </Link>
            </>
          )}
          {status === "error" && (
            <>
              <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
              <h1 className="font-serif text-xl font-bold text-white">Verification Failed</h1>
              <p className="text-xs text-rose-200">{message}</p>
              <Link
                href="/admin/login"
                className="inline-block text-xs text-brand-gold hover:underline pt-2"
              >
                Go to Admin Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminVerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-black flex items-center justify-center text-brand-gold">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
