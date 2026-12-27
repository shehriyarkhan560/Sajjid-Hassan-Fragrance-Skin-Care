import fs from "fs";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import type { NextRequest } from "next/server";
import { UserProfile, Order } from "@/types";
import { getServerOrders } from "@/lib/server-store";
import { createServerClient } from "@/lib/supabase/server";
import { useSupabaseAdminStore } from "@/lib/admin-security";

export interface UserRecord extends UserProfile {
  passwordHash: string;
  salt: string;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export interface SavedAddress {
  id: string;
  userId: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  isDefault: boolean;
  createdAt: string;
}

export interface PasswordResetRecord {
  id: string;
  userId: string;
  email: string;
  token: string;
  code: string; // 6-digit verification code
  expiresAt: number; // epoch ms
  used: boolean;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = "users.json";
const ADDRESSES_FILE = "addresses.json";
const RESETS_FILE = "password_resets.json";

function getSigningSecret(): string | null {
  const explicit = process.env.AUTH_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;

  const fallbackKey =
    process.env.ADMIN_INVITE_BOOTSTRAP_KEY?.trim() || process.env.ADMIN_SECRET_KEY?.trim();
  if (fallbackKey && fallbackKey.length >= 8) {
    return crypto
      .createHash("sha256")
      .update(`${fallbackKey}:sh-session-signing-v1`)
      .digest("base64url");
  }

  return null;
}

function getPasswordFingerprint(user: UserRecord): string {
  return crypto
    .createHash("sha256")
    .update(`${user.passwordHash}:${user.role}:${user.email.toLowerCase()}:${user.isActive !== false}`)
    .digest("hex")
    .slice(0, 12);
}

export function getUserPasswordFingerprint(user: UserRecord): string {
  return getPasswordFingerprint(user);
}

export const getPasswordFingerprintForUser = getUserPasswordFingerprint;

export function recordAdminLoginTimestamp(userId: string): void {
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx !== -1) {
    users[idx].lastLoginAt = new Date().toISOString();
    writeJsonFile(USERS_FILE, users);
  }
}

function mapSupabaseAdminRow(row: any): UserRecord {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || "Administrator",
    phone: row.phone || "",
    role: "admin",
    passwordHash: row.password_hash,
    salt: row.salt || "bcrypt",
    emailVerified: row.email_verified !== false,
    isActive: row.is_active !== false,
    lastLoginAt: row.last_login_at || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
  };
}

export async function findAdminByEmailAsync(email: string): Promise<UserRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("admin_accounts")
      .select("*")
      .ilike("email", cleanEmail)
      .maybeSingle();
    if (error) {
      console.error("Supabase findAdminByEmailAsync error:", error.message);
      throw new Error(`Database error reading admin account: ${error.message}`);
    }
    return data ? mapSupabaseAdminRow(data) : null;
  }
  const user = findUserByEmail(cleanEmail);
  return user && user.role === "admin" ? user : null;
}

export async function findAdminByIdAsync(id: string): Promise<UserRecord | null> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("admin_accounts")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("Supabase findAdminByIdAsync error:", error.message);
      return null;
    }
    return data ? mapSupabaseAdminRow(data) : null;
  }
  const user = findUserById(id);
  return user && user.role === "admin" ? user : null;
}

export async function saveAdminAccountAsync(admin: UserRecord): Promise<void> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    // Single-owner setup: remove any stale admin rows first
    await supabase.from("admin_accounts").delete().neq("id", admin.id);
    const { error } = await supabase.from("admin_accounts").upsert(
      {
        id: admin.id,
        email: admin.email.trim().toLowerCase(),
        full_name: admin.fullName || "Administrator",
        phone: admin.phone || "",
        role: "admin",
        password_hash: admin.passwordHash,
        salt: admin.salt || "bcrypt",
        email_verified: admin.emailVerified !== false,
        is_active: admin.isActive !== false,
        created_at: admin.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    if (error) {
      console.error("Supabase saveAdminAccountAsync error:", error.message);
      throw new Error(`Database error saving admin account: ${error.message}`);
    }
    return;
  }

  const existingUsers = getAllUsers();
  const nonAdminUsers = existingUsers.filter(
    (u) => u.role !== "admin" && u.email.toLowerCase() !== admin.email.toLowerCase()
  );
  nonAdminUsers.unshift(admin);
  saveAllUsers(nonAdminUsers);
}

export async function recordAdminLoginTimestampAsync(userId: string): Promise<void> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    await supabase
      .from("admin_accounts")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", userId);
    return;
  }
  recordAdminLoginTimestamp(userId);
}

export async function updateAdminPasswordAsync(
  userId: string,
  salt: string,
  passwordHash: string
): Promise<boolean> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { error } = await supabase
      .from("admin_accounts")
      .update({
        salt,
        password_hash: passwordHash,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
    if (error) {
      console.error("Supabase updateAdminPasswordAsync error:", error.message);
      return false;
    }
    return true;
  }
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return false;
  users[idx].salt = salt;
  users[idx].passwordHash = passwordHash;
  users[idx].updatedAt = new Date().toISOString();
  writeJsonFile(USERS_FILE, users);
  return true;
}

export async function findUserByEmailAsync(email: string): Promise<UserRecord | null> {
  const admin = await findAdminByEmailAsync(email);
  if (admin) return admin;
  return findUserByEmail(email);
}

export async function findUserByIdAsync(id: string): Promise<UserRecord | null> {
  const admin = await findAdminByIdAsync(id);
  if (admin) return admin;
  return findUserById(id);
}

export function validateAdminPasswordStrength(password: string): string | null {
  if (!password || password.length < 8) {
    return "Administrator password must be at least 8 characters long.";
  }
  return null;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filename: string, fallback: T): T {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content) as T;
    }
  } catch (err) {
    console.warn(`Error reading ${filename}:`, err);
  }
  return fallback;
}

function writeJsonFile<T>(filename: string, data: T): void {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filename}:`, err);
  }
}

// ========================================================
// SECURITY & CRYPTOGRAPHY
// ========================================================

const BCRYPT_ROUNDS = 12;

export function hashPassword(password: string): { salt: string; hash: string } {
  const hash = bcrypt.hashSync(password, BCRYPT_ROUNDS);
  return { salt: "bcrypt", hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  if (!expectedHash) return false;
  if (expectedHash.startsWith("$2a$") || expectedHash.startsWith("$2b$") || expectedHash.startsWith("$2y$")) {
    return bcrypt.compareSync(password, expectedHash);
  }
  // Legacy PBKDF2 fallback for pre-existing customer records
  if (!salt) return false;
  const derived = crypto.pbkdf2Sync(password, salt, 10000, 64, "sha512").toString("hex");
  const a = Buffer.from(derived, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(user: UserProfile, rememberMe = true, pwdFingerprint?: string): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("Server authentication secret is not configured. Set AUTH_SECRET in environment variables.");
  }

  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    fp: pwdFingerprint || undefined,
    exp: Date.now() + (rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000), // 7 days vs 12 hours
  };

  const payloadStr = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payloadStr).digest("base64url");
  return `${payloadStr}.${signature}`;
}

export function verifySessionToken(
  token: string
): { userId: string; email: string; role: "customer" | "admin"; fp?: string } | null {
  try {
    const secret = getSigningSecret();
    if (!secret || !token || !token.includes(".")) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payloadStr, signature] = parts;
    const expectedSignature = crypto.createHmac("sha256", secret).update(payloadStr).digest("base64url");

    const sigBuf = Buffer.from(signature, "utf-8");
    const expectedBuf = Buffer.from(expectedSignature, "utf-8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(payloadStr, "base64url").toString("utf-8"));
    if (!payload || Date.now() > Number(payload.exp || 0)) return null;

    return { userId: payload.userId, email: payload.email, role: payload.role, fp: payload.fp };
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(request: NextRequest): string | null {
  const cookieToken = request.cookies.get("sh_auth_token")?.value;
  const authHeader = request.headers.get("authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7).trim() : null;
  return cookieToken || headerToken || null;
}

export async function requireAdminFromRequest(request: NextRequest): Promise<{
  authorized: boolean;
  status?: number;
  userId?: string;
  email?: string;
  error?: string;
}> {
  const token = extractTokenFromRequest(request);
  if (!token) {
    return { authorized: false, status: 401, error: "Administrator authentication required." };
  }
  const session = verifySessionToken(token);
  if (!session) {
    return { authorized: false, status: 401, error: "Session expired or invalid. Please sign in again." };
  }
  if (session.role !== "admin") {
    return { authorized: false, status: 403, error: "Forbidden: Administrator privileges required." };
  }

  // Cross-check against persisted user record (Supabase in prod, local JSON in dev)
  const currentUser = await findAdminByIdAsync(session.userId);
  if (!currentUser || currentUser.role !== "admin") {
    return { authorized: false, status: 403, error: "Forbidden: Administrator privileges revoked or invalid." };
  }
  if (currentUser.isActive === false) {
    return { authorized: false, status: 403, error: "Forbidden: Administrator account is deactivated." };
  }
  if (currentUser.emailVerified === false) {
    return { authorized: false, status: 403, error: "Forbidden: Administrator email address is not verified." };
  }
  if (session.fp && session.fp !== getPasswordFingerprint(currentUser)) {
    return { authorized: false, status: 401, error: "Session invalidated after credential change. Please sign in again." };
  }

  return { authorized: true, userId: currentUser.id, email: currentUser.email };
}

// ========================================================
// USER RETRIEVAL (NO HARDCODED ADMIN EMAIL OR PASSWORD)
// ========================================================

export function getAllUsers(): UserRecord[] {
  return readJsonFile<UserRecord[]>(USERS_FILE, []);
}

export function saveAllUsers(users: UserRecord[]): void {
  writeJsonFile(USERS_FILE, users);
}

export function sanitizeUser(user: UserRecord): UserProfile {
  const { passwordHash, salt, ...safeUser } = user;
  return safeUser;
}

export function findUserByEmail(email: string): UserRecord | null {
  const users = getAllUsers();
  const cleanEmail = email.trim().toLowerCase();
  return users.find((u) => u.email.toLowerCase() === cleanEmail) || null;
}

export function findUserById(id: string): UserRecord | null {
  const users = getAllUsers();
  return users.find((u) => u.id === id) || null;
}

// ========================================================
// AUTH ACTIONS
// ========================================================

export async function registerCustomer(params: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ success: boolean; user?: UserProfile; token?: string; error?: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const existing = findUserByEmail(cleanEmail);
  if (existing) {
    return { success: false, error: "An account with this email address already exists. Please sign in." };
  }

  if (params.password.length < 6) {
    return { success: false, error: "Password must be at least 6 characters in length." };
  }

  const { salt, hash } = hashPassword(params.password);
  const newUser: UserRecord = {
    id: `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    fullName: params.fullName.trim(),
    email: cleanEmail,
    phone: params.phone.trim(),
    whatsapp: params.phone.trim().replace(/\D/g, ""),
    role: "customer",
    passwordHash: hash,
    salt,
    createdAt: new Date().toISOString(),
  };

  const users = getAllUsers();
  users.push(newUser);
  writeJsonFile(USERS_FILE, users);

  const safe = sanitizeUser(newUser);
  const token = createSessionToken(safe);

  return { success: true, user: safe, token };
}

export async function loginCustomer(params: {
  email: string;
  password?: string;
  rememberMe?: boolean;
}): Promise<{ success: boolean; user?: UserProfile; token?: string; error?: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!params.password || !params.password.trim()) {
    return { success: false, error: "Email and password are required." };
  }

  const user = await findUserByEmailAsync(cleanEmail);
  if (!user) {
    return { success: false, error: "Invalid email address or password." };
  }

  const isValid = verifyPassword(params.password, user.salt, user.passwordHash);
  if (!isValid) {
    return { success: false, error: "Invalid email address or password." };
  }

  // Enforce email verification and active status for Administrator accounts
  if (user.role === "admin") {
    if (user.emailVerified === false) {
      return {
        success: false,
        error: "Please verify your email address using the verification link before signing in as Administrator.",
      };
    }
    if (user.isActive === false) {
      return {
        success: false,
        error: "This administrator account has been deactivated. Contact another authorized administrator.",
      };
    }
    await recordAdminLoginTimestampAsync(user.id);
  } else {
    // Update last login for customer
    user.lastLoginAt = new Date().toISOString();
    const users = getAllUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx !== -1) {
      users[idx] = user;
      writeJsonFile(USERS_FILE, users);
    }
  }

  const safe = sanitizeUser(user);
  const token = createSessionToken(safe, params.rememberMe, getPasswordFingerprint(user));
  return { success: true, user: safe, token };
}

export async function updateUserProfile(
  userId: string,
  updates: { fullName?: string; phone?: string; whatsapp?: string }
): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    return { success: false, error: "User not found." };
  }

  if (updates.fullName) users[idx].fullName = updates.fullName.trim();
  if (updates.phone) users[idx].phone = updates.phone.trim();
  if (updates.whatsapp) users[idx].whatsapp = updates.whatsapp.trim();
  users[idx].updatedAt = new Date().toISOString();

  writeJsonFile(USERS_FILE, users);
  return { success: true, user: sanitizeUser(users[idx]) };
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  const user = await findUserByIdAsync(userId);
  if (!user) {
    return { success: false, error: "User not found." };
  }

  const isCurrentValid = verifyPassword(currentPassword, user.salt, user.passwordHash);
  if (!isCurrentValid) {
    return { success: false, error: "Current password is incorrect." };
  }

  if (user.role === "admin") {
    const strengthErr = validateAdminPasswordStrength(newPassword);
    if (strengthErr) {
      return { success: false, error: strengthErr };
    }
    const { salt, hash } = hashPassword(newPassword);
    const updated = await updateAdminPasswordAsync(userId, salt, hash);
    if (!updated) {
      return { success: false, error: "Failed to update administrator password." };
    }
    return { success: true };
  } else if (newPassword.length < 8) {
    return { success: false, error: "New password must be at least 8 characters in length." };
  }

  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    return { success: false, error: "User not found." };
  }
  const { salt, hash } = hashPassword(newPassword);
  users[idx].salt = salt;
  users[idx].passwordHash = hash;
  users[idx].updatedAt = new Date().toISOString();

  writeJsonFile(USERS_FILE, users);
  return { success: true };
}

// ========================================================
// PASSWORD RESET RECOVERY
// ========================================================

export async function createPasswordResetRequest(
  email: string
): Promise<{ success: boolean; message: string; code?: string; token?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const user = findUserByEmail(cleanEmail);

  if (!user || user.role === "admin") {
    // Prevent email enumeration & keep admin password reset isolated to verified email-link flow
    return {
      success: true,
      message: "If an account exists with this email, recovery instructions have been prepared.",
    };
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour

  const resetRecord: PasswordResetRecord = {
    id: `rst-${Date.now()}`,
    userId: user.id,
    email: user.email,
    token,
    code,
    expiresAt,
    used: false,
    createdAt: new Date().toISOString(),
  };

  const resets = readJsonFile<PasswordResetRecord[]>(RESETS_FILE, []);
  resets.push(resetRecord);
  writeJsonFile(RESETS_FILE, resets);

  return {
    success: true,
    message:
      "If an account exists with this email, a password reset instruction has been recorded. For assistance, contact store support.",
  };
}

export async function resetPasswordWithTokenOrCode(params: {
  email?: string;
  token?: string;
  code?: string;
  newPassword: string;
}): Promise<{ success: boolean; error?: string }> {
  if (params.newPassword.length < 6) {
    return { success: false, error: "Password must be at least 6 characters in length." };
  }

  const resets = readJsonFile<PasswordResetRecord[]>(RESETS_FILE, []);
  const now = Date.now();

  const reset = resets.find((r) => {
    if (r.used || r.expiresAt < now) return false;
    if (params.token && r.token === params.token) return true;
    if (params.code && params.email && r.code === params.code && r.email.toLowerCase() === params.email.trim().toLowerCase()) {
      return true;
    }
    return false;
  });

  if (!reset) {
    return { success: false, error: "Invalid or expired reset code. Please request a new code." };
  }

  // Change password for customer only
  const users = getAllUsers();
  const userIdx = users.findIndex((u) => u.id === reset.userId);
  if (userIdx === -1) {
    return { success: false, error: "User account could not be found." };
  }
  if (users[userIdx].role === "admin") {
    return {
      success: false,
      error: "Please use the Admin Password Reset page (/admin/forgot-password) for administrator accounts.",
    };
  }

  const { salt, hash } = hashPassword(params.newPassword);
  users[userIdx].salt = salt;
  users[userIdx].passwordHash = hash;
  users[userIdx].updatedAt = new Date().toISOString();
  writeJsonFile(USERS_FILE, users);

  // Mark reset as used
  reset.used = true;
  writeJsonFile(RESETS_FILE, resets);

  return { success: true };
}

// ========================================================
// SAVED ADDRESSES MANAGEMENT
// ========================================================

export function getUserSavedAddresses(userId: string): SavedAddress[] {
  const addresses = readJsonFile<SavedAddress[]>(ADDRESSES_FILE, []);
  return addresses.filter((a) => a.userId === userId);
}

export function saveUserAddress(
  userId: string,
  address: Omit<SavedAddress, "id" | "userId" | "createdAt">
): SavedAddress {
  const addresses = readJsonFile<SavedAddress[]>(ADDRESSES_FILE, []);

  // If new address is set as default, remove default from others
  if (address.isDefault) {
    addresses.forEach((a) => {
      if (a.userId === userId) a.isDefault = false;
    });
  }

  const newAddress: SavedAddress = {
    id: `addr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    userId,
    recipientName: address.recipientName,
    phone: address.phone,
    addressLine: address.addressLine,
    city: address.city,
    isDefault: address.isDefault || addresses.filter((a) => a.userId === userId).length === 0,
    createdAt: new Date().toISOString(),
  };

  addresses.push(newAddress);
  writeJsonFile(ADDRESSES_FILE, addresses);
  return newAddress;
}

export function updateUserAddress(
  userId: string,
  addressId: string,
  updates: Partial<Omit<SavedAddress, "id" | "userId">>
): SavedAddress | null {
  const addresses = readJsonFile<SavedAddress[]>(ADDRESSES_FILE, []);
  const idx = addresses.findIndex((a) => a.id === addressId && a.userId === userId);
  if (idx === -1) return null;

  if (updates.isDefault) {
    addresses.forEach((a) => {
      if (a.userId === userId) a.isDefault = false;
    });
  }

  addresses[idx] = {
    ...addresses[idx],
    ...updates,
  };

  writeJsonFile(ADDRESSES_FILE, addresses);
  return addresses[idx];
}

export function deleteUserAddress(userId: string, addressId: string): boolean {
  const addresses = readJsonFile<SavedAddress[]>(ADDRESSES_FILE, []);
  const filtered = addresses.filter((a) => !(a.id === addressId && a.userId === userId));
  if (filtered.length !== addresses.length) {
    writeJsonFile(ADDRESSES_FILE, filtered);
    return true;
  }
  return false;
}

// ========================================================
// CUSTOMER-SPECIFIC ORDERS RETRIEVAL
// ========================================================

export async function getCustomerOrders(params: {
  userId?: string;
  email?: string;
  phone?: string;
}): Promise<Order[]> {
  const allOrders = await getServerOrders();
  const cleanEmail = params.email?.trim().toLowerCase();
  const cleanPhone = params.phone?.replace(/\D/g, "");

  return allOrders.filter((o) => {
    // 1. Direct customer ID match
    if (params.userId && (o as any).customerId === params.userId) return true;

    // 2. Email match
    if (cleanEmail && o.customerEmail && o.customerEmail.trim().toLowerCase() === cleanEmail) {
      return true;
    }

    // 3. Phone number match (last 9-10 digits to tolerate formatting differences)
    if (cleanPhone && o.customerPhone) {
      const orderPhone = o.customerPhone.replace(/\D/g, "");
      if (orderPhone.length >= 7 && (orderPhone.endsWith(cleanPhone) || cleanPhone.endsWith(orderPhone))) {
        return true;
      }
    }

    return false;
  });
}
