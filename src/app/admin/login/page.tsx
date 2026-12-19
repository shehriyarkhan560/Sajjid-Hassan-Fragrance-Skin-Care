"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Shield, AlertCircle, Lock, Mail, Loader2, ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin, isLoading, login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const redirectPath = searchParams.get("redirect");
  const safeTarget =
    redirectPath && redirectPath.startsWith("/admin") && redirectPath !== "/admin/login"
      ? redirectPath
      : "/admin";

  useEffect(() => {
    if (!isLoading && isAdmin) {
      router.replace(safeTarget);
    }
  }, [isLoading, isAdmin, router, safeTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim() || !password) {
      setErrorMsg("Please enter both administrator email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(email.trim(), password, rememberMe);
      if (!res.success) {
        setErrorMsg(res.message || "Invalid administrator credentials.");
        return;
      }
      if (res.user?.role !== "admin") {
        setErrorMsg("Access denied. This account does not have administrator privileges.");
        return;
      }
      // Full navigation ensures middleware receives fresh HttpOnly session cookie immediately
      window.location.href = safeTarget;
    } catch {
      setErrorMsg("Unable to reach authentication server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-black flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 text-brand-ivory">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo variant="light" size="lg" className="justify-center mb-5" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-3">
          <Shield className="w-3 h-3" /> Restricted Area
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Administrator Sign In
        </h1>
        <p className="mt-2 text-xs text-brand-ivory/65">
          Sign in with your authorized administrator account to manage the store.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#141418] py-8 px-6 sm:px-10 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
            <div>
              <label
                htmlFor="admin-email"
                className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-2 text-brand-ivory/75 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-brand-gold/40 bg-black text-brand-gold focus:ring-brand-gold"
                />
                Keep me signed in (7 days)
              </label>
              <Link
                href="/admin/forgot-password"
                className="text-brand-gold hover:underline font-medium whitespace-nowrap"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
                </>
              ) : (
                "Sign In to Admin Panel"
              )}
            </button>
          </form>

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

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-black flex items-center justify-center text-brand-gold">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
