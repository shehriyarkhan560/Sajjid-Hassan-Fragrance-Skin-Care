import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireAdminFromRequest } from "@/lib/auth-server";
import { getServerOrders } from "@/lib/server-store";
import { createServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdminFromRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ success: false, error: auth.error }, { status: auth.status || 401 });
    }

    const orders = await getServerOrders();
    const customerMap = new Map<
      string,
      {
        id: string;
        fullName: string;
        email?: string;
        phone?: string;
        city?: string;
        ordersCount: number;
        totalSpent: number;
        lastOrderAt?: string;
      }
    >();

    // 1. Registered profiles
    if (isSupabaseServerConfigured()) {
      try {
        const supabase = createServerClient();
        const { data } = await supabase
          .from("profiles")
          .select("id, full_name, phone, role, created_at")
          .eq("role", "customer");

        if (Array.isArray(data)) {
          for (const row of data) {
            customerMap.set(row.id, {
              id: row.id,
              fullName: row.full_name || "Customer",
              phone: row.phone || undefined,
              ordersCount: 0,
              totalSpent: 0,
            });
          }
        }
      } catch (e) {
        console.warn("Supabase profiles read warning:", e);
      }
    } else {
      const usersFile = path.join(process.cwd(), "data", "users.json");
      if (fs.existsSync(usersFile)) {
        try {
          const users = JSON.parse(fs.readFileSync(usersFile, "utf-8"));
          if (Array.isArray(users)) {
            for (const u of users) {
              if (u.role === "admin") continue;
              const key = (u.phone || u.email || u.id).toLowerCase();
              customerMap.set(key, {
                id: u.id,
                fullName: u.fullName,
                email: u.email,
                phone: u.phone,
                ordersCount: 0,
                totalSpent: 0,
              });
            }
          }
        } catch {}
      }
    }

    // 2. Aggregate customer order activity (registered + guest checkouts by phone)
    for (const o of orders) {
      const cleanPhone = (o.customerPhone || "").replace(/\D/g, "");
      const key =
        o.customerId && customerMap.has(o.customerId)
          ? o.customerId
          : cleanPhone || (o.customerEmail || o.id).toLowerCase();

      const existing = customerMap.get(key) || {
        id: o.customerId || `guest-${cleanPhone || o.id}`,
        fullName: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        city: o.city,
        ordersCount: 0,
        totalSpent: 0,
      };
      existing.ordersCount += 1;
      if (o.orderStatus !== "Cancelled" && o.orderStatus !== "Returned") {
        existing.totalSpent += Number(o.totalAmount || 0);
      }
      if (!existing.lastOrderAt || o.createdAt > existing.lastOrderAt) {
        existing.lastOrderAt = o.createdAt;
        existing.city = existing.city || o.city;
      }
      customerMap.set(key, existing);
    }

    const customers = Array.from(customerMap.values()).sort(
      (a, b) => b.totalSpent - a.totalSpent
    );

    return NextResponse.json({
      success: true,
      totalCustomers: customers.length,
      customers,
    });
  } catch (err: any) {
    console.error("GET /api/customers error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load customers" },
      { status: 500 }
    );
  }
}
