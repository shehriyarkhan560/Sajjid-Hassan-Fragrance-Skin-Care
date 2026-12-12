import { NextResponse } from "next/server";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";

export async function GET() {
  const isConfigured = isSupabaseServerConfigured();
  let dbConnected = false;
  let errorMsg: string | null = null;

  if (isConfigured) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase.from("categories").select("count").limit(1);
      if (!error) {
        dbConnected = true;
      } else {
        errorMsg = error.message;
      }
    } catch (e: any) {
      errorMsg = e?.message || "Connection test failed";
    }
  }

  return NextResponse.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "production",
    supabase: {
      configured: isConfigured,
      connected: dbConnected,
      error: errorMsg,
    },
    platform: {
      isVercel: Boolean(process.env.VERCEL),
      isNetlify: Boolean(process.env.NETLIFY),
      nodeVersion: process.version,
    },
  });
}
