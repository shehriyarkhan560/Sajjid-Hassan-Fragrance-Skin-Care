"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Shield,
  UserPlus,
  Mail,
  Lock,
  Copy,
  Check,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Users,
  RefreshCw,
} from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";
import { useAuth } from "@/context/AuthContext";

interface InvitationView {
  id: string;
  invitedEmail: string | null;
  invitedBy: string;
  role: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  acceptedAt: string | null;
  acceptedEmail: string | null;
  createdAt: string;
}

interface AdminUserView {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  emailVerified?: boolean;
  isActive?: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

interface EmailStatus {
  configured: boolean;
  provider: string;
  note: string;
}

export function AdminSecurityTab() {
  const { user, changePassword } = useAuth();

  const [invitations, setInvitations] = useState<InvitationView[]>([]);
  const [admins, setAdmins] = useState<AdminUserView[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [emailStatus, setEmailStatus] = useState<EmailStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [expiresInHours, setExpiresInHours] = useState(48);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [createdInviteUrl, setCreatedInviteUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Change email form
  const [newEmail, setNewEmail] = useState("");
  const [emailCurrPwd, setEmailCurrPwd] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [devPreviewConfirmUrl, setDevPreviewConfirmUrl] = useState<string | null>(null);

  // Change password form
  const [currPwd, setCurrPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmNewPwd, setConfirmNewPwd] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const showNotice = (type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 6000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, teamRes] = await Promise.all([
        adminFetch("/api/admin/invitations"),
        adminFetch("/api/admin/account/team"),
      ]);
      const invData = await invRes.json();
      const teamData = await teamRes.json();
      if (invData.success) {
        setInvitations(invData.invitations || []);
        setEmailStatus(invData.emailDelivery || null);
      }
      if (teamData.success) {
        setAdmins(teamData.admins || []);
        setCurrentUserId(teamData.currentUserId || "");
      }
    } catch {
      showNotice("err", "Failed to load admin security records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingInvite(true);
    setCreatedInviteUrl(null);
    try {
      const res = await adminFetch("/api/admin/invitations", {
        method: "POST",
        body: JSON.stringify({
          email: inviteEmail.trim() || undefined,
          expiresInHours,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showNotice("err", data.error || "Could not create invitation.");
        return;
      }
      setCreatedInviteUrl(data.inviteUrl);
      setInviteEmail("");
      showNotice(
        "ok",
        data.emailSent
          ? "Invitation email sent! Single-use link is also shown below."
          : "Single-use invitation link generated! Share it securely with the website owner."
      );
      loadData();
    } catch {
      showNotice("err", "Network error while creating invitation.");
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this pending invitation link? It will immediately stop working.")) return;
    const res = await adminFetch(`/api/admin/invitations?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showNotice("ok", "Invitation revoked successfully.");
      loadData();
    } else {
      showNotice("err", data.error || "Failed to revoke invitation.");
    }
  };

  const handleToggleAdminActive = async (target: AdminUserView) => {
    const nextState = !(target.isActive !== false);
    const label = nextState ? "reactivate" : "deactivate";
    if (!confirm(`Are you sure you want to ${label} administrator "${target.email}"?`)) return;

    const res = await adminFetch("/api/admin/account/team", {
      method: "PATCH",
      body: JSON.stringify({ userId: target.id, isActive: nextState }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setAdmins(data.admins || []);
      showNotice("ok", `Administrator account ${nextState ? "activated" : "deactivated"}.`);
    } else {
      showNotice("err", data.error || "Could not update administrator status.");
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingEmail(true);
    setDevPreviewConfirmUrl(null);
    try {
      const res = await adminFetch("/api/admin/account/change-email", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: emailCurrPwd,
          newEmail: newEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showNotice("err", data.error || "Could not initiate email change.");
        return;
      }
      setEmailCurrPwd("");
      setNewEmail("");
      if (data.devPreviewConfirmUrl) setDevPreviewConfirmUrl(data.devPreviewConfirmUrl);
      showNotice(
        "ok",
        data.emailSent
          ? "Confirmation link sent to your new email address."
          : "Email change request recorded. Configure email delivery to send confirmation links."
      );
    } catch {
      showNotice("err", "Network error while requesting email change.");
    } finally {
      setChangingEmail(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      showNotice("err", "New password must be at least 8 characters long.");
      return;
    }
    if (newPwd !== confirmNewPwd) {
      showNotice("err", "New passwords do not match.");
      return;
    }
    setChangingPwd(true);
    try {
      const res = await changePassword(currPwd, newPwd);
      if (!res.success) {
        showNotice("err", res.message || "Failed to update password.");
        return;
      }
      setCurrPwd("");
      setNewPwd("");
      setConfirmNewPwd("");
      showNotice("ok", "Password changed! Please sign in again with your new password if prompted.");
    } finally {
      setChangingPwd(false);
    }
  };

  const copyInviteUrl = () => {
    if (!createdInviteUrl) return;
    navigator.clipboard.writeText(createdInviteUrl).then(() => {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-4">
          <div>
            <h3 className="font-serif font-bold text-2xl text-brand-black flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-gold" /> Admin Access &amp; Security
            </h3>
            <p className="text-xs text-brand-espresso/70 mt-1">
              Invite the website owner or authorized staff via single-use expiring links, manage admin accounts, and update your own email or password securely.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl border border-brand-beige text-xs font-bold flex items-center gap-1.5 hover:border-brand-gold self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {notice && (
          <div
            role="alert"
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              notice.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {notice.type === "ok" ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {emailStatus && !emailStatus.configured && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" /> Email Delivery Not Configured Yet
            </p>
            <p>{emailStatus.note}</p>
          </div>
        )}

        {/* 1. CREATE ADMIN INVITATION */}
        <form onSubmit={handleCreateInvite} className="bg-brand-ivory-light/70 border border-brand-gold/30 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 font-serif font-bold text-base text-brand-black">
            <UserPlus className="w-4 h-4 text-brand-gold-dark" /> Invite New Administrator / Website Owner
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold uppercase tracking-wider text-[10px] text-brand-black">
                Email Address (Optional — leave blank to let owner enter their own)
              </label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="owner@example.com"
                className="w-full bg-white border border-brand-beige rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-gold"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold uppercase tracking-wider text-[10px] text-brand-black">Link Expires In</label>
              <select
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(Number(e.target.value))}
                className="w-full bg-white border border-brand-beige rounded-xl px-3 py-2.5 focus:outline-none focus:border-brand-gold"
              >
                <option value={1}>1 Hour</option>
                <option value={24}>24 Hours</option>
                <option value={48}>48 Hours (Recommended)</option>
                <option value={72}>3 Days</option>
                <option value={168}>7 Days</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={creatingInvite}
            className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-6 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            {creatingInvite ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Generate Single-Use Invite Link
          </button>

          {createdInviteUrl && (
            <div className="p-4 rounded-xl bg-brand-black text-brand-ivory border border-brand-gold/50 space-y-2 text-xs">
              <p className="font-bold text-brand-gold uppercase tracking-wider text-[10px]">
                Single-Use Invitation Link (Shown Once — Copy Now)
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  value={createdInviteUrl}
                  className="flex-1 bg-black/60 border border-brand-gold/30 rounded-lg px-3 py-2 text-[11px] font-mono text-brand-gold-light"
                />
                <button
                  type="button"
                  onClick={copyInviteUrl}
                  className="px-4 py-2 rounded-lg bg-brand-gold text-brand-black font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedUrl ? "Copied!" : "Copy Link"}
                </button>
              </div>
              <p className="text-[10px] text-brand-ivory/65">
                For security, the raw token is not stored and cannot be retrieved again after leaving this page.
              </p>
            </div>
          )}
        </form>

        {/* 2. INVITATIONS HISTORY */}
        <div className="space-y-3">
          <h4 className="font-serif font-bold text-base text-brand-black">Invitation History ({invitations.length})</h4>
          {loading ? (
            <p className="text-xs text-brand-espresso/60">Loading invitations...</p>
          ) : invitations.length === 0 ? (
            <p className="text-xs text-brand-espresso/60 bg-brand-ivory-light/50 p-4 rounded-xl border border-brand-beige/40">
              No invitations have been created yet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-brand-beige/50 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-ivory-light text-brand-espresso/75 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Invited Email</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3">Accepted By</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-beige/40">
                  {invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 font-medium">{inv.invitedEmail || "Any email (owner chooses)"}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inv.status === "accepted"
                              ? "bg-emerald-100 text-emerald-800"
                              : inv.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-neutral-200 text-neutral-700"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-brand-espresso/70">{new Date(inv.expiresAt).toLocaleString()}</td>
                      <td className="px-4 py-3 text-brand-espresso/75">{inv.acceptedEmail || "—"}</td>
                      <td className="px-4 py-3 text-right">
                        {inv.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(inv.id)}
                            className="inline-flex items-center gap-1 text-rose-600 hover:underline font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 3. AUTHORIZED ADMINISTRATORS */}
        <div className="space-y-3 pt-2">
          <h4 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-gold-dark" /> Authorized Administrators ({admins.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {admins.map((adm) => {
              const isSelf = adm.id === currentUserId;
              const active = adm.isActive !== false;
              return (
                <div key={adm.id} className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-brand-black truncate">
                      {adm.fullName} {isSelf && <span className="text-[10px] text-brand-gold-dark">(You)</span>}
                    </p>
                    <p className="text-brand-espresso/70 truncate">{adm.email}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5 text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded-full ${adm.emailVerified !== false ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                        {adm.emailVerified !== false ? "Verified" : "Unverified"}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full ${active ? "bg-brand-black text-brand-gold" : "bg-rose-100 text-rose-800"}`}>
                        {active ? "Active" : "Deactivated"}
                      </span>
                    </div>
                  </div>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => handleToggleAdminActive(adm)}
                      className={`px-3 py-1.5 rounded-lg font-bold text-[11px] border whitespace-nowrap ${
                        active
                          ? "border-rose-300 text-rose-700 hover:bg-rose-50"
                          : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      {active ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. MY ACCOUNT CREDENTIALS: CHANGE EMAIL & PASSWORD */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleRequestEmailChange} className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-serif font-bold text-lg text-brand-black border-b border-brand-beige/40 pb-3">
            <Mail className="w-4 h-4 text-brand-gold-dark" /> Change My Admin Email
          </div>
          <p className="text-brand-espresso/70">
            Current email: <strong className="text-brand-black">{user?.email}</strong>. A verification link will be sent to your new email before the change takes effect.
          </p>
          <div className="space-y-1">
            <label className="font-bold uppercase tracking-wider text-[10px]">New Email Address</label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="new-email@yourdomain.com"
              className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-gold"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold uppercase tracking-wider text-[10px]">Current Password (Required)</label>
            <input
              type="password"
              required
              value={emailCurrPwd}
              onChange={(e) => setEmailCurrPwd(e.target.value)}
              placeholder="Verify current password"
              className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-gold"
            />
          </div>
          {devPreviewConfirmUrl && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900">
              <p className="font-bold mb-1">Local Dev Preview Confirmation Link:</p>
              <a href={devPreviewConfirmUrl} className="underline break-all font-medium">
                {devPreviewConfirmUrl}
              </a>
            </div>
          )}
          <button
            type="submit"
            disabled={changingEmail}
            className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-5 py-2.5 rounded-xl font-serif font-bold uppercase tracking-wider disabled:opacity-60"
          >
            {changingEmail ? "Sending Confirmation..." : "Send Email Change Link"}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-serif font-bold text-lg text-brand-black border-b border-brand-beige/40 pb-3">
            <Lock className="w-4 h-4 text-brand-gold-dark" /> Change My Admin Password
          </div>
          <div className="space-y-1">
            <label className="font-bold uppercase tracking-wider text-[10px]">Current Password</label>
            <input
              type="password"
              required
              value={currPwd}
              onChange={(e) => setCurrPwd(e.target.value)}
              placeholder="Enter current password"
              className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-gold"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold uppercase tracking-wider text-[10px]">New Strong Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder="Min. 8 characters"
              className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-gold"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold uppercase tracking-wider text-[10px]">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmNewPwd}
              onChange={(e) => setConfirmNewPwd(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-gold"
            />
          </div>
          <button
            type="submit"
            disabled={changingPwd}
            className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-5 py-2.5 rounded-xl font-serif font-bold uppercase tracking-wider disabled:opacity-60"
          >
            {changingPwd ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
