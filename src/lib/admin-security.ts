import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { NextRequest } from "next/server";
import {
  isSupabaseServerConfigured,
  hasSupabaseServiceRoleKey,
  createServerClient,
} from "@/lib/supabase/server";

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

export function useSupabaseAdminStore(): boolean {
  return isSupabaseServerConfigured() && hasSupabaseServiceRoleKey();
}

export function getCloudConfigError(): string | null {
  if (process.env.VERCEL === "1" && !useSupabaseAdminStore()) {
    return "Server not configured: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Vercel Environment Variables.";
  }
  return null;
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

export async function isAdminSetupCompleted(): Promise<boolean> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("admin_setup_state")
      .select("completed")
      .eq("id", "singleton")
      .maybeSingle();

    if (error) {
      console.error("Supabase admin_setup_state read error:", error.message);
      throw new Error(
        `Database error checking setup state: ${error.message}. Make sure supabase/migration_v7_admin_auth.sql has been run in Supabase.`
      );
    }
    if (data?.completed === true) {
      return true;
    }

    // Extra safety: if any admin account already exists in admin_accounts, lock setup permanently.
    const { count, error: countError } = await supabase
      .from("admin_accounts")
      .select("id", { count: "exact", head: true });
    if (countError) {
      console.error("Supabase admin_accounts count error:", countError.message);
      throw new Error(
        `Database error checking admin accounts: ${countError.message}. Make sure supabase/migration_v7_admin_auth.sql has been run in Supabase.`
      );
    }
    return (count ?? 0) > 0;
  }

  const state = readJson<AdminSetupState>(SETUP_STATE_FILE, { completed: false });
  if (state.completed === true) return true;

  const users = readJson<Array<{ role?: string }>>(path.join(DATA_DIR, "users.json"), []);
  return users.some((u) => u.role === "admin");
}

export async function markAdminSetupCompleted(adminUserId: string): Promise<void> {
  const completedAt = new Date().toISOString();

  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { error } = await supabase.from("admin_setup_state").upsert(
      {
        id: "singleton",
        completed: true,
        completed_at: completedAt,
        admin_user_id: adminUserId,
      },
      { onConflict: "id" }
    );
    if (error) {
      console.error("Supabase admin_setup_state write error:", error.message);
      throw new Error(`Database error saving setup state: ${error.message}`);
    }
    return;
  }

  writeJson<AdminSetupState>(SETUP_STATE_FILE, {
    completed: true,
    completedAt,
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

function readActiveLockoutsLocal(): Record<string, IpLockoutRecord> {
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

export async function getIpLockoutStatus(ip: string): Promise<{
  locked: boolean;
  lockedUntil: number | null;
  remainingSeconds: number;
}> {
  const now = Date.now();

  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from("admin_ip_lockouts")
      .select("locked_until")
      .eq("ip", ip)
      .maybeSingle();

    if (error) {
      console.error("Supabase admin_ip_lockouts read error:", error.message);
      return { locked: false, lockedUntil: null, remainingSeconds: 0 };
    }
    if (!data?.locked_until) {
      return { locked: false, lockedUntil: null, remainingSeconds: 0 };
    }
    const lockedUntil = new Date(data.locked_until).getTime();
    if (lockedUntil <= now) {
      await supabase.from("admin_ip_lockouts").delete().eq("ip", ip);
      return { locked: false, lockedUntil: null, remainingSeconds: 0 };
    }
    return {
      locked: true,
      lockedUntil,
      remainingSeconds: Math.max(1, Math.ceil((lockedUntil - now) / 1000)),
    };
  }

  const lockouts = readActiveLockoutsLocal();
  const rec = lockouts[ip];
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

export async function recordFailedAdminLogin(ip: string): Promise<{
  locked: true;
  lockedUntil: number;
  remainingSeconds: number;
}> {
  const now = Date.now();
  const lockedUntil = now + ADMIN_LOCKOUT_DURATION_MS;

  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    const { error } = await supabase.from("admin_ip_lockouts").upsert(
      {
        ip,
        locked_at: new Date(now).toISOString(),
        locked_until: new Date(lockedUntil).toISOString(),
      },
      { onConflict: "ip" }
    );
    if (error) {
      console.error("Supabase admin_ip_lockouts write error:", error.message);
    }
  } else {
    const lockouts = readActiveLockoutsLocal();
    lockouts[ip] = { ip, lockedAt: now, lockedUntil };
    writeJson(LOCKOUTS_FILE, lockouts);
  }

  return {
    locked: true,
    lockedUntil,
    remainingSeconds: Math.ceil(ADMIN_LOCKOUT_DURATION_MS / 1000),
  };
}

export async function clearIpLockout(ip: string): Promise<void> {
  if (useSupabaseAdminStore()) {
    const supabase = createServerClient();
    await supabase.from("admin_ip_lockouts").delete().eq("ip", ip);
    return;
  }

  const lockouts = readActiveLockoutsLocal();
  if (lockouts[ip]) {
    delete lockouts[ip];
    writeJson(LOCKOUTS_FILE, lockouts);
  }
}
