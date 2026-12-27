"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Shield,
  KeyRound,
  Mail,
  Lock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function AdminSetupPage() {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [setupRequired, setSetupRequired] = useState(true);
  const [serverConfigured, setServerConfigured] = useState(true);

  const [setupKey, setSetupKey] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/setup", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.setupRequired === false) {
          setSetupRequired(false);
        }
        if (data?.serverConfigured === false) {
          setServerConfigured(false);
          setErrorMsg(
            "Server not configured: SETUP_KEY is missing in the server environment variables."
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!setupKey.trim()) {
      setErrorMsg("Please enter your secret SETUP_KEY.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Please enter your administrator email address.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanSetupKey = setupKey.trim().replace(/^["']|["']$/g, "").trim();
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setupKey: cleanSetupKey,
          email: email.trim(),
          password,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Could not complete setup.");
        if (res.status === 403 && data.error?.includes("already been completed")) {
          setSetupRequired(false);
        }
        return;
      }

      setSuccessMsg("Administrator account created! Redirecting to sign in...");
      setTimeout(() => {
        router.replace("/admin/login");
      }, 1500);
    } catch {
      setErrorMsg("Unable to reach server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-brand-black flex items-center justify-center text-brand-gold">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-black flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 text-brand-ivory">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo variant="light" size="lg" className="justify-center mb-5" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-3">
          <Shield className="w-3 h-3" /> One-Time Admin Setup
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Initialize Administrator
        </h1>
        <p className="mt-2 text-xs text-brand-ivory/65">
          Set your administrator email and password. This page is permanently disabled once completed.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#141418] py-8 px-6 sm:px-10 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-6">
          {!setupRequired && !successMsg ? (
            <div className="text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-brand-gold mx-auto" />
              <h2 className="font-serif text-lg font-bold text-white">Setup Permanently Disabled</h2>
              <p className="text-xs text-brand-ivory/70 leading-relaxed">
                An administrator account has already been configured. One-time setup cannot be used again.
              </p>
              <Link
                href="/admin/login"
                className="inline-flex items-center justify-center w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all"
              >
                Go to Admin Sign In
              </Link>
            </div>
          ) : successMsg ? (
            <div className="text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="text-xs text-emerald-200 leading-relaxed">{successMsg}</p>
            </div>
          ) : (
            <>
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
                <div>
                  <label
                    htmlFor="setup-key"
                    className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5"
                  >
                    Secret Setup Key
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                    <input
                      id="setup-key"
                      type="password"
                      required
                      value={setupKey}
                      onChange={(e) => setSetupKey(e.target.value)}
                      placeholder="Enter SETUP_KEY from server env"
                      className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-email"
                    className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5"
                  >
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                    <input
                      id="setup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@yourdomain.com"
                      className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-password"
                    className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5"
                  >
                    Password (Min. 8 Characters)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                    <input
                      id="setup-password"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm-password"
                    className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                    <input
                      id="setup-confirm-password"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving Admin Account...
                    </>
                  ) : (
                    "Complete One-Time Setup"
                  )}
                </button>
              </form>
            </>
          )}

          <div className="pt-3 border-t border-brand-gold/15 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-brand-ivory/65 hover:text-brand-gold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
