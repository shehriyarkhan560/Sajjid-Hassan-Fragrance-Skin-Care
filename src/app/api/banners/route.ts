import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  isSupabaseServerConfigured,
  createServerClient,
  getSupabaseConfigDiagnostics,
} from "@/lib/supabase/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { INITIAL_BANNERS } from "@/lib/data/banners";
import { PromotionalBanner } from "@/types";

export const dynamic = "force-dynamic";

const LOCAL_BANNERS_FILE = path.join(process.cwd(), "data", "banners.json");

function isServerlessReadOnly(): boolean {
  return Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function readLocalBanners(): PromotionalBanner[] {
  try {
    if (fs.existsSync(LOCAL_BANNERS_FILE)) {
      const content = fs.readFileSync(LOCAL_BANNERS_FILE, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn("Could not read local banners file:", e);
  }
  return INITIAL_BANNERS;
}

function writeLocalBanners(banners: PromotionalBanner[]): void {
  const dir = path.dirname(LOCAL_BANNERS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(LOCAL_BANNERS_FILE, JSON.stringify(banners, null, 2), "utf-8");
}

// GET /api/banners
export async function GET() {
  try {
    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("promotional_banners")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) {
        console.warn("Supabase promotional_banners read error:", error.message);
      } else if (data && data.length > 0) {
        const banners: PromotionalBanner[] = data.map((row: any) => ({
          id: row.id,
          title: row.title,
          subtitle: row.subtitle,
          badge: row.badge,
          desktopImageUrl: row.desktop_image_url || row.image_url,
          mobileImageUrl: row.mobile_image_url,
          buttonText: row.button_text,
          buttonLink: row.button_link,
          isActive: Boolean(row.is_active ?? true),
          displayOrder: Number(row.display_order ?? 1),
          startDate: row.start_date,
          endDate: row.end_date,
          autoSlideDuration: Number(row.auto_slide_duration ?? 5),
          createdAt: row.created_at,
        }));
        return NextResponse.json(
          { success: true, banners, source: "supabase" },
          { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } }
        );
      }
    }

    const localBanners = readLocalBanners();
    return NextResponse.json(
      { success: true, banners: localBanners, source: "local" },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } }
    );
  } catch (err: any) {
    console.error("GET /api/banners error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load banners", banners: [] },
      { status: 500 }
    );
  }
}

// POST /api/banners - Upsert banner (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status || 401 }
      );
    }

    const banner: PromotionalBanner = await request.json();
    if (!banner || !banner.title?.trim() || !banner.desktopImageUrl?.trim()) {
      return NextResponse.json(
        { success: false, error: "Banner title and desktop image are required." },
        { status: 400 }
      );
    }

    const supabaseReady = isSupabaseServerConfigured();
    if (!supabaseReady && isServerlessReadOnly()) {
      const diag = getSupabaseConfigDiagnostics();
      return NextResponse.json(
        {
          success: false,
          error: `Database is not configured for persistent banner saves on Vercel. ${diag.reason || "Check Supabase environment variables."}`,
        },
        { status: 503 }
      );
    }

    const normalized: PromotionalBanner = {
      ...banner,
      id: banner.id || `banner-${Date.now()}`,
      title: banner.title.trim(),
      desktopImageUrl: banner.desktopImageUrl.trim(),
      mobileImageUrl: banner.mobileImageUrl?.trim() || undefined,
      isActive: banner.isActive !== false,
      displayOrder: Number(banner.displayOrder || 1),
      autoSlideDuration: Number(banner.autoSlideDuration || 5),
    };

    if (supabaseReady) {
      const supabase = createServerClient();
      const { error } = await supabase.from("promotional_banners").upsert(
        {
          id: normalized.id,
          title: normalized.title,
          subtitle: normalized.subtitle || null,
          badge: normalized.badge || null,
          desktop_image_url: normalized.desktopImageUrl,
          mobile_image_url: normalized.mobileImageUrl || null,
          button_text: normalized.buttonText || null,
          button_link: normalized.buttonLink || null,
          is_active: normalized.isActive,
          display_order: normalized.displayOrder,
          start_date: normalized.startDate || null,
          end_date: normalized.endDate || null,
          auto_slide_duration: normalized.autoSlideDuration,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (error) {
        console.error("Supabase promotional_banners upsert error:", error.message);
        return NextResponse.json(
          {
            success: false,
            error: `Failed to save banner to database: ${error.message}. Run supabase/migration_v5_master_upgrade.sql if the promotional_banners table is missing.`,
          },
          { status: 500 }
        );
      }
    }

    if (!isServerlessReadOnly()) {
      const current = readLocalBanners();
      const idx = current.findIndex((b) => b.id === normalized.id);
      const updated =
        idx >= 0
          ? current.map((b, i) => (i === idx ? normalized : b))
          : [...current, normalized];
      updated.sort((a, b) => a.displayOrder - b.displayOrder);
      writeLocalBanners(updated);
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "SAVE_BANNER",
      entityType: "banner",
      entityId: normalized.id,
      summary: `Saved promotional banner "${normalized.title}"`,
    });

    return NextResponse.json({
      success: true,
      banner: normalized,
      mode: supabaseReady ? "supabase" : "local-json",
    });
  } catch (err: any) {
    console.error("POST /api/banners error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to save banner" },
      { status: 500 }
    );
  }
}

// DELETE /api/banners?id=... (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: auth.status || 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Banner id is required." }, { status: 400 });
    }

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      const { error } = await supabase.from("promotional_banners").delete().eq("id", id);
      if (error) {
        return NextResponse.json(
          { success: false, error: `Failed to delete banner from database: ${error.message}` },
          { status: 500 }
        );
      }
    }

    if (!isServerlessReadOnly()) {
      const current = readLocalBanners();
      const filtered = current.filter((b) => b.id !== id);
      writeLocalBanners(filtered);
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "DELETE_BANNER",
      entityType: "banner",
      entityId: id,
      summary: `Deleted promotional banner ${id}`,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("DELETE /api/banners error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete banner" },
      { status: 500 }
    );
  }
}
