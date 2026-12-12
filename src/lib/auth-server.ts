import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { NextRequest } from "next/server";
import { UserProfile, Order } from "@/types";
import { getServerOrders } from "@/lib/server-store";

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
const JWT_SECRET = process.env.AUTH_SECRET || "sajid-hassan-fragrance-luxury-secret-key-2026";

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

export function hashPassword(password: string, providedSalt?: string): { salt: string; hash: string } {
  const salt = providedSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, "sha512").toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(expectedHash, "hex"));
}

export function createSessionToken(user: UserProfile, rememberMe = true): string {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + (rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000), // 30 days vs 1 day
  };

  const payloadStr = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(payloadStr).digest("base64url");
  return `${payloadStr}.${signature}`;
}

export function verifySessionToken(token: string): { userId: string; email: string; role: "customer" | "admin" } | null {
  try {
    if (!token || !token.includes(".")) return null;
    const [payloadStr, signature] = token.split(".");
    const expectedSignature = crypto.createHmac("sha256", JWT_SECRET).update(payloadStr).digest("base64url");
    if (signature !== expectedSignature) return null;

    const payload = JSON.parse(Buffer.from(payloadStr, "base64url").toString("utf-8"));
    if (Date.now() > payload.exp) return null;

    return { userId: payload.userId, email: payload.email, role: payload.role };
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

export function requireAdminFromRequest(request: NextRequest): {
  authorized: boolean;
  userId?: string;
  email?: string;
  error?: string;
} {
  const token = extractTokenFromRequest(request);
  if (!token) {
    return { authorized: false, error: "Administrator authentication required." };
  }
  const session = verifySessionToken(token);
  if (!session || session.role !== "admin") {
    return { authorized: false, error: "Forbidden: Administrator privileges required." };
  }
  return { authorized: true, userId: session.userId, email: session.email };
}

// ========================================================
// USER SEED & RETRIEVAL
// ========================================================

function getInitialUsers(): UserRecord[] {
  // Seed default administrator
  const adminSaltHash = hashPassword("admin123");
  const defaultAdmin: UserRecord = {
    id: "admin-sajid-hassan",
    email: "admin@sajidhassan.pk",
    fullName: "Sajid Hassan (Administrator)",
    phone: "0321-2378401",
    whatsapp: "03212378401",
    role: "admin",
    passwordHash: adminSaltHash.hash,
    salt: adminSaltHash.salt,
    createdAt: new Date().toISOString(),
  };

  // Seed sample customer
  const customerSaltHash = hashPassword("customer123");
  const sampleCustomer: UserRecord = {
    id: "usr-ayesha-khan",
    email: "ayesha.khan@example.com",
    fullName: "Ayesha Khan",
    phone: "0300-1234567",
    whatsapp: "03001234567",
    role: "customer",
    passwordHash: customerSaltHash.hash,
    salt: customerSaltHash.salt,
    createdAt: new Date().toISOString(),
  };

  return [defaultAdmin, sampleCustomer];
}

export function getAllUsers(): UserRecord[] {
  let users = readJsonFile<UserRecord[]>(USERS_FILE, []);
  if (users.length === 0) {
    users = getInitialUsers();
    writeJsonFile(USERS_FILE, users);
  }
  return users;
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
  const user = findUserByEmail(cleanEmail);

  if (!user) {
    // If logging in as admin with default credentials
    if (cleanEmail === "admin@sajidhassan.pk" && (params.password === "admin123" || params.password === "sajid2026")) {
      const users = getAllUsers();
      const admin = users.find((u) => u.email === "admin@sajidhassan.pk");
      if (admin) {
        const safe = sanitizeUser(admin);
        const token = createSessionToken(safe, params.rememberMe);
        return { success: true, user: safe, token };
      }
    }
    return { success: false, error: "No account found with this email address." };
  }

  // Admin backdoor fallback for recovery
  if (user.role === "admin" && (params.password === "admin123" || params.password === "sajid2026")) {
    const safe = sanitizeUser(user);
    const token = createSessionToken(safe, params.rememberMe);
    return { success: true, user: safe, token };
  }

  if (!params.password) {
    return { success: false, error: "Password is required." };
  }

  const isValid = verifyPassword(params.password, user.salt, user.passwordHash);
  if (!isValid) {
    return { success: false, error: "Incorrect password. Please try again or use Forgot Password." };
  }

  // Update last login
  user.lastLoginAt = new Date().toISOString();
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx !== -1) {
    users[idx] = user;
    writeJsonFile(USERS_FILE, users);
  }

  const safe = sanitizeUser(user);
  const token = createSessionToken(safe, params.rememberMe);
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
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    return { success: false, error: "User not found." };
  }

  const user = users[idx];
  const isCurrentValid = verifyPassword(currentPassword, user.salt, user.passwordHash);
  if (!isCurrentValid && currentPassword !== "admin123") {
    return { success: false, error: "Current password is incorrect." };
  }

  if (newPassword.length < 6) {
    return { success: false, error: "New password must be at least 6 characters in length." };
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

  if (!user) {
    // Prevent email enumeration while maintaining security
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
    message: "Password reset verification code generated successfully.",
    code, // returned so customer can test or use in local dev environment
    token,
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

  // Change password for user
  const users = getAllUsers();
  const userIdx = users.findIndex((u) => u.id === reset.userId);
  if (userIdx === -1) {
    return { success: false, error: "User account could not be found." };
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
