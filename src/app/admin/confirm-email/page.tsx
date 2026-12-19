"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Shield } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

function ConfirmEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [newEmail, setNewEmail] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Confirmation token is missing from this link.");
      return;
    }

    fetch("/api/admin/account/confirm-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (ok && data.success) {
          setStatus("success");
          setNewEmail(data.newEmail || "");
          setMessage(data.message || "Email address updated successfully.");
        } else {
          setStatus("error");
          setMessage(data.error || "Email confirmation link is invalid or expired.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Unable to confirm email change right now.");
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-brand-black flex flex-col justify-center py-12 px-4 text-brand-ivory">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo variant="light" size="lg" className="justify-center mb-5" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-4">
          <Shield className="w-3 h-3" /> Email Change Confirmation
        </div>
        <div className="bg-[#141418] p-8 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-5">
          {status === "loading" && (
            <>
              <Loader2 className="w-10 h-10 text-brand-gold animate-spin mx-auto" />
              <p className="text-sm text-brand-ivory/80">Confirming your new admin email...</p>
            </>
          )}
          {status === "success" && (
            <>
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h1 className="font-serif text-xl font-bold text-white">Email Address Updated</h1>
              <p className="text-xs text-brand-ivory/80 leading-relaxed">
                {message} {newEmail && <strong className="text-brand-gold block mt-1">{newEmail}</strong>}
              </p>
              <Link
                href="/admin/login"
                className="block w-full bg-brand-gold text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider shadow-gold"
              >
                Sign In with New Email
              </Link>
            </>
          )}
          {status === "error" && (
            <>
              <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
              <h1 className="font-serif text-xl font-bold text-white">Confirmation Failed</h1>
              <p className="text-xs text-rose-200">{message}</p>
              <Link href="/admin/login" className="inline-block text-xs text-brand-gold hover:underline">
                Return to Admin Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminConfirmEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-black flex items-center justify-center text-brand-gold">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <ConfirmEmailContent />
    </Suspense>
  );
}
