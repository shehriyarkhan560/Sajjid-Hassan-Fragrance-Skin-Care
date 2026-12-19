import { createClient as createSupabaseClient } from "@supabase/supabase-js";

function isRealSupabaseValue(val?: string, minLen = 20): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (trimmed.length < minLen) return false;
  const lower = trimmed.toLowerCase();
  return !(
    lower.includes("mock.supabase.co") ||
    lower.includes("mock-anon-key") ||
    lower.includes("mock-service-role-key") ||
    lower.includes("your-project-id") ||
    lower.includes("your-anon-key") ||
    lower.includes("your-service-role-key") ||
    lower.includes("replace-with")
  );
}

export function isSupabaseServerConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!isRealSupabaseValue(url, 24) || !isRealSupabaseValue(key, 30)) return false;
  try {
    const parsed = new URL(url!.trim());
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export function hasSupabaseServiceRoleKey(): boolean {
  return isRealSupabaseValue(process.env.SUPABASE_SERVICE_ROLE_KEY, 30);
}

export function getSupabaseConfigDiagnostics(): {
  configured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  reason?: string;
} {
  const hasUrl = isRealSupabaseValue(process.env.NEXT_PUBLIC_SUPABASE_URL, 24);
  const hasAnonKey = isRealSupabaseValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, 30);
  const hasServiceRoleKey = isRealSupabaseValue(process.env.SUPABASE_SERVICE_ROLE_KEY, 30);
  const configured = isSupabaseServerConfigured();
  let reason: string | undefined;
  if (!hasUrl) {
    reason = "NEXT_PUBLIC_SUPABASE_URL is missing or set to a placeholder value.";
  } else if (!hasServiceRoleKey && !hasAnonKey) {
    reason = "SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing or placeholders.";
  } else if (!configured) {
    reason = "NEXT_PUBLIC_SUPABASE_URL must be a valid https://<project>.supabase.co URL.";
  }
  return { configured, hasUrl, hasAnonKey, hasServiceRoleKey, reason };
}

export function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://mock.supabase.co";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "mock-service-role-key";

  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
