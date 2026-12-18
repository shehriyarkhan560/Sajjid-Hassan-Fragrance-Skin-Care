import fs from "fs";
import path from "path";
import {
  AnnouncementBarSettings,
  AnnouncementItem,
  AnnouncementsPayload,
} from "@/types";
import { createServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_ANNOUNCEMENT_SETTINGS,
} from "@/lib/data/announcements";

export { DEFAULT_ANNOUNCEMENTS, DEFAULT_ANNOUNCEMENT_SETTINGS };

const DATA_DIR = path.join(process.cwd(), "data");
const ANNOUNCEMENTS_FILE = "announcements.json";

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalAnnouncements(): AnnouncementsPayload {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, ANNOUNCEMENTS_FILE);
    if (fs.existsSync(fp)) {
      const parsed = JSON.parse(fs.readFileSync(fp, "utf-8"));
      return {
        items: Array.isArray(parsed.items) ? parsed.items : DEFAULT_ANNOUNCEMENTS,
        settings: {
          ...DEFAULT_ANNOUNCEMENT_SETTINGS,
          ...(parsed.settings || {}),
        },
        updatedAt: parsed.updatedAt,
      };
    }
  } catch (err) {
    console.warn("Announcements read error:", err);
  }
  const initial: AnnouncementsPayload = {
    items: DEFAULT_ANNOUNCEMENTS,
    settings: DEFAULT_ANNOUNCEMENT_SETTINGS,
    updatedAt: new Date().toISOString(),
  };
  writeLocalAnnouncements(initial);
  return initial;
}

function writeLocalAnnouncements(payload: AnnouncementsPayload) {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, ANNOUNCEMENTS_FILE);
    fs.writeFileSync(fp, JSON.stringify(payload, null, 2), "utf-8");
  } catch (err) {
    console.error("Announcements write error:", err);
  }
}

export async function getServerAnnouncements(): Promise<AnnouncementsPayload> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const [itemsRes, settingsRes] = await Promise.all([
        supabase.from("announcements").select("*").order("display_order", { ascending: true }),
        supabase
          .from("store_settings")
          .select("value")
          .eq("key", "announcement_bar_settings")
          .maybeSingle(),
      ]);

      if (!itemsRes.error && Array.isArray(itemsRes.data) && itemsRes.data.length > 0) {
        const items: AnnouncementItem[] = itemsRes.data.map((row: any) => ({
          id: row.id,
          text: row.text,
          icon: row.icon || "sparkles",
          link: row.link || undefined,
          startDate: row.start_date || undefined,
          endDate: row.end_date || undefined,
          isActive: Boolean(row.is_active),
          displayOrder: Number(row.display_order ?? 1),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
        const settings: AnnouncementBarSettings = {
          ...DEFAULT_ANNOUNCEMENT_SETTINGS,
          ...(settingsRes.data?.value || {}),
        };
        return { items, settings };
      }
    } catch (err) {
      console.warn("Supabase announcements read failed:", err);
    }
  }

  return readLocalAnnouncements();
}

export async function saveServerAnnouncements(
  payload: Partial<AnnouncementsPayload>
): Promise<AnnouncementsPayload> {
  const current = await getServerAnnouncements();
  const nextItems = (Array.isArray(payload.items) ? payload.items : current.items)
    .map((item, idx) => ({
      ...item,
      id: item.id || `ann-${Date.now()}-${idx}`,
      text: (item.text || "").trim(),
      icon: item.icon || "sparkles",
      link: item.link?.trim() || undefined,
      startDate: item.startDate?.trim() || undefined,
      endDate: item.endDate?.trim() || undefined,
      isActive: item.isActive !== false,
      displayOrder: Number(item.displayOrder ?? idx + 1),
      updatedAt: new Date().toISOString(),
    }))
    .filter((i) => i.text.length > 0)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const nextSettings: AnnouncementBarSettings = {
    isEnabled: payload.settings?.isEnabled ?? current.settings.isEnabled,
    direction: payload.settings?.direction === "rtl" ? "rtl" : "ltr",
    speedSeconds: Math.min(
      120,
      Math.max(8, Number(payload.settings?.speedSeconds ?? current.settings.speedSeconds) || 28)
    ),
    pauseOnHover: payload.settings?.pauseOnHover ?? current.settings.pauseOnHover,
  };

  const finalPayload: AnnouncementsPayload = {
    items: nextItems,
    settings: nextSettings,
    updatedAt: new Date().toISOString(),
  };

  writeLocalAnnouncements(finalPayload);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("store_settings").upsert(
        {
          key: "announcement_bar_settings",
          value: nextSettings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );

      // Sync announcements rows cleanly
      const { data: existingRows } = await supabase.from("announcements").select("id");
      const keepIds = new Set(nextItems.map((i) => i.id));
      const toDelete = (existingRows || [])
        .map((r: any) => r.id)
        .filter((id: string) => !keepIds.has(id));
      if (toDelete.length > 0) {
        await supabase.from("announcements").delete().in("id", toDelete);
      }
      if (nextItems.length > 0) {
        await supabase.from("announcements").upsert(
          nextItems.map((i) => ({
            id: i.id,
            text: i.text,
            icon: i.icon || "sparkles",
            link: i.link || null,
            start_date: i.startDate || null,
            end_date: i.endDate || null,
            is_active: i.isActive,
            display_order: i.displayOrder,
            updated_at: i.updatedAt,
          })),
          { onConflict: "id" }
        );
      }
    } catch (err) {
      console.warn("Supabase announcements write failed:", err);
    }
  }

  return finalPayload;
}
