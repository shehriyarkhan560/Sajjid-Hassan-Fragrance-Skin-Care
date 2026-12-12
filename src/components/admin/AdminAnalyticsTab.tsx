"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Package,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  Download,
  Calendar,
  CreditCard,
  Banknote,
  Sparkles,
} from "lucide-react";
import { Order } from "@/types";
import { formatPrice } from "@/lib/utils";

export function AdminAnalyticsTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [timeRange, setTimeRange] = useState<"ALL" | "TODAY" | "WEEK" | "MONTH" | "YEAR">("ALL");

  useEffect(() => {
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.orders) {
          setOrders(data.orders);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const now = new Date();
  const filteredOrders = orders.filter((o) => {
    if (timeRange === "ALL") return true;
    const orderDate = new Date(o.createdAt);
    if (timeRange === "TODAY") {
      return orderDate.toDateString() === now.toDateString();
    }
    if (timeRange === "WEEK") {
      const oneWeekAgo = new Date(now.getTime() - 7 * 86400000);
      return orderDate >= oneWeekAgo;
    }
    if (timeRange === "MONTH") {
      const oneMonthAgo = new Date(now.getTime() - 30 * 86400000);
      return orderDate >= oneMonthAgo;
    }
    if (timeRange === "YEAR") {
      const oneYearAgo = new Date(now.getTime() - 365 * 86400000);
      return orderDate >= oneYearAgo;
    }
    return true;
  });

  // Financial calculations
  const grossSales = filteredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const cancelledOrders = filteredOrders.filter((o) => o.orderStatus === "Cancelled");
  const returnedOrders = filteredOrders.filter((o) => o.orderStatus === "Returned");
  const cancelledAmount = cancelledOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const returnedAmount = returnedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const activeOrders = filteredOrders.filter((o) => o.orderStatus !== "Cancelled" && o.orderStatus !== "Returned");
  const netRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const codOrders = filteredOrders.filter((o) => o.paymentMethod.toLowerCase().includes("cash"));
  const codAmount = codOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const onlineOrders = filteredOrders.filter((o) => !o.paymentMethod.toLowerCase().includes("cash"));
  const onlineAmount = onlineOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const deliveredOrders = filteredOrders.filter((o) => o.orderStatus === "Delivered");
  const averageOrderValue = activeOrders.length > 0 ? Math.round(netRevenue / activeOrders.length) : 0;

  // Best selling products map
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
      ["SAJID HASSAN FRAGRANCE & SKIN CARE - BUSINESS ANALYTICS REPORT"],
      [`Generated On: ${new Date().toLocaleString("en-PK")}`],
      [`Filter: ${timeRange}`],
      [""],
      ["METRIC", "VALUE"],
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
    link.setAttribute("download", `Sajid_Hassan_Analytics_${timeRange}_${new Date().toISOString().split("T")[0]}.csv`);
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
            Phase 10: Advanced Sales Analytics
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Executive Business Analytics</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Accurate financial metrics derived directly from actual database orders — distinguishing gross sales, COD settlements, verified online prepayments, and return loss.
          </p>
        </div>

        <div className="flex items-center gap-3">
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

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/60 space-y-2">
          <div className="flex items-center justify-between text-brand-espresso/60 text-[10px] font-bold uppercase tracking-wider">
            <span>Net Settled Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif font-bold text-2xl text-brand-black">{formatPrice(netRevenue)}</div>
          <p className="text-[11px] text-emerald-700 font-semibold">Excludes cancellations & returns</p>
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

      {/* Secondary Status Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Delivered Successfully</span>
          <p className="font-bold text-lg text-emerald-900 mt-1">{deliveredOrders.length} Orders</p>
        </div>

        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">Dispatched & In Transit</span>
          <p className="font-bold text-lg text-blue-900 mt-1">
            {filteredOrders.filter((o) => o.orderStatus === "Shipped").length} Orders
          </p>
        </div>

        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Processing / Packed</span>
          <p className="font-bold text-lg text-amber-900 mt-1">
            {filteredOrders.filter((o) => o.orderStatus === "Processing" || o.orderStatus === "Packed").length} Orders
          </p>
        </div>

        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">Cancellations / Returns</span>
          <p className="font-bold text-lg text-rose-900 mt-1">
            {cancelledOrders.length + returnedOrders.length} Orders ({formatPrice(cancelledAmount + returnedAmount)})
          </p>
        </div>
      </div>

      {/* Product Ranking Table */}
      <div className="space-y-4 pt-4 border-t border-brand-beige/40">
        <h4 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-brand-gold" /> Best-Selling Fragrances & Collections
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
    </div>
  );
}
