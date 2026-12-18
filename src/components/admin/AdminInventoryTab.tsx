"use client";

import React, { useState, useEffect } from "react";
import { Package, AlertTriangle, ArrowUpDown, Plus, RefreshCw, CheckCircle2, History, X } from "lucide-react";
import { Product, StockMovement } from "@/types";
import { getAllProducts, saveProduct, syncProductsFromServer } from "@/lib/store";
import { adminFetch } from "@/lib/admin-fetch";

export function AdminInventoryTab() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [outOfStockCount, setOutOfStockCount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockDelta, setStockDelta] = useState<number>(0);
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadInventory = async () => {
    try {
      const synced = await syncProductsFromServer(true);
      const all = synced.length > 0 ? synced : getAllProducts();
      setProducts(all);
      const low = all.filter((p) => p.stockQuantity <= 5 && p.stockQuantity > 0);
      const out = all.filter((p) => p.stockQuantity === 0);
      setLowStockCount(low.length);
      setOutOfStockCount(out.length);

      const res = await adminFetch("/api/inventory");
      const data = await res.json();
      if (data.success && data.movements) {
        setMovements(data.movements);
      }
    } catch (e) {
      console.error("Load inventory error:", e);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || stockDelta === 0) return;

    try {
      const res = await adminFetch("/api/inventory", {
        method: "POST",
        body: JSON.stringify({
          productId: selectedProduct.id,
          delta: stockDelta,
          changeType: stockDelta > 0 ? "restock" : "manual_adjustment",
          reason: adjustmentReason || (stockDelta > 0 ? "Boutique restock" : "Manual inventory adjustment"),
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Update local state and store
        const updatedProd = { ...selectedProduct, stockQuantity: data.newStock };
        saveProduct(updatedProd);
        loadInventory();
        setSelectedProduct(null);
        setStockDelta(0);
        setAdjustmentReason("");
        setSuccessMsg(`Stock for "${selectedProduct.name}" updated to ${data.newStock} units!`);
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    } catch (err) {
      console.error("Adjust stock error:", err);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Phase 6: Inventory Management
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Stock Levels & Movement Audit Trail</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Track available stock, receive low-stock alerts, restock items, and inspect automatic stock deductions on orders.
          </p>
        </div>

        <button
          onClick={loadInventory}
          className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige/60 text-xs font-bold uppercase tracking-wider text-brand-espresso hover:text-brand-gold-dark transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Inventory
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-brand-ivory-light/40 border border-brand-beige/60 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-espresso/60">Total Active SKUs</span>
          <p className="font-serif font-bold text-2xl text-brand-black">{products.length} Products</p>
          <p className="text-[11px] text-brand-espresso/60">Across all perfume & skincare lines</p>
        </div>

        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Low Stock Warning
          </span>
          <p className="font-serif font-bold text-2xl text-amber-900">{lowStockCount} Products</p>
          <p className="text-[11px] text-amber-700">Stock &le; 5 units remaining</p>
        </div>

        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-800">Out of Stock</span>
          <p className="font-serif font-bold text-2xl text-rose-900">{outOfStockCount} Products</p>
          <p className="text-[11px] text-rose-700">Requires urgent restock</p>
        </div>
      </div>

      {/* Products Stock Table */}
      <div className="space-y-4">
        <h4 className="font-serif font-bold text-lg text-brand-black">Live Stock Catalog</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-brand-beige text-brand-espresso/60 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4 font-bold">Product</th>
                <th className="py-3 px-4 font-bold">Category</th>
                <th className="py-3 px-4 font-bold">SKU</th>
                <th className="py-3 px-4 font-bold">Available Stock</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-beige/40">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-brand-ivory-light/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-brand-black">{p.name}</td>
                  <td className="py-3 px-4 text-brand-espresso/70">{p.category}</td>
                  <td className="py-3 px-4 font-mono text-brand-espresso/60">{p.sku || "N/A"}</td>
                  <td className="py-3 px-4 font-mono font-bold text-sm text-brand-black">
                    {p.stockQuantity} Units
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        p.stockQuantity === 0
                          ? "bg-rose-50 text-rose-800 border-rose-300"
                          : p.stockQuantity <= 5
                          ? "bg-amber-50 text-amber-800 border-amber-300"
                          : "bg-emerald-50 text-emerald-800 border-emerald-300"
                      }`}
                    >
                      {p.stockQuantity === 0 ? "Out of Stock" : p.stockQuantity <= 5 ? "Low Stock" : "In Stock"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedProduct(p);
                        setStockDelta(10);
                        setAdjustmentReason("Restock shipment from Grasse / Dubai");
                      }}
                      className="px-3 py-1.5 rounded-xl bg-brand-ivory-light border border-brand-beige font-semibold text-brand-espresso hover:text-brand-gold-dark hover:border-brand-gold/60 transition-all text-xs"
                    >
                      Adjust / Restock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement Audit Log */}
      <div className="space-y-4 pt-6 border-t border-brand-beige/40">
        <h4 className="font-serif font-bold text-lg text-brand-black flex items-center gap-2">
          <History className="w-5 h-5 text-brand-gold" /> Stock Movement History
        </h4>
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {movements.length === 0 ? (
            <p className="text-xs text-brand-espresso/60 italic">
              Stock movement events (sales deductions, cancellations restorations, and restocks) will record automatically here.
            </p>
          ) : (
            movements.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-brand-ivory-light/30 border border-brand-beige/40 flex justify-between items-center text-xs"
              >
                <div>
                  <span className="font-bold text-brand-black">{m.productName}</span>
                  <span className="text-brand-espresso/60 ml-2">({m.reason})</span>
                  <p className="text-[10px] text-brand-espresso/50">
                    {new Date(m.timestamp).toLocaleString("en-PK")}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`font-mono font-bold text-sm ${
                      m.quantityDelta > 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </span>
                  <p className="text-[10px] text-brand-espresso/60">
                    {m.previousStock} &rarr; {m.newStock}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setSelectedProduct(null)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 border border-brand-beige/60 space-y-4">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-3">
                <h4 className="font-serif font-bold text-lg text-brand-black">
                  Adjust Stock: {selectedProduct.name}
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="w-7 h-7 rounded-full bg-brand-ivory-light flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAdjustStock} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Current Stock: <span className="font-mono text-base">{selectedProduct.stockQuantity} Units</span>
                  </label>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mt-3 mb-1">
                    Stock Change (Delta) *
                  </label>
                  <p className="text-[11px] text-brand-espresso/60 mb-2">
                    Enter positive number to add stock (e.g. +20), or negative to reduce (e.g. -5).
                  </p>
                  <input
                    type="number"
                    required
                    value={stockDelta}
                    onChange={(e) => setStockDelta(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-sm font-bold focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Reason for Adjustment *
                  </label>
                  <input
                    type="text"
                    required
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    placeholder="e.g. New boutique shipment received or inventory audit"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-brand-beige/40">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="px-4 py-2 rounded-xl border border-brand-beige"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-brand-black text-brand-gold font-bold uppercase tracking-wider hover:bg-brand-gold hover:text-brand-black transition-all"
                  >
                    Save Stock
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
