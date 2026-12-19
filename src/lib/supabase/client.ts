import { createBrowserClient } from "@supabase/ssr";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;
  const u = url.trim().toLowerCase();
  const k = anonKey.trim().toLowerCase();
  return (
    u.startsWith("https://") &&
    u.includes(".supabase.co") &&
    k.length >= 30 &&
    !u.includes("mock.supabase.co") &&
    !u.includes("your-project-id") &&
    !k.includes("mock-anon-key") &&
    !k.includes("your-anon-key")
  );
}

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://mock.supabase.co";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "mock-anon-key";

  return createBrowserClient(url, anonKey);
}
