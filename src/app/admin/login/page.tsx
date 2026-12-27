"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Shield, AlertCircle, Lock, Mail, Loader2, ArrowLeft, Clock } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAdmin, isLoading, refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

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

  // Check if one-time setup is required or if this IP is currently locked out
  useEffect(() => {
    let active = true;
    fetch("/api/admin/login", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.setupRequired) {
          router.replace("/admin/setup");
          return;
        }
        if (data?.lockout?.locked && data.lockout.lockedUntil) {
          setLockedUntil(data.lockout.lockedUntil);
          setRemainingSeconds(
            Math.max(1, Math.ceil((data.lockout.lockedUntil - Date.now()) / 1000))
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  // Live 1-second countdown while locked out
  useEffect(() => {
    if (!lockedUntil) return;
    const update = () => {
      const left = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (left <= 0) {
        setLockedUntil(null);
        setRemainingSeconds(0);
        setErrorMsg("");
      } else {
        setRemainingSeconds(left);
      }
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const isLocked = Boolean(lockedUntil && remainingSeconds > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    setErrorMsg("");

    if (!email.trim() || !password) {
      setErrorMsg("Please enter both administrator email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });
      const data = await res.json();

      if (data?.setupRequired) {
        router.replace("/admin/setup");
        return;
      }

      if (data?.locked && data?.lockedUntil) {
        setLockedUntil(data.lockedUntil);
        setRemainingSeconds(
          Math.max(1, Math.ceil((data.lockedUntil - Date.now()) / 1000))
        );
        setErrorMsg(data.error || "Login is locked for 30 minutes due to a failed attempt.");
        return;
      }

      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Invalid administrator credentials.");
        return;
      }

      await refreshUser();
      window.location.href = safeTarget;
    } catch {
      setErrorMsg("Unable to reach authentication server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSetup) {
    return (
      <div className="min-h-screen bg-brand-black flex items-center justify-center text-brand-gold">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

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
          {isLocked && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-950/90 border border-rose-500/60 text-rose-100 text-xs space-y-1.5"
            >
              <div className="flex items-center gap-2 font-bold text-rose-200">
                <Clock className="w-4 h-4 flex-shrink-0" />
                <span>Login Temporarily Locked</span>
              </div>
              <p className="text-rose-200/90">
                A wrong password was entered. Please wait before trying again.
              </p>
              <p className="font-mono text-base font-bold text-white pt-1">
                Try again in: {formatCountdown(remainingSeconds)}
              </p>
            </div>
          )}

          {errorMsg && !isLocked && (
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
                  disabled={isLocked}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold disabled:opacity-50"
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
                  disabled={isLocked}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-brand-ivory/35 focus:outline-none focus:border-brand-gold disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex items-center text-xs">
              <label className="flex items-center gap-2 text-brand-ivory/75 cursor-pointer select-none">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-brand-gold/40 bg-black text-brand-gold focus:ring-brand-gold"
                />
                Keep me signed in (7 days)
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || isLocked}
              className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
                </>
              ) : isLocked ? (
                `Locked (${formatCountdown(remainingSeconds)})`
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
