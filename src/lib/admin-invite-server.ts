import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { NextRequest } from "next/server";
import {
  findUserByEmail,
  findUserById,
  findAdminByIdAsync,
  findUserByEmailAsync,
  getAllUsers,
  saveAllUsers,
  hashPassword,
  verifyPassword,
  validateAdminPasswordStrength,
  UserRecord,
  sanitizeUser,
} from "@/lib/auth-server";
import { useSupabaseAdminStore } from "@/lib/admin-security";
import { createServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getEmailDeliveryStatus, sendTransactionalEmail } from "@/lib/email-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { UserProfile } from "@/types";

export interface AdminInvitationRecord {
  id: string;
  tokenHash: string; // SHA-256 hash ONLY — raw token is never persisted
  invitedEmail?: string;
  invitedBy: string;
  role: "admin";
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  acceptedAt?: string;
  acceptedUserId?: string;
  acceptedEmail?: string;
  createdAt: string;
}

export interface AdminEmailVerificationRecord {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
  usedAt?: string;
  createdAt: string;
}

export interface AdminPasswordResetRecord {
  id: string;
  userId: string;
  email: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
  usedAt?: string;
  createdAt: string;
}

export interface AdminEmailChangeRecord {
  id: string;
  userId: string;
  oldEmail: string;
  newEmail: string;
  tokenHash: string;
  expiresAt: string;
  status: "pending" | "confirmed" | "cancelled" | "expired";
  confirmedAt?: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const INVITES_FILE = "admin_invitations.json";
const VERIFY_FILE = "admin_email_verifications.json";
const RESETS_FILE = "admin_password_resets.json";
const EMAIL_CHANGES_FILE = "admin_email_changes.json";

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson<T>(filename: string, fallback: T): T {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, filename);
    if (fs.existsSync(fp)) {
      return JSON.parse(fs.readFileSync(fp, "utf-8")) as T;
    }
  } catch (err) {
    console.warn(`Error reading ${filename}:`, err);
  }
  return fallback;
}

function writeJson<T>(filename: string, data: T): void {
  ensureDataDir();
  const fp = path.join(DATA_DIR, filename);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), "utf-8");
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function resolveAppBaseUrl(request?: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  if (request) {
    const proto = request.headers.get("x-forwarded-proto") || (request.url.startsWith("https://") ? "https" : "http");
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    if (host) return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export function allowDevPreviewLinks(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_PREVIEW_LINKS === "true";
}

export function verifyDeveloperBootstrapHeader(request: NextRequest): boolean {
  const expected = process.env.ADMIN_INVITE_BOOTSTRAP_KEY?.trim() || "";
  const provided = request.headers.get("x-admin-setup-key")?.trim() || "";
  if (!expected || expected.length < 12 || !provided) return false;
  const a = Buffer.from(provided, "utf-8");
  const b = Buffer.from(expected, "utf-8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ========================================================
// 1. ADMIN INVITATIONS (SINGLE-USE, EXPIRING, HASHED TOKENS)
// ========================================================

export function getPublicInvitationView(inv: AdminInvitationRecord) {
  const now = Date.now();
  const isExpired = inv.status === "pending" && new Date(inv.expiresAt).getTime() <= now;
  return {
    id: inv.id,
    invitedEmail: inv.invitedEmail || null,
    invitedBy: inv.invitedBy,
    role: inv.role,
    status: isExpired ? "expired" : inv.status,
    expiresAt: inv.expiresAt,
    acceptedAt: inv.acceptedAt || null,
    acceptedEmail: inv.acceptedEmail || null,
    createdAt: inv.createdAt,
  };
}

export async function listAdminInvitations() {
  let rows = readJson<AdminInvitationRecord[]>(INVITES_FILE, []);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("admin_invitations")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        rows = data.map((r: any) => ({
          id: r.id,
          tokenHash: r.token_hash,
          invitedEmail: r.invited_email || undefined,
          invitedBy: r.invited_by,
          role: "admin",
          status: r.status,
          expiresAt: r.expires_at,
          acceptedAt: r.accepted_at || undefined,
          acceptedUserId: r.accepted_user_id || undefined,
          acceptedEmail: r.accepted_email || undefined,
          createdAt: r.created_at,
        }));
      }
    } catch (e) {
      console.warn("Supabase admin_invitations read fallback:", e);
    }
  }

  return rows
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(getPublicInvitationView);
}

export async function createAdminInvitation(params: {
  invitedEmail?: string;
  invitedBy: string;
  expiresInHours?: number;
  appUrl: string;
}) {
  const cleanEmail = params.invitedEmail?.trim().toLowerCase() || undefined;
  if (cleanEmail && !isValidEmail(cleanEmail)) {
    throw new Error("Please enter a valid email address for the invitation.");
  }

  const hours = Math.min(168, Math.max(1, Number(params.expiresInHours || 48)));
  const rawToken = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + hours * 60 * 60 * 1000).toISOString();

  const record: AdminInvitationRecord = {
    id: `inv-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    tokenHash,
    invitedEmail: cleanEmail,
    invitedBy: params.invitedBy,
    role: "admin",
    status: "pending",
    expiresAt,
    createdAt: now.toISOString(),
  };

  if (isSupabaseServerConfigured()) {
    const supabase = createServerClient();
    const { error } = await supabase.from("admin_invitations").insert({
      id: record.id,
      token_hash: record.tokenHash,
      invited_email: record.invitedEmail || null,
      invited_by: record.invitedBy,
      role: "admin",
      status: "pending",
      expires_at: record.expiresAt,
      created_at: record.createdAt,
    });
    if (error) {
      console.warn("Supabase admin_invitations insert warning:", error.message);
    }
  }

  const all = readJson<AdminInvitationRecord[]>(INVITES_FILE, []);
  all.unshift(record);
  writeJson(INVITES_FILE, all);

  const inviteUrl = `${params.appUrl}/admin/accept-invite?token=${encodeURIComponent(rawToken)}`;

  let emailResult: { sent: boolean; provider: string; error?: string } = {
    sent: false,
    provider: getEmailDeliveryStatus().provider,
  };
  if (cleanEmail) {
    emailResult = await sendTransactionalEmail({
      to: cleanEmail,
      subject: "You Are Invited to Manage Sajid Hassan Fragrance & Skin Care",
      title: "Administrator Account Invitation",
      preheader: "Create your secure administrator account for Sajid Hassan Fragrance & Skin Care.",
      bodyHtml: `<p>You have been invited by an authorized administrator to create your own <strong>Administrator account</strong> for the Sajid Hassan Fragrance &amp; Skin Care online boutique.</p>
      <p>Use the secure single-use button below to set your email and strong password. This invitation expires in <strong>${hours} hour(s)</strong> and can only be used once.</p>`,
      ctaLabel: "Create Admin Account",
      ctaUrl: inviteUrl,
      footerNote: "If you were not expecting this invitation, you can safely ignore this email. No account is activated until you complete registration and verify your email address.",
    });
  }

  await recordAdminAuditLog({
    actorEmail: params.invitedBy,
    action: "CREATE_ADMIN_INVITE",
    entityType: "admin_invitation",
    entityId: record.id,
    summary: `Created single-use Admin invitation${cleanEmail ? ` for ${cleanEmail}` : ""} (expires in ${hours}h)`,
  });

  return {
    invitation: getPublicInvitationView(record),
    inviteUrl, // Returned once to authorized inviter so they can share securely if email isn't sent
    emailSent: emailResult.sent,
    emailStatus: getEmailDeliveryStatus(),
    emailError: emailResult.error,
  };
}

export async function revokeAdminInvitation(id: string, actorEmail: string): Promise<boolean> {
  let found = false;

  const all = readJson<AdminInvitationRecord[]>(INVITES_FILE, []);
  const updated = all.map((inv) => {
    if (inv.id === id && inv.status === "pending") {
      found = true;
      return { ...inv, status: "revoked" as const };
    }
    return inv;
  });
  if (found) writeJson(INVITES_FILE, updated);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data } = await supabase
        .from("admin_invitations")
        .update({ status: "revoked" })
        .eq("id", id)
        .eq("status", "pending")
        .select("id");
      if (data && data.length > 0) found = true;
    } catch (e) {
      console.warn("Supabase admin_invitations revoke warning:", e);
    }
  }

  if (found) {
    await recordAdminAuditLog({
      actorEmail,
      action: "REVOKE_ADMIN_INVITE",
      entityType: "admin_invitation",
      entityId: id,
      summary: `Revoked pending Admin invitation ${id}`,
    });
  }
  return found;
}

async function findInvitationByRawToken(rawToken: string): Promise<AdminInvitationRecord | null> {
  const tokenHash = hashOpaqueToken(rawToken);
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data } = await supabase
        .from("admin_invitations")
        .select("*")
        .eq("token_hash", tokenHash)
        .maybeSingle();
      if (data) {
        return {
          id: data.id,
          tokenHash: data.token_hash,
          invitedEmail: data.invited_email || undefined,
          invitedBy: data.invited_by,
          role: "admin",
          status: data.status,
          expiresAt: data.expires_at,
          acceptedAt: data.accepted_at || undefined,
          acceptedUserId: data.accepted_user_id || undefined,
          acceptedEmail: data.accepted_email || undefined,
          createdAt: data.created_at,
        };
      }
    } catch (e) {
      console.warn("Supabase invitation lookup warning:", e);
    }
  }

  const all = readJson<AdminInvitationRecord[]>(INVITES_FILE, []);
  return all.find((inv) => inv.tokenHash === tokenHash) || null;
}

export async function validateAdminInvitationToken(rawToken: string) {
  if (!rawToken || rawToken.trim().length < 20) {
    return { valid: false, error: "Invalid invitation link." };
  }
  const inv = await findInvitationByRawToken(rawToken);
  if (!inv) {
    return { valid: false, error: "Invitation link was not found or is invalid." };
  }
  if (inv.status === "accepted") {
    return { valid: false, error: "This invitation link has already been used." };
  }
  if (inv.status === "revoked") {
    return { valid: false, error: "This invitation link has been revoked by an administrator." };
  }
  if (new Date(inv.expiresAt).getTime() <= Date.now()) {
    return { valid: false, error: "This invitation link has expired. Please request a new invitation." };
  }

  return {
    valid: true,
    invitedEmail: inv.invitedEmail || null,
    expiresAt: inv.expiresAt,
  };
}

// ========================================================
// 2. INVITED ADMIN SELF-REGISTRATION & EMAIL VERIFICATION
// ========================================================

export async function registerInvitedAdmin(params: {
  token: string;
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  appUrl: string;
}) {
  const check = await validateAdminInvitationToken(params.token);
  if (!check.valid) {
    return { success: false, error: check.error };
  }

  const inv = await findInvitationByRawToken(params.token);
  if (!inv) {
    return { success: false, error: "Invitation could not be verified." };
  }

  const cleanName = (params.fullName || "").trim();
  const cleanEmail = (params.email || "").trim().toLowerCase();
  const cleanPhone = (params.phone || "").trim();

  if (cleanName.length < 2) {
    return { success: false, error: "Please enter your full name." };
  }
  if (!isValidEmail(cleanEmail)) {
    return { success: false, error: "Please enter a valid email address." };
  }
  if (inv.invitedEmail && inv.invitedEmail.toLowerCase() !== cleanEmail) {
    return {
      success: false,
      error: "This invitation is bound to a specific email address. Please use the invited email address.",
    };
  }

  const strengthErr = validateAdminPasswordStrength(params.password);
  if (strengthErr) {
    return { success: false, error: strengthErr };
  }

  const existingUser = findUserByEmail(cleanEmail);
  if (existingUser) {
    return {
      success: false,
      error: "An account with this email address already exists. Please use a different email address.",
    };
  }

  // Create Admin account in PENDING / UNVERIFIED state (role assigned strictly server-side)
  const { salt, hash } = hashPassword(params.password);
  const nowIso = new Date().toISOString();
  const newAdminId = `adm-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  const newAdmin: UserRecord = {
    id: newAdminId,
    email: cleanEmail,
    fullName: cleanName,
    phone: cleanPhone || undefined,
    whatsapp: cleanPhone ? cleanPhone.replace(/\D/g, "") : undefined,
    role: "admin",
    emailVerified: false,
    isActive: false, // Activated ONLY after email verification!
    passwordHash: hash,
    salt,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  // Optional Supabase Auth user registration with admin app_metadata
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { error: authErr } = await supabase.auth.admin.createUser({
        email: cleanEmail,
        password: params.password,
        email_confirm: false,
        user_metadata: { full_name: cleanName, phone: cleanPhone },
        app_metadata: { role: "admin" },
      });
      if (authErr && !authErr.message.toLowerCase().includes("already")) {
        console.warn("Supabase Auth admin.createUser note:", authErr.message);
      }
    } catch (e) {
      console.warn("Supabase Auth createUser skipped:", e);
    }
  }

  // Persist pending admin user
  const users = getAllUsers();
  users.push(newAdmin);
  saveAllUsers(users);

  // Mark invitation single-use as ACCEPTED immediately (cannot be reused!)
  const invites = readJson<AdminInvitationRecord[]>(INVITES_FILE, []);
  const nextInvites = invites.map((i) =>
    i.id === inv.id
      ? {
          ...i,
          status: "accepted" as const,
          acceptedAt: nowIso,
          acceptedUserId: newAdminId,
          acceptedEmail: cleanEmail,
        }
      : i
  );
  writeJson(INVITES_FILE, nextInvites);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase
        .from("admin_invitations")
        .update({
          status: "accepted",
          accepted_at: nowIso,
          accepted_user_id: newAdminId,
          accepted_email: cleanEmail,
        })
        .eq("id", inv.id);
    } catch (e) {
      console.warn("Supabase invitation accept update warning:", e);
    }
  }

  // Create single-use expiring email verification token (24h)
  const rawVerifyToken = generateOpaqueToken();
  const verifyRec: AdminEmailVerificationRecord = {
    id: `ver-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    userId: newAdminId,
    email: cleanEmail,
    tokenHash: hashOpaqueToken(rawVerifyToken),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    used: false,
    createdAt: nowIso,
  };

  const verifications = readJson<AdminEmailVerificationRecord[]>(VERIFY_FILE, []);
  verifications.unshift(verifyRec);
  writeJson(VERIFY_FILE, verifications);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("admin_email_verifications").insert({
        id: verifyRec.id,
        user_id: verifyRec.userId,
        email: verifyRec.email,
        token_hash: verifyRec.tokenHash,
        expires_at: verifyRec.expiresAt,
        used: false,
        created_at: verifyRec.createdAt,
      });
    } catch (e) {
      console.warn("Supabase email verification insert warning:", e);
    }
  }

  const verifyUrl = `${params.appUrl}/admin/verify-email?token=${encodeURIComponent(rawVerifyToken)}`;
  const emailRes = await sendTransactionalEmail({
    to: cleanEmail,
    subject: "Verify Your Administrator Email — Sajid Hassan",
    title: "Verify Your Email Address",
    preheader: "Confirm your email to activate your Administrator account.",
    bodyHtml: `<p>Welcome, <strong>${cleanName}</strong>.</p>
    <p>Please verify your email address to activate your Administrator access for <strong>Sajid Hassan Fragrance &amp; Skin Care</strong>. Your account remains inactive until verified.</p>
    <p>This link expires in <strong>24 hours</strong> and can only be used once.</p>`,
    ctaLabel: "Verify Email & Activate Account",
    ctaUrl: verifyUrl,
    footerNote: "If you did not request this account, do not click the link and notify the store owner immediately.",
  });

  await recordAdminAuditLog({
    actorEmail: cleanEmail,
    action: "REGISTER_INVITED_ADMIN_PENDING_VERIFICATION",
    entityType: "admin_user",
    entityId: newAdminId,
    summary: `Invited admin "${cleanName}" registered (pending email verification)`,
  });

  return {
    success: true,
    email: cleanEmail,
    emailVerified: false,
    emailSent: emailRes.sent,
    emailDelivery: getEmailDeliveryStatus(),
    emailError: emailRes.error,
    devPreviewVerifyUrl: allowDevPreviewLinks() && !emailRes.sent ? verifyUrl : undefined,
  };
}

export async function verifyAdminEmailToken(rawToken: string) {
  if (!rawToken || rawToken.trim().length < 20) {
    return { success: false, error: "Invalid verification link." };
  }

  const tokenHash = hashOpaqueToken(rawToken);
  const verifications = readJson<AdminEmailVerificationRecord[]>(VERIFY_FILE, []);
  const rec = verifications.find((v) => v.tokenHash === tokenHash);

  if (!rec) {
    return { success: false, error: "Verification link not found or invalid." };
  }
  if (rec.used) {
    return { success: false, error: "This verification link has already been used." };
  }
  if (new Date(rec.expiresAt).getTime() <= Date.now()) {
    return { success: false, error: "This verification link has expired." };
  }

  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === rec.userId);
  if (idx === -1) {
    return { success: false, error: "Associated administrator account not found." };
  }

  const nowIso = new Date().toISOString();
  users[idx].emailVerified = true;
  users[idx].isActive = true;
  users[idx].updatedAt = nowIso;
  saveAllUsers(users);

  rec.used = true;
  rec.usedAt = nowIso;
  writeJson(VERIFY_FILE, verifications);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase
        .from("admin_email_verifications")
        .update({ used: true, used_at: nowIso })
        .eq("token_hash", tokenHash);
    } catch {}
  }

  await recordAdminAuditLog({
    actorEmail: users[idx].email,
    action: "VERIFY_ADMIN_EMAIL",
    entityType: "admin_user",
    entityId: users[idx].id,
    summary: `Verified email and activated Administrator account (${users[idx].email})`,
  });

  return { success: true, email: users[idx].email };
}

// ========================================================
// 3. ADMIN VERIFIED PASSWORD RESET (SINGLE-USE, EXPIRING)
// ========================================================

export async function requestAdminPasswordReset(email: string, appUrl: string) {
  const cleanEmail = (email || "").trim().toLowerCase();
  const genericMessage =
    "If an authorized administrator account exists for that email address, a password reset link has been sent.";

  if (!isValidEmail(cleanEmail)) {
    return { success: true, message: genericMessage, emailSent: false };
  }

  const user = findUserByEmail(cleanEmail);
  if (!user || user.role !== "admin") {
    return { success: true, message: genericMessage, emailSent: false };
  }

  const rawToken = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(rawToken);
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes

  // Invalidate any previous unused reset tokens for this admin
  const existing = readJson<AdminPasswordResetRecord[]>(RESETS_FILE, []).map((r) =>
    r.userId === user.id && !r.used ? { ...r, used: true } : r
  );
  const rec: AdminPasswordResetRecord = {
    id: `arst-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    userId: user.id,
    email: user.email,
    tokenHash,
    expiresAt,
    used: false,
    createdAt: nowIso,
  };
  existing.unshift(rec);
  writeJson(RESETS_FILE, existing);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("admin_password_resets").insert({
        id: rec.id,
        user_id: rec.userId,
        email: rec.email,
        token_hash: rec.tokenHash,
        expires_at: rec.expiresAt,
        used: false,
        created_at: rec.createdAt,
      });
    } catch {}
  }

  const resetUrl = `${appUrl}/admin/reset-password?token=${encodeURIComponent(rawToken)}`;
  const emailRes = await sendTransactionalEmail({
    to: user.email,
    subject: "Reset Your Administrator Password — Sajid Hassan",
    title: "Administrator Password Reset",
    preheader: "Use this secure link to reset your Administrator password.",
    bodyHtml: `<p>A password reset was requested for your Administrator account (<strong>${user.email}</strong>).</p>
    <p>This secure single-use link expires in <strong>30 minutes</strong>. Changing your password will immediately sign out all existing sessions.</p>`,
    ctaLabel: "Reset Admin Password",
    ctaUrl: resetUrl,
    footerNote: "If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.",
  });

  await recordAdminAuditLog({
    actorEmail: user.email,
    action: "REQUEST_ADMIN_PASSWORD_RESET",
    entityType: "admin_user",
    entityId: user.id,
    summary: `Password reset link requested for ${user.email}`,
  });

  return {
    success: true,
    message: genericMessage,
    emailSent: emailRes.sent,
    emailDelivery: getEmailDeliveryStatus(),
    devPreviewResetUrl: allowDevPreviewLinks() && !emailRes.sent ? resetUrl : undefined,
  };
}

export async function confirmAdminPasswordReset(rawToken: string, newPassword: string) {
  if (!rawToken || rawToken.trim().length < 20) {
    return { success: false, error: "Invalid or missing password reset token." };
  }
  const strengthErr = validateAdminPasswordStrength(newPassword);
  if (strengthErr) {
    return { success: false, error: strengthErr };
  }

  const tokenHash = hashOpaqueToken(rawToken);
  const resets = readJson<AdminPasswordResetRecord[]>(RESETS_FILE, []);
  const rec = resets.find((r) => r.tokenHash === tokenHash);

  if (!rec || rec.used) {
    return { success: false, error: "This password reset link is invalid or has already been used." };
  }
  if (new Date(rec.expiresAt).getTime() <= Date.now()) {
    return { success: false, error: "This password reset link has expired. Please request a new link." };
  }

  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === rec.userId && u.role === "admin");
  if (idx === -1) {
    return { success: false, error: "Administrator account could not be found." };
  }

  const nowIso = new Date().toISOString();
  const { salt, hash } = hashPassword(newPassword);
  users[idx].salt = salt;
  users[idx].passwordHash = hash;
  users[idx].updatedAt = nowIso;
  saveAllUsers(users);

  rec.used = true;
  rec.usedAt = nowIso;
  writeJson(RESETS_FILE, resets);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase
        .from("admin_password_resets")
        .update({ used: true, used_at: nowIso })
        .eq("token_hash", tokenHash);
    } catch {}
  }

  await recordAdminAuditLog({
    actorEmail: users[idx].email,
    action: "COMPLETE_ADMIN_PASSWORD_RESET",
    entityType: "admin_user",
    entityId: users[idx].id,
    summary: `Completed verified password reset for ${users[idx].email}; all prior sessions invalidated`,
  });

  return { success: true };
}

// ========================================================
// 4. SECURE ADMIN EMAIL CHANGE (REQUIRES CURRENT PASSWORD + EMAIL CONFIRM)
// ========================================================

export async function requestAdminEmailChange(params: {
  adminUserId: string;
  currentPassword: string;
  newEmail: string;
  appUrl: string;
}) {
  const user = await findAdminByIdAsync(params.adminUserId);
  if (!user || user.role !== "admin") {
    return { success: false, error: "Administrator account not found." };
  }

  if (!verifyPassword(params.currentPassword, user.salt, user.passwordHash)) {
    return { success: false, error: "Current password is incorrect." };
  }

  const cleanNewEmail = (params.newEmail || "").trim().toLowerCase();
  if (!isValidEmail(cleanNewEmail)) {
    return { success: false, error: "Please enter a valid new email address." };
  }
  if (cleanNewEmail === user.email.toLowerCase()) {
    return { success: false, error: "New email address must be different from your current email." };
  }
  const existing = await findUserByEmailAsync(cleanNewEmail);
  if (existing) {
    return { success: false, error: "That email address is already registered to another account." };
  }

  const rawToken = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(rawToken);
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const rec: AdminEmailChangeRecord = {
    id: `echg-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
    userId: user.id,
    oldEmail: user.email,
    newEmail: cleanNewEmail,
    tokenHash,
    expiresAt,
    status: "pending",
    createdAt: nowIso,
  };

  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    await supabase
      .from("admin_email_changes")
      .update({ status: "cancelled" })
      .eq("user_id", user.id)
      .eq("status", "pending");

    const { error } = await supabase.from("admin_email_changes").insert({
      id: rec.id,
      user_id: rec.userId,
      old_email: rec.oldEmail,
      new_email: rec.newEmail,
      token_hash: rec.tokenHash,
      expires_at: rec.expiresAt,
      status: "pending",
      created_at: rec.createdAt,
    });
    if (error) {
      console.error("Supabase admin_email_changes insert error:", error.message);
      throw new Error(`Database error saving email change request: ${error.message}`);
    }
  } else {
    const changes = readJson<AdminEmailChangeRecord[]>(EMAIL_CHANGES_FILE, []).map((c) =>
      c.userId === user.id && c.status === "pending" ? { ...c, status: "cancelled" as const } : c
    );
    changes.unshift(rec);
    writeJson(EMAIL_CHANGES_FILE, changes);
  }

  const confirmUrl = `${params.appUrl}/admin/confirm-email?token=${encodeURIComponent(rawToken)}`;
  const emailRes = await sendTransactionalEmail({
    to: cleanNewEmail,
    subject: "Confirm Your New Administrator Email — Sajid Hassan",
    title: "Confirm Email Address Change",
    preheader: "Verify your new email address for Sajid Hassan Admin Panel.",
    bodyHtml: `<p>You requested to update your Administrator login email from <strong>${user.email}</strong> to <strong>${cleanNewEmail}</strong>.</p>
    <p>Click below to verify ownership of this new email address. Once confirmed, all existing sessions will require signing in with the new email.</p>`,
    ctaLabel: "Confirm New Email Address",
    ctaUrl: confirmUrl,
    footerNote: "This confirmation link expires in 24 hours. If you did not request this change, ignore this email and change your password.",
  });

  await recordAdminAuditLog({
    actorEmail: user.email,
    action: "REQUEST_ADMIN_EMAIL_CHANGE",
    entityType: "admin_user",
    entityId: user.id,
    summary: `Requested Admin email change from ${user.email} to ${cleanNewEmail}`,
  });

  return {
    success: true,
    emailSent: emailRes.sent,
    emailDelivery: getEmailDeliveryStatus(),
    emailError: emailRes.error,
    devPreviewConfirmUrl: allowDevPreviewLinks() && !emailRes.sent ? confirmUrl : undefined,
  };
}

export async function confirmAdminEmailChange(rawToken: string) {
  if (!rawToken || rawToken.trim().length < 20) {
    return { success: false, error: "Invalid email confirmation link." };
  }

  const tokenHash = hashOpaqueToken(rawToken);
  const nowIso = new Date().toISOString();

  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { data: rec, error } = await supabase
      .from("admin_email_changes")
      .select("*")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (error) {
      console.error("Supabase admin_email_changes read error:", error.message);
      return { success: false, error: "Database error verifying email change link." };
    }

    if (!rec || rec.status !== "pending") {
      return { success: false, error: "Email confirmation link is invalid or already used." };
    }
    if (new Date(rec.expires_at).getTime() <= Date.now()) {
      return { success: false, error: "Email confirmation link has expired." };
    }

    const duplicate = await findUserByEmailAsync(rec.new_email);
    if (duplicate && duplicate.id !== rec.user_id) {
      return { success: false, error: "The target email address is already in use." };
    }

    const adminUser = await findAdminByIdAsync(rec.user_id);
    if (!adminUser) {
      return { success: false, error: "Administrator account not found." };
    }

    const { error: updateAdminError } = await supabase
      .from("admin_accounts")
      .update({
        email: rec.new_email.trim().toLowerCase(),
        email_verified: true,
        updated_at: nowIso,
      })
      .eq("id", rec.user_id);

    if (updateAdminError) {
      console.error("Supabase admin_accounts email update error:", updateAdminError.message);
      return { success: false, error: `Failed to update email: ${updateAdminError.message}` };
    }

    await supabase
      .from("admin_email_changes")
      .update({ status: "confirmed", confirmed_at: nowIso })
      .eq("token_hash", tokenHash);

    await recordAdminAuditLog({
      actorEmail: rec.new_email,
      action: "CONFIRM_ADMIN_EMAIL_CHANGE",
      entityType: "admin_user",
      entityId: rec.user_id,
      summary: `Confirmed Admin email change from ${rec.old_email} to ${rec.new_email}`,
    });

    return { success: true, newEmail: rec.new_email };
  }

  const changes = readJson<AdminEmailChangeRecord[]>(EMAIL_CHANGES_FILE, []);
  const rec = changes.find((c) => c.tokenHash === tokenHash);

  if (!rec || rec.status !== "pending") {
    return { success: false, error: "Email confirmation link is invalid or already used." };
  }
  if (new Date(rec.expiresAt).getTime() <= Date.now()) {
    return { success: false, error: "Email confirmation link has expired." };
  }

  const duplicate = findUserByEmail(rec.newEmail);
  if (duplicate && duplicate.id !== rec.userId) {
    return { success: false, error: "The target email address is already in use." };
  }

  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === rec.userId && u.role === "admin");
  if (idx === -1) {
    return { success: false, error: "Administrator account not found." };
  }

  users[idx].email = rec.newEmail;
  users[idx].emailVerified = true;
  users[idx].updatedAt = nowIso;
  saveAllUsers(users);

  rec.status = "confirmed";
  rec.confirmedAt = nowIso;
  writeJson(EMAIL_CHANGES_FILE, changes);

  await recordAdminAuditLog({
    actorEmail: rec.newEmail,
    action: "CONFIRM_ADMIN_EMAIL_CHANGE",
    entityType: "admin_user",
    entityId: users[idx].id,
    summary: `Confirmed Admin email change from ${rec.oldEmail} to ${rec.newEmail}`,
  });

  return { success: true, newEmail: rec.newEmail };
}

// ========================================================
// 5. TEAM MANAGEMENT (AUTHORIZED ADMINS ONLY)
// ========================================================

export async function listAdminUsers(): Promise<
  Array<UserProfile & { createdAt: string; lastLoginAt?: string }>
> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("admin_accounts")
      .select("*")
      .order("created_at", { ascending: true });
    if (!error && Array.isArray(data)) {
      return data.map((row: any) => ({
        id: row.id,
        email: row.email,
        fullName: row.full_name || "Administrator",
        phone: row.phone || "",
        role: "admin" as const,
        emailVerified: row.email_verified !== false,
        isActive: row.is_active !== false,
        createdAt: row.created_at || new Date().toISOString(),
        lastLoginAt: row.last_login_at || undefined,
      }));
    }
  }

  return getAllUsers()
    .filter((u) => u.role === "admin")
    .map((u) => ({
      ...sanitizeUser(u),
      emailVerified: u.emailVerified !== false,
      isActive: u.isActive !== false,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
    }));
}

export async function toggleAdminAccountActive(actorId: string, targetId: string, isActive: boolean) {
  if (actorId === targetId && !isActive) {
    return { success: false, error: "You cannot deactivate your own active administrator account." };
  }

  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const target = await findAdminByIdAsync(targetId);
    if (!target) {
      return { success: false, error: "Administrator account not found." };
    }
    const { error } = await supabase
      .from("admin_accounts")
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq("id", targetId);
    if (error) {
      return { success: false, error: `Failed to update administrator status: ${error.message}` };
    }
    target.isActive = isActive;
    const actor = await findAdminByIdAsync(actorId);
    await recordAdminAuditLog({
      actorEmail: actor?.email || actorId,
      action: isActive ? "ACTIVATE_ADMIN_ACCOUNT" : "DEACTIVATE_ADMIN_ACCOUNT",
      entityType: "admin_user",
      entityId: targetId,
      summary: `${isActive ? "Activated" : "Deactivated"} administrator ${target.email}`,
    });
    return { success: true, user: sanitizeUser(target) };
  }

  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === targetId && u.role === "admin");
  if (idx === -1) {
    return { success: false, error: "Administrator account not found." };
  }
  users[idx].isActive = isActive;
  users[idx].updatedAt = new Date().toISOString();
  saveAllUsers(users);

  await recordAdminAuditLog({
    actorEmail: findUserById(actorId)?.email || actorId,
    action: isActive ? "ACTIVATE_ADMIN_ACCOUNT" : "DEACTIVATE_ADMIN_ACCOUNT",
    entityType: "admin_user",
    entityId: targetId,
    summary: `${isActive ? "Activated" : "Deactivated"} administrator ${users[idx].email}`,
  });

  return { success: true, user: sanitizeUser(users[idx]) };
}
