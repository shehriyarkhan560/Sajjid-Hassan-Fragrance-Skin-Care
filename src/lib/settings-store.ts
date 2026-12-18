import fs from "fs";
import path from "path";
import { StoreSettings } from "@/types";
import { DEFAULT_STORE_SETTINGS } from "@/lib/store";
import { createServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const DATA_DIR = path.join(process.cwd(), "data");
const SETTINGS_FILE = "store_settings.json";

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalSettings(): StoreSettings {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, SETTINGS_FILE);
    if (fs.existsSync(fp)) {
      const parsed = JSON.parse(fs.readFileSync(fp, "utf-8"));
      return {
        ...DEFAULT_STORE_SETTINGS,
        ...parsed,
        socialLinks: {
          ...DEFAULT_STORE_SETTINGS.socialLinks,
          ...(parsed.socialLinks || {}),
        },
      };
    }
  } catch (err) {
    console.warn("Store settings read error:", err);
  }
  writeLocalSettings(DEFAULT_STORE_SETTINGS);
  return DEFAULT_STORE_SETTINGS;
}

function writeLocalSettings(settings: StoreSettings) {
  try {
    ensureDataDir();
    const fp = path.join(DATA_DIR, SETTINGS_FILE);
    fs.writeFileSync(fp, JSON.stringify(settings, null, 2), "utf-8");
  } catch (err) {
    console.error("Store settings write error:", err);
  }
}

export async function getServerStoreSettings(): Promise<StoreSettings> {
  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase
        .from("store_settings")
        .select("value")
        .eq("key", "store_config")
        .maybeSingle();

      if (!error && data?.value) {
        return {
          ...DEFAULT_STORE_SETTINGS,
          ...data.value,
          socialLinks: {
            ...DEFAULT_STORE_SETTINGS.socialLinks,
            ...(data.value.socialLinks || {}),
          },
        };
      }
    } catch (err) {
      console.warn("Supabase store_settings read failed:", err);
    }
  }

  return readLocalSettings();
}

export async function saveServerStoreSettings(
  next: Partial<StoreSettings>
): Promise<StoreSettings> {
  const current = await getServerStoreSettings();
  const merged: StoreSettings = {
    ...current,
    ...next,
    shippingFeeKarachi: Math.max(0, Number(next.shippingFeeKarachi ?? current.shippingFeeKarachi)),
    shippingFeeNationwide: Math.max(
      0,
      Number(next.shippingFeeNationwide ?? current.shippingFeeNationwide)
    ),
    freeShippingThreshold: Math.max(
      0,
      Number(next.freeShippingThreshold ?? current.freeShippingThreshold)
    ),
    socialLinks: {
      ...current.socialLinks,
      ...(next.socialLinks || {}),
    },
  };

  writeLocalSettings(merged);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = createServerClient();
      await supabase.from("store_settings").upsert(
        {
          key: "store_config",
          value: merged,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    } catch (err) {
      console.warn("Supabase store_settings write failed:", err);
    }
  }

  return merged;
}
