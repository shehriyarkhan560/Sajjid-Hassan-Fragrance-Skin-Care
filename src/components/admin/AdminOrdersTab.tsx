"use client";

import React, { useState, useEffect } from "react";
import {
  Package,
  Search,
  Filter,
  Truck,
  MessageCircle,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  XCircle,
  Eye,
  FileText,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import { Order, OrderStatus, CourierCompany, CourierInfo } from "@/types";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

const ALL_STATUSES: OrderStatus[] = [
  "Pending",
  "Payment Verification Pending",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
];

const COURIER_COMPANIES: CourierCompany[] = [
  "TCS",
  "Leopards",
  "Trax",
  "PostEx",
  "Self-Delivery",
  "Other",
];

export function AdminOrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  // Modal update states
  const [editStatus, setEditStatus] = useState<OrderStatus>("Pending");
  const [editCourierCompany, setEditCourierCompany] = useState<CourierCompany>("TCS");
  const [editTrackingNumber, setEditTrackingNumber] = useState("");
  const [editTrackingUrl, setEditTrackingUrl] = useState("");
  const [editNote, setEditNote] = useState("");

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const res = await adminFetch("/api/orders");
      const data = await res.json();
      if (data.success && data.orders) {
        setOrders(data.orders);
      }
    } catch (e) {
      console.error("Fetch orders error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const openOrderModal = (ord: Order) => {
    setSelectedOrder(ord);
    setEditStatus(ord.orderStatus);
    setEditCourierCompany(ord.courierInfo?.company || "TCS");
    setEditTrackingNumber(ord.courierInfo?.trackingNumber || "");
    setEditTrackingUrl(ord.courierInfo?.trackingUrl || "");
    setEditNote("");
  };

  const generateCourierTrackingUrl = (company: CourierCompany, trackingNum: string) => {
    if (!trackingNum) return "";
    switch (company) {
      case "TCS":
        return `https://www.tcsexpress.com/tracking?consignment=${trackingNum}`;
      case "Leopards":
        return `https://www.leopardscourier.com/tracking?track=${trackingNum}`;
      case "Trax":
        return `https://trax.pk/tracking?tracking_number=${trackingNum}`;
      case "PostEx":
        return `https://postex.pk/tracking?tracking_number=${trackingNum}`;
      default:
        return "";
    }
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const courierInfo: CourierInfo | undefined = editTrackingNumber
      ? {
          company: editCourierCompany,
          trackingNumber: editTrackingNumber.trim(),
          trackingUrl: editTrackingUrl.trim() || generateCourierTrackingUrl(editCourierCompany, editTrackingNumber.trim()),
          dispatchDate: editStatus === "Shipped" ? new Date().toISOString() : undefined,
        }
      : undefined;

    try {
      const res = await adminFetch("/api/orders", {
        method: "PATCH",
        body: JSON.stringify({
          orderId: selectedOrder.id,
          orderStatus: editStatus,
          note: editNote || `Status updated to ${editStatus}`,
          updatedBy: "Store Administrator",
          courierInfo,
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? data.order : o)));
        setSelectedOrder(null);
        setSuccessMessage(`Order #${data.order.orderNumber} successfully updated!`);
        setTimeout(() => setSuccessMessage(""), 4000);
      }
    } catch (err) {
      console.error("Order update error:", err);
    }
  };

  const exportOrdersCSV = () => {
    const headers = [
      "Order Number",
      "Date",
      "Customer Name",
      "Phone",
      "City",
      "Address",
      "Status",
      "Payment Method",
      "Items Count",
      "Subtotal",
      "Shipping",
      "Total Amount",
      "Courier",
      "Tracking Number",
    ];

    const rows = filteredOrders.map((o) => [
      `"${o.orderNumber}"`,
      `"${new Date(o.createdAt).toLocaleDateString()}"`,
      `"${o.customerName.replace(/"/g, '""')}"`,
      `"${o.customerPhone}"`,
      `"${o.city}"`,
      `"${o.deliveryAddress.replace(/"/g, '""')}"`,
      `"${o.orderStatus}"`,
      `"${o.paymentMethod}"`,
      o.items.length,
      o.subtotal,
      o.shippingFee,
      o.totalAmount,
      `"${o.courierInfo?.company || ""}"`,
      `"${o.courierInfo?.trackingNumber || ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Sajid_Hassan_Orders_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === "ALL" || o.orderStatus === statusFilter;
    const matchesPayment =
      paymentFilter === "ALL" || o.paymentMethod.toLowerCase().includes(paymentFilter.toLowerCase());
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q) ||
      o.city.toLowerCase().includes(q) ||
      (o.courierInfo?.trackingNumber && o.courierInfo.trackingNumber.toLowerCase().includes(q));

    return matchesStatus && matchesPayment && matchesSearch;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-50 text-emerald-800 border-emerald-300";
      case "Shipped":
        return "bg-blue-50 text-blue-800 border-blue-300";
      case "Processing":
      case "Packed":
        return "bg-indigo-50 text-indigo-800 border-indigo-300";
      case "Confirmed":
        return "bg-teal-50 text-teal-800 border-teal-300";
      case "Payment Verification Pending":
        return "bg-purple-50 text-purple-800 border-purple-300";
      case "Cancelled":
      case "Returned":
        return "bg-rose-50 text-rose-800 border-rose-300";
      default:
        return "bg-amber-50 text-amber-800 border-amber-300";
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Phase 3: Order Management System
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Complete Order Fulfillment</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Manage the full Pakistani e-commerce order lifecycle: Pending → Verification → Confirmed → Packed → Shipped → Delivered / Returned.
          </p>
        </div>

        <button
          onClick={exportOrdersCSV}
          className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black text-xs font-serif font-bold uppercase tracking-wider px-5 py-3 rounded-xl transition-all shadow-md flex items-center gap-2 flex-shrink-0"
        >
          <Download className="w-4 h-4" /> Export Orders (CSV)
        </button>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 bg-brand-ivory-light/40 p-4 rounded-2xl border border-brand-beige/40 text-xs">
        <div className="sm:col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-brand-espresso/50" />
          <input
            type="text"
            placeholder="Search by Order #, Customer Name, Phone, City, Tracking #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-brand-beige rounded-xl px-3 py-2 focus:outline-none focus:border-brand-gold"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-white border border-brand-beige rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-brand-gold"
          >
            <option value="ALL">All Statuses ({orders.length})</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="w-full bg-white border border-brand-beige rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-brand-gold"
          >
            <option value="ALL">All Payment Methods</option>
            <option value="Cash on Delivery">Cash on Delivery (COD)</option>
            <option value="EasyPaisa">EasyPaisa</option>
            <option value="JazzCash">JazzCash</option>
            <option value="Bank">Bank Transfer</option>
            <option value="Online">Online Gateway / Card</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">Loading orders...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60 bg-brand-ivory-light/20 rounded-2xl border border-dashed border-brand-beige">
            No orders match the selected filters.
          </div>
        ) : (
          filteredOrders.map((ord) => (
            <div
              key={ord.id}
              className="p-5 sm:p-6 rounded-2xl border border-brand-beige/60 bg-white hover:border-brand-gold/50 transition-all space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-beige/30 pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-serif font-bold text-lg text-brand-black">#{ord.orderNumber}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-3 py-1 rounded-full border ${getStatusBadge(
                      ord.orderStatus
                    )}`}
                  >
                    {ord.orderStatus}
                  </span>
                  {ord.paymentStatus && (
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${
                        ord.paymentStatus === "Paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      Payment: {ord.paymentStatus}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-brand-espresso/60">
                    {new Date(ord.createdAt).toLocaleString("en-PK")}
                  </span>
                  <button
                    onClick={() => openOrderModal(ord)}
                    className="px-4 py-1.5 rounded-xl bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5"
                  >
                    Manage / Update
                  </button>
                </div>
              </div>

              {/* Order Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-brand-espresso/80">
                {/* Customer Details */}
                <div className="space-y-1">
                  <h5 className="font-bold uppercase tracking-wider text-brand-black text-[10px]">
                    Customer & Destination:
                  </h5>
                  <p className="font-semibold text-brand-black text-sm">{ord.customerName}</p>
                  <p className="text-brand-espresso">Phone: {ord.customerPhone}</p>
                  {ord.customerEmail && <p className="text-brand-espresso/70">Email: {ord.customerEmail}</p>}
                  <p className="mt-1 font-medium text-brand-black">
                    {ord.deliveryAddress}, {ord.city}
                  </p>
                  {ord.orderNotes && (
                    <p className="italic text-brand-gold-dark mt-1">Note: &quot;{ord.orderNotes}&quot;</p>
                  )}

                  <a
                    href={createWhatsAppChatUrl(
                      `Assalam-o-Alaikum ${ord.customerName}! This is Sajid Hassan Fragrance regarding your Order #${ord.orderNumber}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold hover:underline pt-2"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Customer
                  </a>
                </div>

                {/* Items Summary */}
                <div className="space-y-1.5">
                  <h5 className="font-bold uppercase tracking-wider text-brand-black text-[10px]">
                    Items ({ord.items.length}):
                  </h5>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {ord.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-brand-ivory-light/40 border border-brand-beige/40 flex justify-between items-start gap-2 text-[11px]"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-bold text-brand-black">{it.productName}</p>
                          {it.customPerfumeDetails && (
                            <div className="text-[10px] text-brand-espresso/80 bg-white/80 p-2 rounded-lg border border-brand-gold/30 space-y-0.5">
                              <p className="font-bold text-brand-gold-dark">
                                Collection: {it.customPerfumeDetails.fragranceType}
                                {it.customPerfumeDetails.perfumeReferenceNumber
                                  ? ` • Ref: ${it.customPerfumeDetails.perfumeReferenceNumber}`
                                  : ""}
                              </p>
                              {it.customPerfumeDetails.basePerfumeName && (
                                <div className="flex items-center gap-2">
                                  {it.customPerfumeDetails.basePerfumeImage && (
                                    <img
                                      src={it.customPerfumeDetails.basePerfumeImage}
                                      alt={it.customPerfumeDetails.basePerfumeName}
                                      className="w-6 h-6 rounded object-cover border border-brand-beige"
                                    />
                                  )}
                                  <span>
                                    Perfume: <strong>{it.customPerfumeDetails.basePerfumeName}</strong>
                                  </span>
                                </div>
                              )}
                              {it.customPerfumeDetails.topNotes && it.customPerfumeDetails.topNotes.length > 0 && (
                                <p>Top Notes: {it.customPerfumeDetails.topNotes.join(", ")}</p>
                              )}
                              {it.customPerfumeDetails.middleNotes && it.customPerfumeDetails.middleNotes.length > 0 && (
                                <p>Middle Notes: {it.customPerfumeDetails.middleNotes.join(", ")}</p>
                              )}
                              {it.customPerfumeDetails.baseNotes && it.customPerfumeDetails.baseNotes.length > 0 && (
                                <p>Base Notes: {it.customPerfumeDetails.baseNotes.join(", ")}</p>
                              )}
                              {it.customPerfumeDetails.productType && (
                                <p>Product Type: {it.customPerfumeDetails.productType}</p>
                              )}
                              <p>
                                Oil: <strong>{it.customPerfumeDetails.oilQuantityLabel || it.customPerfumeDetails.oilConcentration}</strong>
                              </p>
                              <div className="flex items-center gap-2">
                                {it.customPerfumeDetails.bottleImage && (
                                  <img
                                    src={it.customPerfumeDetails.bottleImage}
                                    alt={it.customPerfumeDetails.bottleName || "Bottle"}
                                    className="w-6 h-6 rounded object-cover border border-brand-beige"
                                  />
                                )}
                                <span>
                                  Bottle: <strong>{it.customPerfumeDetails.bottleName || "Standard Bottle"}</strong>
                                  {it.customPerfumeDetails.bottleCapacityMl
                                    ? ` (${it.customPerfumeDetails.bottleCapacityMl} ML Cap.)`
                                    : ""}
                                </span>
                              </div>
                              <p>
                                Final Size: <strong>{it.customPerfumeDetails.bottleSize}</strong>
                              </p>
                              {it.customPerfumeDetails.priceBreakdown && (
                                <p className="text-[9px] text-brand-espresso/70 pt-0.5 border-t border-brand-beige/40">
                                  Breakdown: Perfume {formatPrice(it.customPerfumeDetails.priceBreakdown.basePerfumePrice)} + Oil{" "}
                                  {formatPrice(it.customPerfumeDetails.priceBreakdown.oilPrice)} + Size{" "}
                                  {formatPrice(it.customPerfumeDetails.priceBreakdown.sizePrice)} + Bottle{" "}
                                  {formatPrice(it.customPerfumeDetails.priceBreakdown.bottlePrice)}
                                </p>
                              )}
                            </div>
                          )}
                          {it.bundleDetails && (
                            <div className="text-[10px] text-brand-espresso/80 bg-white/80 p-2 rounded-lg border border-brand-gold/30 space-y-0.5">
                              <p className="font-bold text-brand-gold-dark">
                                Gift Bundle ({it.bundleDetails.category})
                              </p>
                              {it.bundleDetails.items?.map((bi, bIdx) => (
                                <p key={bIdx}>• {bi.quantity}× {bi.productName}</p>
                              ))}
                              {it.bundleDetails.giftPackagingInfo && (
                                <p className="italic">Box: {it.bundleDetails.giftPackagingInfo}</p>
                              )}
                              {it.bundleDetails.giftMessage && (
                                <p className="italic">Card: &quot;{it.bundleDetails.giftMessage}&quot;</p>
                              )}
                            </div>
                          )}
                          {it.testerSetDetails && (
                            <div className="text-[10px] text-brand-espresso/80 bg-white/80 p-2 rounded-lg border border-brand-gold/30 space-y-0.5">
                              <p className="font-bold text-brand-gold-dark">
                                Tester Set ({it.testerSetDetails.collection} • {it.testerSetDetails.totalTesters} Testers)
                              </p>
                              {it.testerSetDetails.items?.map((ti, tIdx) => (
                                <p key={tIdx}>• {ti.quantity}× {ti.productName} ({ti.sizeLabel})</p>
                              ))}
                            </div>
                          )}
                          <p className="text-[10px] text-brand-espresso/60">
                            Qty: {it.quantity} × {formatPrice(it.unitPrice)}
                          </p>
                        </div>
                        <span className="font-bold font-sans text-brand-black flex-shrink-0">
                          {formatPrice(it.totalPrice)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Logistics & Payment */}
                <div className="space-y-2 border-l border-brand-beige/40 pl-0 md:pl-4">
                  <h5 className="font-bold uppercase tracking-wider text-brand-black text-[10px]">
                    Logistics & Financials:
                  </h5>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>Payment Method:</span>
                      <strong className="text-brand-black">{ord.paymentMethod}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Fee:</span>
                      <span>{ord.shippingFee === 0 ? "FREE" : formatPrice(ord.shippingFee)}</span>
                    </div>
                    {ord.discountAmount && ord.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount ({ord.couponCode || "PROMO"}):</span>
                        <span>-{formatPrice(ord.discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold text-brand-black border-t border-brand-beige/40 pt-1">
                      <span>Total Amount:</span>
                      <span className="text-brand-gold-dark text-base">{formatPrice(ord.totalAmount)}</span>
                    </div>
                  </div>

                  {ord.courierInfo && (
                    <div className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige text-[11px] space-y-0.5 mt-2">
                      <div className="flex items-center justify-between font-bold text-brand-black">
                        <span>Courier: {ord.courierInfo.company}</span>
                        {ord.courierInfo.trackingUrl && (
                          <a
                            href={ord.courierInfo.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-700 hover:underline flex items-center gap-0.5"
                          >
                            Track <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="font-mono text-brand-gold-dark">
                        Tracking #: {ord.courierInfo.trackingNumber || "N/A"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Order Management Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setSelectedOrder(null)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div>
                  <h3 className="font-serif font-bold text-xl text-brand-black">
                    Manage Order #{selectedOrder.orderNumber}
                  </h3>
                  <p className="text-xs text-brand-espresso/70">
                    Customer: {selectedOrder.customerName} ({selectedOrder.customerPhone})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-8 h-8 rounded-full bg-brand-ivory-light flex items-center justify-center text-brand-espresso"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdateOrder} className="space-y-4 text-xs">
                {/* 1. Status Dropdown */}
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Update Order Status *</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-semibold text-xs focus:outline-none focus:border-brand-gold"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Courier Selection & Tracking */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-brand-beige/30">
                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-brand-black flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-brand-gold" /> Courier Company
                    </label>
                    <select
                      value={editCourierCompany}
                      onChange={(e) => {
                        const comp = e.target.value as CourierCompany;
                        setEditCourierCompany(comp);
                        if (editTrackingNumber) {
                          setEditTrackingUrl(generateCourierTrackingUrl(comp, editTrackingNumber));
                        }
                      }}
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                    >
                      {COURIER_COMPANIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Courier Tracking Number
                    </label>
                    <input
                      type="text"
                      value={editTrackingNumber}
                      onChange={(e) => {
                        const num = e.target.value;
                        setEditTrackingNumber(num);
                        setEditTrackingUrl(generateCourierTrackingUrl(editCourierCompany, num));
                      }}
                      placeholder="e.g. 7192841920 or CN102938"
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold uppercase tracking-wider text-brand-black">
                      Tracking Link / URL (Auto-Generated for Pakistan couriers)
                    </label>
                    <input
                      type="url"
                      value={editTrackingUrl}
                      onChange={(e) => setEditTrackingUrl(e.target.value)}
                      placeholder="https://tcsexpress.com/tracking?consignment=..."
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                    />
                  </div>
                </div>

                {/* 3. Internal Note */}
                <div className="space-y-1 pt-2 border-t border-brand-beige/30">
                  <label className="font-bold uppercase tracking-wider text-brand-black">
                    Internal Note / Reason for Status Change
                  </label>
                  <textarea
                    rows={2}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="e.g. Packed at Ocean Mall shop; handed over to TCS rider."
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Submit Actions */}
                <div className="pt-4 border-t border-brand-beige/40 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-6 py-2.5 rounded-xl border border-brand-beige font-semibold hover:bg-brand-ivory-light"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-8 py-2.5 rounded-xl font-serif font-bold uppercase tracking-wider transition-all shadow-md"
                  >
                    Save & Update Order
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
