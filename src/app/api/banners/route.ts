import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { isSupabaseServerConfigured, createServerClient } from "@/lib/supabase/server";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { recordAdminAuditLog } from "@/lib/audit-store";
import { INITIAL_BANNERS } from "@/lib/data/banners";
import { PromotionalBanner } from "@/types";

const LOCAL_BANNERS_FILE = path.join(process.cwd(), "data", "banners.json");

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
  try {
    const dir = path.dirname(LOCAL_BANNERS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_BANNERS_FILE, JSON.stringify(banners, null, 2));
  } catch (e) {
    console.warn("Could not write local banners file:", e);
  }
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

      if (!error && data && data.length > 0) {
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
          createdAt: row.created_at,
        }));
        return NextResponse.json({ success: true, banners, source: "supabase" });
      }
    }

    const localBanners = readLocalBanners();
    return NextResponse.json({ success: true, banners: localBanners, source: "local" });
  } catch (err: any) {
    console.error("GET /api/banners error:", err);
    return NextResponse.json({ success: true, banners: INITIAL_BANNERS, source: "fallback" });
  }
}

// POST /api/banners - Upsert banner (Admin only)
export async function POST(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
    }
    const banner: PromotionalBanner = await request.json();
    if (!banner || !banner.title || !banner.desktopImageUrl) {
      return NextResponse.json({ error: "Banner title and desktop image are required" }, { status: 400 });
    }

    // Update local JSON file
    const current = readLocalBanners();
    const idx = current.findIndex((b) => b.id === banner.id);
    let updated: PromotionalBanner[];
    if (idx >= 0) {
      updated = [...current];
      updated[idx] = { ...banner };
    } else {
      updated = [...current, banner];
    }
    updated.sort((a, b) => a.displayOrder - b.displayOrder);
    writeLocalBanners(updated);

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      await supabase.from("promotional_banners").upsert(
        {
          id: banner.id,
          title: banner.title,
          subtitle: banner.subtitle || null,
          badge: banner.badge || null,
          desktop_image_url: banner.desktopImageUrl,
          mobile_image_url: banner.mobileImageUrl || null,
          button_text: banner.buttonText || null,
          button_link: banner.buttonLink || null,
          is_active: banner.isActive !== false,
          display_order: banner.displayOrder || 1,
          start_date: banner.startDate || null,
          end_date: banner.endDate || null,
        },
        { onConflict: "id" }
      );
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "SAVE_BANNER",
      entityType: "banner",
      entityId: banner.id,
      summary: `Saved promotional banner "${banner.title}"`,
    });

    return NextResponse.json({ success: true, banner });
  } catch (err: any) {
    console.error("POST /api/banners error:", err);
    return NextResponse.json({ error: err?.message || "Failed to save banner" }, { status: 500 });
  }
}

// DELETE /api/banners?id=... (Admin only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Banner id is required" }, { status: 400 });
    }

    const current = readLocalBanners();
    const filtered = current.filter((b) => b.id !== id);
    writeLocalBanners(filtered);

    if (isSupabaseServerConfigured()) {
      const supabase = createServerClient();
      await supabase.from("promotional_banners").delete().eq("id", id);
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
    return NextResponse.json({ error: err?.message || "Failed to delete banner" }, { status: 500 });
  }
}
