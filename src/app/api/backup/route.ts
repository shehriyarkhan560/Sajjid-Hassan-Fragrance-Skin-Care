import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  getServerProductsList,
  getServerCustomPerfumes,
  getServerOilOptions,
  getServerBottles,
  getServerSizes,
} from "@/lib/custom-studio-store";
import { getServerGiftBundles, getServerTesterSets } from "@/lib/bundles-store";
import { getServerOrders, getServerPaymentMethods, getServerCoupons } from "@/lib/server-store";
import { getHierarchicalCategories } from "@/lib/category-store";
import { getServerAnnouncements, saveServerAnnouncements } from "@/lib/announcements-store";
import { getServerStoreSettings, saveServerStoreSettings } from "@/lib/settings-store";
import { getStoredHomepageSections, saveHomepageSectionsConfig } from "@/lib/homepage-sections-store";
import { getServerAuditLogs, recordAdminAuditLog } from "@/lib/audit-store";

export const dynamic = "force-dynamic";

const DATA_DIR = path.join(process.cwd(), "data");

function writeDataJson(filename: string, value: unknown) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(value, null, 2), "utf-8");
}

// GET /api/backup - Export full database snapshot for Admin backup & recovery
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const [
      products,
      customPerfumes,
      oilOptions,
      bottles,
      sizes,
      giftBundles,
      testerSets,
      orders,
      paymentMethods,
      coupons,
      announcements,
      storeSettings,
      auditLogs,
    ] = await Promise.all([
      getServerProductsList(),
      getServerCustomPerfumes(false),
      getServerOilOptions(false),
      getServerBottles(false),
      getServerSizes(false),
      getServerGiftBundles({ activeOnly: false }),
      getServerTesterSets({ activeOnly: false }),
      getServerOrders(),
      getServerPaymentMethods(),
      getServerCoupons(),
      getServerAnnouncements(),
      getServerStoreSettings(),
      getServerAuditLogs(200),
    ]);

    const categories = getHierarchicalCategories();
    const homepageSections = getStoredHomepageSections();

    const snapshot = {
      version: "v4",
      exportedAt: new Date().toISOString(),
      exportedBy: auth.email,
      supabaseConfigured: isSupabaseServerConfigured(),
      data: {
        products,
        customPerfumes,
        categories,
        homepageSections,
        announcements,
        storeSettings,
        customStudio: { oilOptions, bottles, sizes },
        giftBundles,
        testerSets,
        orders,
        paymentMethods,
        coupons,
        auditLogs,
      },
    };

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "EXPORT_BACKUP",
      entityType: "backup",
      summary: `Exported full database snapshot (${products.length} products, ${orders.length} orders)`,
    });

    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="sajid-hassan-backup-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (err: any) {
    console.error("GET /api/backup error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Backup failed" }, { status: 500 });
  }
}

// POST /api/backup - Restore database snapshot from Admin JSON backup
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const body = await request.json();
    const data = body?.data || body;
    if (!data || typeof data !== "object") {
      return NextResponse.json({ success: false, error: "Invalid backup snapshot format." }, { status: 400 });
    }

    const restoredSections: string[] = [];

    if (Array.isArray(data.products)) {
      writeDataJson("products.json", data.products);
      restoredSections.push(`products (${data.products.length})`);
    }
    if (Array.isArray(data.categories)) {
      writeDataJson("categories.json", data.categories);
      restoredSections.push(`categories (${data.categories.length})`);
    }
    if (Array.isArray(data.orders)) {
      writeDataJson("orders.json", data.orders);
      restoredSections.push(`orders (${data.orders.length})`);
    }
    if (Array.isArray(data.paymentMethods)) {
      writeDataJson("payment_methods.json", data.paymentMethods);
      restoredSections.push(`paymentMethods (${data.paymentMethods.length})`);
    }
    if (Array.isArray(data.coupons)) {
      writeDataJson("coupons.json", data.coupons);
      restoredSections.push(`coupons (${data.coupons.length})`);
    }
    if (data.homepageSections) {
      saveHomepageSectionsConfig(data.homepageSections);
      restoredSections.push("homepageSections");
    }
    if (data.announcements) {
      await saveServerAnnouncements(data.announcements);
      restoredSections.push("announcements");
    }
    if (data.storeSettings) {
      await saveServerStoreSettings(data.storeSettings);
      restoredSections.push("storeSettings");
    }

    if (restoredSections.length === 0) {
      return NextResponse.json(
        { success: false, error: "Backup file contained no recognizable data collections." },
        { status: 400 }
      );
    }

    await recordAdminAuditLog({
      actorEmail: auth.email,
      action: "RESTORE_BACKUP",
      entityType: "backup",
      summary: `Restored backup collections: ${restoredSections.join(", ")}`,
    });

    return NextResponse.json({
      success: true,
      restored: restoredSections,
      restoredAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("POST /api/backup error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to restore backup snapshot" },
      { status: 500 }
    );
  }
}
