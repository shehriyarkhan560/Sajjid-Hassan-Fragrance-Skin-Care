import { NextResponse } from "next/server";
import {
  isSupabaseServerConfigured,
  createServerClient,
  getSupabaseConfigDiagnostics,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const diag = getSupabaseConfigDiagnostics();
  const isConfigured = diag.configured;
  let dbConnected = false;
  let errorMsg: string | null = diag.reason || null;
  const tableChecks: Record<string, boolean> = {};
  const bucketChecks: Record<string, boolean> = {};

  if (isConfigured) {
    try {
      const supabase = createServerClient();
      const tablesToCheck = ["products", "categories", "promotional_banners", "fragrance_notes", "seasons"];
      for (const table of tablesToCheck) {
        const { error } = await supabase.from(table).select("*", { count: "exact", head: true });
        tableChecks[table] = !error;
        if (table === "categories" && !error) dbConnected = true;
        if (error && !errorMsg) errorMsg = `${table}: ${error.message}`;
      }

      const { data: buckets, error: bucketErr } = await supabase.storage.listBuckets();
      if (!bucketErr && Array.isArray(buckets)) {
        const names = new Set(buckets.map((b) => b.name));
        bucketChecks.products = names.has("products");
        bucketChecks.banners = names.has("banners");
        bucketChecks.receipts = names.has("receipts");
      }
    } catch (e: any) {
      errorMsg = e?.message || "Connection test failed";
    }
  }

  return NextResponse.json({
    status: isConfigured && !dbConnected ? "degraded" : "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "production",
    supabase: {
      configured: isConfigured,
      connected: dbConnected,
      hasUrl: diag.hasUrl,
      hasAnonKey: diag.hasAnonKey,
      hasServiceRoleKey: diag.hasServiceRoleKey,
      tables: tableChecks,
      buckets: bucketChecks,
      error: errorMsg,
    },
    platform: {
      isVercel: Boolean(process.env.VERCEL),
      isNetlify: Boolean(process.env.NETLIFY),
      nodeVersion: process.version,
    },
  });
}
