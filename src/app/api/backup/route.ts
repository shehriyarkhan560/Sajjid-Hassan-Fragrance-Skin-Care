import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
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

// GET /api/backup - Export full database snapshot for Admin backup & recovery
export async function GET(request: NextRequest) {
  try {
    const auth = requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: 401 });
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
    ]);

    const categories = getHierarchicalCategories();

    const snapshot = {
      exportedAt: new Date().toISOString(),
      exportedBy: auth.email,
      supabaseConfigured: isSupabaseServerConfigured(),
      data: {
        products,
        customPerfumes,
        categories,
        customStudio: { oilOptions, bottles, sizes },
        giftBundles,
        testerSets,
        orders,
        paymentMethods,
        coupons,
      },
    };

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
