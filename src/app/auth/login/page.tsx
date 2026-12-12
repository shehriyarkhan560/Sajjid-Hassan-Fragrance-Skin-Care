"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, Eye, EyeOff, Shield, ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("redirect") || "/account";

  const { login, loginAsAdmin } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please provide your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your account password.");
      return;
    }

    setLoading(true);
    const res = await login(email, password, rememberMe);
    setLoading(false);

    if (res.success) {
      if (res.user?.role === "admin" || email.toLowerCase().includes("admin")) {
        router.push("/admin");
      } else {
        router.push(returnUrl);
      }
    } else {
      setError(res.message || "Failed to sign in. Please verify your email and password.");
    }
  };

  const handleQuickAdminLogin = async () => {
    setLoading(true);
    const ok = await loginAsAdmin("admin123");
    setLoading(false);
    if (ok) {
      router.push("/admin");
    } else {
      setError("Could not sign in as administrator.");
    }
  };

  return (
    <div className="min-h-screen bg-[#07070a] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient luxury glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
        <BrandLogo variant="light" size="lg" className="justify-center mb-6" />
        <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-brand-gold">
          SIGN IN TO YOUR ACCOUNT
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-brand-ivory/70">
          Enter your credentials to access your orders, profile, and wishlist.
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/90 block mb-1.5">
                Email Address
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

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/90 block mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl pl-10 pr-10 py-3 text-xs text-brand-ivory placeholder:text-brand-ivory/30 focus:outline-none focus:border-brand-gold transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-brand-ivory/50 hover:text-brand-gold transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-brand-ivory/70 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-brand-gold rounded border-brand-gold/40"
                />
                Remember me
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-brand-gold hover:text-brand-gold-light hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-widest transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer mt-2"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-brand-gold/15 text-center text-xs text-brand-ivory/70">
            Don&apos;t have an account?{" "}
            <Link href="/auth/register" className="font-bold text-brand-gold hover:underline">
              Create an account
            </Link>
          </div>

          {/* Quick Admin Test Login */}
          <div className="p-3 rounded-2xl bg-brand-gold/5 border border-brand-gold/20 text-center">
            <p className="text-[11px] text-brand-ivory/60 mb-2">Store Administrator Access:</p>
            <button
              type="button"
              onClick={handleQuickAdminLogin}
              className="w-full bg-white/5 hover:bg-brand-gold/20 border border-brand-gold/30 text-brand-gold py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5" /> Sign In As Store Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-black" />}>
      <LoginContent />
    </Suspense>
  );
}
