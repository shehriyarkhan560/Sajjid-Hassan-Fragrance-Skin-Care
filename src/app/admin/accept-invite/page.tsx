"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Shield,
  Mail,
  Lock,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [checking, setChecking] = useState(true);
  const [inviteValid, setInviteValid] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [boundEmail, setBoundEmail] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [doneInfo, setDoneInfo] = useState<{
    email: string;
    emailSent: boolean;
    note?: string;
    devPreviewVerifyUrl?: string;
  } | null>(null);

  useEffect(() => {
    if (!token) {
      setChecking(false);
      setInviteValid(false);
      setInviteError("No invitation token was found in this link.");
      return;
    }

    fetch(`/api/admin/invitations/accept?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.valid) {
          setInviteValid(true);
          if (data.invitedEmail) {
            setBoundEmail(data.invitedEmail);
            setEmail(data.invitedEmail);
          }
          setExpiresAt(data.expiresAt || null);
        } else {
          setInviteValid(false);
          setInviteError(data.error || "This invitation link is invalid or expired.");
        }
      })
      .catch(() => {
        setInviteValid(false);
        setInviteError("Unable to verify invitation link right now.");
      })
      .finally(() => setChecking(false));
  }, [token]);

  const pwdChecks = {
    len: password.length >= 10,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    num: /[0-9]/.test(password),
    match: password.length > 0 && password === confirmPassword,
  };
  const allChecksPass = Object.values(pwdChecks).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!allChecksPass) {
      setFormError("Please satisfy all password strength requirements and confirm your password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || "Could not complete registration.");
        return;
      }

      setDoneInfo({
        email: data.email,
        emailSent: Boolean(data.emailSent),
        note: data.emailError || data.emailDelivery?.note,
        devPreviewVerifyUrl: data.devPreviewVerifyUrl,
      });
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-black flex flex-col justify-center py-12 px-4 sm:px-6 text-brand-ivory">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <BrandLogo variant="light" size="lg" className="justify-center mb-5" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-3">
          <Shield className="w-3 h-3" /> Invited Administrator Setup
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white">
          Create Your Admin Account
        </h1>
        <p className="mt-2 text-xs text-brand-ivory/65">
          Single-use invitation for authorized store management access.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#141418] py-8 px-6 sm:px-8 rounded-3xl border border-brand-gold/40 shadow-2xl space-y-5">
          {checking ? (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-brand-gold mx-auto" />
              <p className="text-xs text-brand-ivory/70">Validating single-use invitation...</p>
            </div>
          ) : doneInfo ? (
            <div className="space-y-4 text-center py-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h2 className="font-serif text-xl font-bold text-white">Verify Your Email</h2>
              <p className="text-xs text-brand-ivory/80 leading-relaxed">
                Your administrator account for <strong className="text-brand-gold">{doneInfo.email}</strong> has been created and is <strong>inactive until verified</strong>.
              </p>
              {doneInfo.emailSent ? (
                <p className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-xl p-3">
                  We have sent a verification link to your email address. Click it within 24 hours to activate your Admin access.
                </p>
              ) : (
                <div className="text-xs text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded-xl p-3 text-left space-y-2">
                  <p className="font-bold">Email delivery is not configured on this server.</p>
                  <p className="text-[11px]">{doneInfo.note}</p>
                  {doneInfo.devPreviewVerifyUrl && (
                    <a
                      href={doneInfo.devPreviewVerifyUrl}
                      className="inline-block text-brand-gold underline font-semibold break-all"
                    >
                      Local Dev Preview: Open Verification Link →
                    </a>
                  )}
                </div>
              )}
              <Link
                href="/admin/login"
                className="inline-flex items-center justify-center gap-2 w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider"
              >
                Go to Admin Sign In
              </Link>
            </div>
          ) : !inviteValid ? (
            <div className="space-y-4 text-center py-4">
              <AlertCircle className="w-11 h-11 text-rose-400 mx-auto" />
              <h2 className="font-serif text-lg font-bold text-white">Invitation Unavailable</h2>
              <p className="text-xs text-rose-200">{inviteError}</p>
              <Link
                href="/admin/login"
                className="inline-flex items-center gap-1.5 text-xs text-brand-gold hover:underline pt-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Admin Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {expiresAt && (
                <p className="text-[11px] text-brand-gold-light/85 bg-brand-gold/10 border border-brand-gold/25 rounded-xl px-3 py-2 text-center">
                  Invitation valid until {new Date(expiresAt).toLocaleString()}
                </p>
              )}

              {formError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1">
                  Admin Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    readOnly={Boolean(boundEmail)}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@yourdomain.com"
                    className={`w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold ${
                      boundEmail ? "opacity-75 cursor-not-allowed" : ""
                    }`}
                  />
                </div>
                {boundEmail && (
                  <p className="text-[10px] text-brand-ivory/55 mt-1">
                    This invitation is locked to the invited email address.
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1">
                  Create Strong Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                  <input
                    type={showPwd ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 10 chars, A-Z, a-z, 0-9"
                    className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 text-brand-gold/70 hover:text-brand-gold"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-brand-gold block mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-brand-gold/60 absolute left-3.5 top-3" />
                  <input
                    type={showPwd ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-black/60 border border-brand-gold/30 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-gold"
                  />
                </div>
              </div>

              <ul className="grid grid-cols-2 gap-1.5 text-[10px] pt-1">
                {[
                  { ok: pwdChecks.len, label: "10+ characters" },
                  { ok: pwdChecks.upper, label: "Uppercase letter" },
                  { ok: pwdChecks.lower, label: "Lowercase letter" },
                  { ok: pwdChecks.num, label: "Number (0-9)" },
                  { ok: pwdChecks.match, label: "Passwords match" },
                ].map((c) => (
                  <li key={c.label} className={`flex items-center gap-1 ${c.ok ? "text-emerald-400" : "text-brand-ivory/45"}`}>
                    <CheckCircle2 className="w-3 h-3 flex-shrink-0" /> {c.label}
                  </li>
                ))}
              </ul>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Creating Account...
                  </>
                ) : (
                  "Register & Send Verification Email"
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AcceptAdminInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-black flex items-center justify-center text-brand-gold">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
