import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { NextRequest } from "next/server";

const DATA_DIR = path.join(process.cwd(), "data");
const SETUP_STATE_FILE = path.join(DATA_DIR, "admin_setup.json");
const LOCKOUTS_FILE = path.join(DATA_DIR, "admin_lockouts.json");

export const ADMIN_LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes

export interface AdminSetupState {
  completed: boolean;
  completedAt?: string;
  adminUserId?: string;
}

interface IpLockoutRecord {
  ip: string;
  lockedUntil: number; // epoch ms
  lockedAt: number; // epoch ms
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    ensureDataDir();
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
    }
  } catch (err) {
    console.warn(`Error reading ${path.basename(filePath)}:`, err);
  }
  return fallback;
}

function writeJson<T>(filePath: string, data: T): void {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// ========================================================
// ONE-TIME ADMIN SETUP STATE
// ========================================================

export function getAdminSetupState(): AdminSetupState {
  return readJson<AdminSetupState>(SETUP_STATE_FILE, { completed: false });
}

export function isAdminSetupCompleted(): boolean {
  const state = getAdminSetupState();
  return state.completed === true;
}

export function markAdminSetupCompleted(adminUserId: string): void {
  writeJson<AdminSetupState>(SETUP_STATE_FILE, {
    completed: true,
    completedAt: new Date().toISOString(),
    adminUserId,
  });
}

function normalizeSetupKey(raw: string | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/^["']|["']$/g, "").trim();
}

export function isSetupKeyConfigured(): boolean {
  return normalizeSetupKey(process.env.SETUP_KEY).length >= 8;
}

export function verifySetupKey(providedKey: string): boolean {
  const expectedKey = normalizeSetupKey(process.env.SETUP_KEY);
  if (expectedKey.length < 8) {
    return false;
  }
  const cleanProvided = normalizeSetupKey(providedKey);
  const a = Buffer.from(cleanProvided, "utf-8");
  const b = Buffer.from(expectedKey, "utf-8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

// ========================================================
// SERVER-SIDE IP LOCKOUT (30 MINUTES ON 1 WRONG PASSWORD)
// ========================================================

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const reqIp = (request as NextRequest & { ip?: string }).ip;
  if (reqIp) return reqIp;

  return "127.0.0.1";
}

function readActiveLockouts(): Record<string, IpLockoutRecord> {
  const raw = readJson<Record<string, IpLockoutRecord>>(LOCKOUTS_FILE, {});
  const now = Date.now();
  const active: Record<string, IpLockoutRecord> = {};
  let changed = false;

  for (const [ip, rec] of Object.entries(raw)) {
    if (rec && typeof rec.lockedUntil === "number" && rec.lockedUntil > now) {
      active[ip] = rec;
    } else {
      changed = true;
    }
  }

  if (changed) {
    writeJson(LOCKOUTS_FILE, active);
  }
  return active;
}

export function getIpLockoutStatus(ip: string): {
  locked: boolean;
  lockedUntil: number | null;
  remainingSeconds: number;
} {
  const lockouts = readActiveLockouts();
  const rec = lockouts[ip];
  const now = Date.now();

  if (!rec || rec.lockedUntil <= now) {
    return { locked: false, lockedUntil: null, remainingSeconds: 0 };
  }

  const remainingSeconds = Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000));
  return {
    locked: true,
    lockedUntil: rec.lockedUntil,
    remainingSeconds,
  };
}

export function recordFailedAdminLogin(ip: string): {
  locked: true;
  lockedUntil: number;
  remainingSeconds: number;
} {
  const lockouts = readActiveLockouts();
  const now = Date.now();
  const lockedUntil = now + ADMIN_LOCKOUT_DURATION_MS;

  lockouts[ip] = {
    ip,
    lockedAt: now,
    lockedUntil,
  };
  writeJson(LOCKOUTS_FILE, lockouts);

  return {
    locked: true,
    lockedUntil,
    remainingSeconds: Math.ceil(ADMIN_LOCKOUT_DURATION_MS / 1000),
  };
}

export function clearIpLockout(ip: string): void {
  const lockouts = readActiveLockouts();
  if (lockouts[ip]) {
    delete lockouts[ip];
    writeJson(LOCKOUTS_FILE, lockouts);
  }
}
