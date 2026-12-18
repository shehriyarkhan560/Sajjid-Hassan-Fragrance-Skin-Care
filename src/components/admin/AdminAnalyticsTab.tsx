"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  DollarSign,
  Package,
  Download,
  CreditCard,
  Banknote,
  Sparkles,
  Users,
  Layers,
  Tag,
  ShoppingBag,
  AlertTriangle,
  History,
} from "lucide-react";
import { AdminAuditLog, Order, Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

export function AdminAnalyticsTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categoriesCount, setCategoriesCount] = useState(0);
  const [brandsCount, setBrandsCount] = useState(0);
  const [customersCount, setCustomersCount] = useState(0);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [timeRange, setTimeRange] = useState<"ALL" | "TODAY" | "WEEK" | "MONTH" | "YEAR">("ALL");

  useEffect(() => {
    Promise.all([
      adminFetch("/api/orders").then((r) => r.json()).catch(() => ({})),
      fetch("/api/products", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/categories", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/homepage-sections", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      adminFetch("/api/customers").then((r) => r.json()).catch(() => ({})),
      adminFetch("/api/audit-logs?limit=12").then((r) => r.json()).catch(() => ({})),
    ]).then(([ordData, prodData, catData, secData, custData, logData]) => {
      if (ordData?.success && Array.isArray(ordData.orders)) setOrders(ordData.orders);
      if (prodData?.success && Array.isArray(prodData.products)) setProducts(prodData.products);
      if (catData?.success && Array.isArray(catData.categories)) setCategoriesCount(catData.categories.length);
      if (secData?.success && secData.config?.brands) setBrandsCount(secData.config.brands.length);
      if (custData?.success) setCustomersCount(Number(custData.totalCustomers || 0));
      if (logData?.success && Array.isArray(logData.logs)) setAuditLogs(logData.logs);
    });
  }, []);

  const now = new Date();
  const filteredOrders = orders.filter((o) => {
    if (timeRange === "ALL") return true;
    const orderDate = new Date(o.createdAt);
    if (timeRange === "TODAY") {
      return orderDate.toDateString() === now.toDateString();
    }
    if (timeRange === "WEEK") {
      return orderDate >= new Date(now.getTime() - 7 * 86400000);
    }
    if (timeRange === "MONTH") {
      return orderDate >= new Date(now.getTime() - 30 * 86400000);
    }
    if (timeRange === "YEAR") {
      return orderDate >= new Date(now.getTime() - 365 * 86400000);
    }
    return true;
  });

  const grossSales = filteredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const cancelledOrders = filteredOrders.filter((o) => o.orderStatus === "Cancelled");
  const returnedOrders = filteredOrders.filter((o) => o.orderStatus === "Returned");
  const cancelledAmount = cancelledOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const returnedAmount = returnedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const activeOrders = filteredOrders.filter(
    (o) => o.orderStatus !== "Cancelled" && o.orderStatus !== "Returned"
  );
  const netRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const codOrders = filteredOrders.filter((o) => o.paymentMethod.toLowerCase().includes("cash"));
  const codAmount = codOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const onlineOrders = filteredOrders.filter((o) => !o.paymentMethod.toLowerCase().includes("cash"));
  const onlineAmount = onlineOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const deliveredOrders = filteredOrders.filter((o) => o.orderStatus === "Delivered");
  const averageOrderValue = activeOrders.length > 0 ? Math.round(netRevenue / activeOrders.length) : 0;

  const activeProducts = products.filter((p) => p.isActive !== false);
  const lowStockProducts = activeProducts
    .filter((p) => Number(p.stockQuantity ?? 0) <= 5)
    .sort((a, b) => a.stockQuantity - b.stockQuantity);
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const productSalesMap: { [name: string]: { quantity: number; revenue: number } } = {};
  activeOrders.forEach((o) => {
    o.items.forEach((it) => {
      if (!productSalesMap[it.productName]) {
        productSalesMap[it.productName] = { quantity: 0, revenue: 0 };
      }
      productSalesMap[it.productName].quantity += it.quantity;
      productSalesMap[it.productName].revenue += it.totalPrice;
    });
  });

  const rankedProducts = Object.entries(productSalesMap)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.quantity - a.quantity);

  const exportAnalyticsReport = () => {
    const lines = [
      ["SAJID HASSAN FRAGRANCE & SKIN CARE - EXECUTIVE DASHBOARD REPORT"],
      [`Generated On: ${new Date().toLocaleString("en-PK")}`],
      [`Filter: ${timeRange}`],
      [""],
      ["METRIC", "VALUE"],
      ["Total Products", activeProducts.length],
      ["Total Categories", categoriesCount],
      ["Total Brands", brandsCount],
      ["Total Customers", customersCount],
      ["Total Orders Placed", filteredOrders.length],
      ["Active Completed/In-Progress Orders", activeOrders.length],
      ["Delivered Orders", deliveredOrders.length],
      ["Cancelled Orders", cancelledOrders.length],
      ["Returned Orders", returnedOrders.length],
      ["Gross Sales (PKR)", grossSales],
      ["Net Revenue (PKR)", netRevenue],
      ["Average Order Value (PKR)", averageOrderValue],
      ["COD Collections (PKR)", codAmount],
      ["Verified Online / Bank Transfers (PKR)", onlineAmount],
      ["Cancelled Order Volume (PKR)", cancelledAmount],
      [""],
      ["TOP SELLING FRAGRANCES & SKINCARE", "QUANTITY SOLD", "TOTAL REVENUE (PKR)"],
      ...rankedProducts.map((p) => [`"${p.name}"`, p.quantity, p.revenue]),
    ];

    const csvContent = "data:text/csv;charset=utf-8," + lines.map((l) => l.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Sajid_Hassan_Analytics_${timeRange}_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Executive Store Overview
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">
            Dashboard &amp; Sales Analytics
          </h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Live catalog, customer, inventory, financial metrics, and admin audit trail backed by server database storage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-brand-ivory-light p-1 rounded-xl border border-brand-beige text-xs font-semibold">
            {(["ALL", "TODAY", "WEEK", "MONTH", "YEAR"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  timeRange === r
                    ? "bg-brand-black text-brand-gold font-bold shadow-sm"
                    : "text-brand-espresso hover:text-brand-black"
                }`}
              >
                {r === "ALL" ? "All Time" : r}
              </button>
            ))}
          </div>

          <button
            onClick={exportAnalyticsReport}
            className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black text-xs font-serif font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 flex-shrink-0"
          >
            <Download className="w-4 h-4" /> Export Report (CSV)
          </button>
        </div>
      </div>

      {/* Store Entity Counts (Products, Categories, Brands, Orders, Customers) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-2xl bg-brand-black text-white border border-brand-gold/30 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-gold">
            <span>Total Products</span>
            <Package className="w-4 h-4" />
          </div>
          <div className="font-serif font-bold text-2xl">{activeProducts.length}</div>
          <p className="text-[11px] text-white/60">Active catalog items</p>
        </div>

        <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-espresso/70">
            <span>Categories</span>
            <Layers className="w-4 h-4 text-brand-gold-dark" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{categoriesCount}</div>
          <p className="text-[11px] text-brand-espresso/60">Main storefront circles</p>
        </div>

        <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-espresso/70">
            <span>Brands</span>
            <Tag className="w-4 h-4 text-brand-gold-dark" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{brandsCount}</div>
          <p className="text-[11px] text-brand-espresso/60">Managed houses</p>
        </div>

        <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-espresso/70">
            <span>Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-brand-gold-dark" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{orders.length}</div>
          <p className="text-[11px] text-brand-espresso/60">{filteredOrders.length} in range</p>
        </div>

        <div className="p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-espresso/70">
            <span>Customers</span>
            <Users className="w-4 h-4 text-brand-gold-dark" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{customersCount}</div>
          <p className="text-[11px] text-brand-espresso/60">Registered &amp; guest buyers</p>
        </div>
      </div>

      {/* Primary Revenue KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/60 space-y-2">
          <div className="flex items-center justify-between text-brand-espresso/60 text-[10px] font-bold uppercase tracking-wider">
            <span>Net Settled Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{formatPrice(netRevenue)}</div>
          <p className="text-[11px] text-emerald-700 font-semibold">Excludes cancellations &amp; returns</p>
        </div>

        <div className="p-5 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/60 space-y-2">
          <div className="flex items-center justify-between text-brand-espresso/60 text-[10px] font-bold uppercase tracking-wider">
            <span>Average Order Value</span>
            <TrendingUp className="w-4 h-4 text-brand-gold-dark" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{formatPrice(averageOrderValue)}</div>
          <p className="text-[11px] text-brand-espresso/60">Across {activeOrders.length} active orders</p>
        </div>

        <div className="p-5 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/60 space-y-2">
          <div className="flex items-center justify-between text-brand-espresso/60 text-[10px] font-bold uppercase tracking-wider">
            <span>COD Volume (Cash)</span>
            <Banknote className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-serif font-bold text-2xl text-amber-900">{formatPrice(codAmount)}</div>
          <p className="text-[11px] text-amber-700 font-semibold">{codOrders.length} Cash On Delivery orders</p>
        </div>

        <div className="p-5 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/60 space-y-2">
          <div className="flex items-center justify-between text-brand-espresso/60 text-[10px] font-bold uppercase tracking-wider">
            <span>Online / Bank Transfer</span>
            <CreditCard className="w-4 h-4 text-purple-600" />
          </div>
          <div className="font-serif font-bold text-2xl text-purple-900">{formatPrice(onlineAmount)}</div>
          <p className="text-[11px] text-purple-700 font-semibold">{onlineOrders.length} prepaid / verified orders</p>
        </div>
      </div>

      {/* Recent Orders & Low Stock Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/30 space-y-3">
          <h4 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-brand-gold-dark" /> Recent Orders
          </h4>
          {recentOrders.length === 0 ? (
            <p className="text-xs text-brand-espresso/60">No orders yet.</p>
          ) : (
            <div className="space-y-2">
              {recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-brand-beige/50 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-brand-black truncate">
                      #{o.orderNumber} — {o.customerName}
                    </p>
                    <p className="text-[11px] text-brand-espresso/60">
                      {o.city} • {o.orderStatus}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-brand-gold-dark flex-shrink-0">
                    {formatPrice(o.totalAmount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/30 space-y-3">
          <h4 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> Low-Stock Products ({lowStockProducts.length})
          </h4>
          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-emerald-700 font-semibold">
              All active products have healthy stock (&gt; 5 units).
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {lowStockProducts.slice(0, 8).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-brand-beige/50 text-xs"
                >
                  <span className="font-semibold text-brand-black truncate">{p.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[10px] flex-shrink-0 ${
                      p.stockQuantity === 0
                        ? "bg-rose-100 text-rose-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Product Ranking Table */}
      <div className="space-y-4 pt-4 border-t border-brand-beige/40">
        <h4 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brand-gold" /> Best-Selling Fragrances &amp; Collections
        </h4>

        {rankedProducts.length === 0 ? (
          <p className="text-xs text-brand-espresso/60 italic">No sales recorded yet for the selected period.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-brand-beige text-brand-espresso/60 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4 font-bold">Rank</th>
                  <th className="py-3 px-4 font-bold">Fragrance / Product Name</th>
                  <th className="py-3 px-4 font-bold text-center">Units Sold</th>
                  <th className="py-3 px-4 font-bold text-right">Revenue Generated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-beige/40">
                {rankedProducts.map((p, idx) => (
                  <tr key={p.name} className="hover:bg-brand-ivory-light/30">
                    <td className="py-3 px-4 font-bold text-brand-gold-dark">#{idx + 1}</td>
                    <td className="py-3 px-4 font-bold text-brand-black">{p.name}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-brand-espresso">
                      {p.quantity} Units
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-brand-gold-dark">
                      {formatPrice(p.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Activity Audit Logs */}
      <div className="space-y-3 pt-4 border-t border-brand-beige/40">
        <h4 className="font-serif font-bold text-base text-brand-black flex items-center gap-2">
          <History className="w-4 h-4 text-brand-gold-dark" /> Recent Admin Activity &amp; Audit Log
        </h4>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-brand-espresso/60 italic">
            Admin actions (product edits, order updates, announcement changes, backups) are logged here automatically.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-brand-ivory-light/60 border border-brand-beige/50 text-xs"
              >
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-brand-black text-brand-gold font-mono text-[10px] mr-2">
                    {log.action}
                  </span>
                  <span className="font-medium text-brand-black">{log.summary}</span>
                </div>
                <span className="text-[10px] text-brand-espresso/60 font-mono">
                  {log.actorEmail} • {new Date(log.createdAt).toLocaleString("en-PK")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
