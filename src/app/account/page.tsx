"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Package,
  MapPin,
  Phone,
  LogOut,
  ArrowRight,
  Clock,
  MessageCircle,
  Shield,
  KeyRound,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Receipt,
  Heart,
  ChevronRight,
  Eye,
  X,
  Truck,
  CreditCard,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Order, OrderStatus } from "@/types";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";

export default function AccountPage() {
  const router = useRouter();
  const {
    user,
    isAdmin,
    isLoading: authLoading,
    logout,
    updateProfile,
    changePassword,
    addresses,
    addAddress,
    updateAddress,
    deleteAddress,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<"overview" | "orders" | "addresses" | "profile">("overview");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Profile Edit State
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editWhatsapp, setEditWhatsapp] = useState("");
  const [profileMsg, setProfileMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Address Form State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrRecipient, setAddrRecipient] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrLine, setAddrLine] = useState("");
  const [addrCity, setAddrCity] = useState("Karachi");
  const [addrDefault, setAddrDefault] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  // Sync profile form when user loads
  useEffect(() => {
    if (user) {
      setEditName(user.fullName || "");
      setEditPhone(user.phone || "");
      setEditWhatsapp(user.whatsapp || "");
    }
  }, [user]);

  // Fetch customer orders from protected /api/auth/orders
  useEffect(() => {
    if (!authLoading && user) {
      setLoadingOrders(true);
      fetch("/api/auth/orders")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.orders)) {
            setOrders(data.orders);
          } else {
            setOrders([]);
          }
        })
        .catch(() => setOrders([]))
        .finally(() => setLoadingOrders(false));
    } else if (!authLoading && !user) {
      setLoadingOrders(false);
    }
  }, [user, authLoading]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);

    const res = await updateProfile({
      fullName: editName,
      phone: editPhone,
      whatsapp: editWhatsapp,
    });

    setSavingProfile(false);
    if (res.success) {
      setProfileMsg({ text: "Profile updated successfully!" });
    } else {
      setProfileMsg({ text: res.message || "Failed to update profile", error: true });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 6) {
      setPasswordMsg({ text: "New password must be at least 6 characters.", error: true });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ text: "Passwords do not match.", error: true });
      return;
    }

    setSavingPassword(true);
    const res = await changePassword(currentPassword, newPassword);
    setSavingPassword(false);

    if (res.success) {
      setPasswordMsg({ text: "Password changed successfully!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } else {
      setPasswordMsg({ text: res.message || "Failed to change password.", error: true });
    }
  };

  const handleOpenAddressModal = (addr?: typeof addresses[0]) => {
    if (addr) {
      setEditingAddressId(addr.id);
      setAddrRecipient(addr.recipientName);
      setAddrPhone(addr.phone);
      setAddrLine(addr.addressLine);
      setAddrCity(addr.city);
      setAddrDefault(addr.isDefault);
    } else {
      setEditingAddressId(null);
      setAddrRecipient(user?.fullName || "");
      setAddrPhone(user?.phone || "");
      setAddrLine("");
      setAddrCity("Karachi");
      setAddrDefault(addresses.length === 0);
    }
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddress(true);

    if (editingAddressId) {
      await updateAddress(editingAddressId, {
        recipientName: addrRecipient,
        phone: addrPhone,
        addressLine: addrLine,
        city: addrCity,
        isDefault: addrDefault,
      });
    } else {
      await addAddress({
        recipientName: addrRecipient,
        phone: addrPhone,
        addressLine: addrLine,
        city: addrCity,
        isDefault: addrDefault,
      });
    }

    setSavingAddress(false);
    setShowAddressModal(false);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-950/60 border-emerald-500/50 text-emerald-400";
      case "Shipped":
        return "bg-blue-950/60 border-blue-500/50 text-blue-400";
      case "Processing":
      case "Confirmed":
      case "Packed":
        return "bg-amber-950/60 border-amber-500/50 text-amber-400";
      case "Payment Verification Pending":
        return "bg-purple-950/60 border-purple-500/50 text-purple-400";
      case "Cancelled":
      case "Returned":
        return "bg-rose-950/60 border-rose-500/50 text-rose-400";
      default:
        return "bg-white/10 border-white/20 text-brand-ivory/80";
    }
  };

  // If user is not logged in after auth finishes loading
  if (!authLoading && !user) {
    return (
      <div className="bg-[#07070a] min-h-screen py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#0e0e14] border border-brand-gold/30 rounded-3xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 bg-brand-gold/10 border border-brand-gold/30 rounded-full flex items-center justify-center mx-auto text-brand-gold">
            <User className="w-8 h-8" />
          </div>
          <h2 className="font-serif font-bold text-2xl text-brand-gold">CUSTOMER PORTAL</h2>
          <p className="text-xs text-brand-ivory/70 leading-relaxed">
            Please sign in to view your orders, manage saved delivery addresses, and track shipments in real time.
          </p>
          <div className="space-y-3 pt-2">
            <Link
              href="/auth/login"
              className="w-full bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3.5 rounded-xl font-serif font-bold text-xs uppercase tracking-widest transition-all block shadow-gold"
            >
              Sign In to Account
            </Link>
            <Link
              href="/auth/register"
              className="w-full bg-white/5 hover:bg-brand-gold/10 border border-brand-gold/30 text-brand-gold py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-widest transition-all block"
            >
              Create New Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#07070a] min-h-screen py-10 text-brand-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Greeting Banner */}
        <div className="bg-gradient-to-r from-[#12121c] via-[#0d0d14] to-[#12121c] border border-brand-gold/30 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-2xl relative overflow-hidden">
          <div className="space-y-1 relative z-10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold bg-brand-gold/10 px-2.5 py-0.5 rounded-full border border-brand-gold/30">
                Fragrance Connoisseur
              </span>
              {isAdmin && (
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-black bg-brand-gold px-2.5 py-0.5 rounded-full">
                  Admin Verified
                </span>
              )}
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-brand-gold">
              Welcome, {user?.fullName || "Valued Customer"}
            </h1>
            <p className="text-xs text-brand-ivory/60">
              {user?.email} • Member of Sajid Hassan Fragrance & Skin Care
            </p>
          </div>

          <div className="flex items-center gap-3 relative z-10">
            {isAdmin && (
              <Link
                href="/admin"
                className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-4 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-gold"
              >
                <Shield className="w-4 h-4" /> Admin Panel
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="text-xs font-bold uppercase tracking-wider text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/30 px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-brand-gold/20 pb-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "overview"
                ? "bg-brand-gold text-brand-black shadow-gold"
                : "text-brand-ivory/70 hover:text-brand-gold hover:bg-white/5"
            }`}
          >
            <User className="w-4 h-4" /> Overview
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "orders"
                ? "bg-brand-gold text-brand-black shadow-gold"
                : "text-brand-ivory/70 hover:text-brand-gold hover:bg-white/5"
            }`}
          >
            <Package className="w-4 h-4" /> My Orders ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab("addresses")}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "addresses"
                ? "bg-brand-gold text-brand-black shadow-gold"
                : "text-brand-ivory/70 hover:text-brand-gold hover:bg-white/5"
            }`}
          >
            <MapPin className="w-4 h-4" /> Saved Addresses ({addresses.length})
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
              activeTab === "profile"
                ? "bg-brand-gold text-brand-black shadow-gold"
                : "text-brand-ivory/70 hover:text-brand-gold hover:bg-white/5"
            }`}
          >
            <KeyRound className="w-4 h-4" /> Profile & Security
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-fadeIn">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-5 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-brand-ivory/60 font-bold block">
                  Total Orders
                </span>
                <span className="font-serif font-bold text-3xl text-brand-gold">{orders.length}</span>
                <p className="text-[11px] text-brand-ivory/50">Lifetime orders placed</p>
              </div>

              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-5 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-brand-ivory/60 font-bold block">
                  Saved Addresses
                </span>
                <span className="font-serif font-bold text-3xl text-brand-gold">{addresses.length}</span>
                <p className="text-[11px] text-brand-ivory/50">For quick checkout</p>
              </div>

              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-5 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-brand-ivory/60 font-bold block">
                  Active Deliveries
                </span>
                <span className="font-serif font-bold text-3xl text-brand-gold">
                  {orders.filter((o) => ["Shipped", "Processing", "Packed"].includes(o.orderStatus)).length}
                </span>
                <p className="text-[11px] text-brand-ivory/50">En route to your door</p>
              </div>

              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-5 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-brand-ivory/60 font-bold block">
                  Store Concierge
                </span>
                <a
                  href={createWhatsAppChatUrl("Hello Sajid Hassan team! I need assistance with my customer account.")}
                  target="_blank"
                  rel="noreferrer"
                  className="font-serif font-bold text-sm text-emerald-400 hover:underline flex items-center gap-1.5 pt-1"
                >
                  <MessageCircle className="w-4 h-4" /> 0321-2378401
                </a>
                <p className="text-[11px] text-brand-ivory/50">Ocean Mall, Clifton, Karachi</p>
              </div>
            </div>

            {/* Recent Order Preview */}
            <div className="bg-[#0e0e14] border border-brand-gold/25 rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-lg text-brand-gold">Most Recent Order</h3>
                  <p className="text-xs text-brand-ivory/60">Track your latest order shipment</p>
                </div>
                <button
                  onClick={() => setActiveTab("orders")}
                  className="text-xs font-bold text-brand-gold hover:text-brand-gold-light flex items-center gap-1"
                >
                  View All Orders <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {loadingOrders ? (
                <div className="py-8 text-center text-xs text-brand-ivory/50">Loading orders...</div>
              ) : orders.length > 0 ? (
                <div className="border border-brand-gold/20 rounded-2xl p-5 bg-[#12121a] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-brand-gold">
                        #{orders[0].orderNumber}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(orders[0].orderStatus)}`}>
                        {orders[0].orderStatus}
                      </span>
                    </div>
                    <p className="text-xs text-brand-ivory/70">
                      {new Date(orders[0].createdAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })} • {orders[0].items.length} item(s) • Total: {formatPrice(orders[0].totalAmount)}
                    </p>
                    <p className="text-[11px] text-brand-ivory/50">
                      Payment: {orders[0].paymentMethod}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedOrder(orders[0])}
                      className="px-4 py-2 bg-brand-gold/10 hover:bg-brand-gold/20 border border-brand-gold/40 text-brand-gold rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Order Details
                    </button>
                    {orders[0].courierInfo?.trackingUrl && (
                      <a
                        href={orders[0].courierInfo.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 bg-blue-950/40 hover:bg-blue-900/60 border border-blue-500/40 text-blue-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                      >
                        <Truck className="w-3.5 h-3.5" /> Track Courier
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center space-y-3">
                  <Package className="w-8 h-8 text-brand-gold/40 mx-auto" />
                  <p className="text-xs text-brand-ivory/60">You have not placed any orders yet.</p>
                  <Link
                    href="/categories/imported-perfumes"
                    className="inline-block bg-brand-gold text-brand-black px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-brand-gold-light"
                  >
                    Explore Fragrances
                  </Link>
                </div>
              )}
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-6 space-y-3">
                <h4 className="font-serif font-bold text-sm text-brand-gold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-gold" /> Default Shipping Address
                </h4>
                {addresses.length > 0 ? (
                  <div className="text-xs text-brand-ivory/80 space-y-1">
                    <p className="font-bold text-brand-ivory">
                      {addresses.find((a) => a.isDefault)?.recipientName || addresses[0].recipientName}
                    </p>
                    <p>{addresses.find((a) => a.isDefault)?.addressLine || addresses[0].addressLine}</p>
                    <p>{addresses.find((a) => a.isDefault)?.city || addresses[0].city} • {addresses.find((a) => a.isDefault)?.phone || addresses[0].phone}</p>
                  </div>
                ) : (
                  <p className="text-xs text-brand-ivory/50">No saved address yet.</p>
                )}
                <button
                  onClick={() => setActiveTab("addresses")}
                  className="text-xs font-bold text-brand-gold hover:underline pt-1 block"
                >
                  Manage Address Book →
                </button>
              </div>

              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-6 space-y-3">
                <h4 className="font-serif font-bold text-sm text-brand-gold flex items-center gap-2">
                  <Heart className="w-4 h-4 text-brand-gold" /> Fragrance Wishlist
                </h4>
                <p className="text-xs text-brand-ivory/70 leading-relaxed">
                  Saved your favorite luxury French & Arabic fragrances for upcoming occasions.
                </p>
                <Link
                  href="/wishlist"
                  className="text-xs font-bold text-brand-gold hover:underline pt-1 inline-block"
                >
                  View My Wishlist →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MY ORDERS */}
        {activeTab === "orders" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-xl text-brand-gold">Order History</h3>
                <p className="text-xs text-brand-ivory/60">
                  Showing {orders.length} order(s) associated with your profile
                </p>
              </div>
            </div>

            {loadingOrders ? (
              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-2xl p-12 text-center text-xs text-brand-ivory/50">
                Retrieving your order records...
              </div>
            ) : orders.length > 0 ? (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[#0e0e14] border border-brand-gold/20 hover:border-brand-gold/50 rounded-2xl p-5 sm:p-6 transition-all space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-gold/15 pb-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-base text-brand-gold">
                            #{order.orderNumber}
                          </span>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge(order.orderStatus)}`}>
                            {order.orderStatus}
                          </span>
                        </div>
                        <p className="text-xs text-brand-ivory/60">
                          Placed on{" "}
                          {new Date(order.createdAt).toLocaleDateString("en-PK", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="px-4 py-2 bg-brand-gold text-brand-black hover:bg-brand-gold-light rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-gold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Details
                        </button>
                        {order.courierInfo?.trackingUrl && (
                          <a
                            href={order.courierInfo.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2 bg-blue-950/50 hover:bg-blue-900/60 border border-blue-500/40 text-blue-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                          >
                            <Truck className="w-3.5 h-3.5" /> Track ({order.courierInfo.company})
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Items snippet */}
                    <div className="space-y-2">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 bg-white/5 rounded-full flex items-center justify-center text-[10px] text-brand-gold">
                              {item.quantity}×
                            </span>
                            <span className="text-brand-ivory/90 font-medium">
                              {item.productName}
                              {item.variantDetails ? ` (${item.variantDetails})` : ""}
                            </span>
                          </div>
                          <span className="text-brand-gold font-mono">{formatPrice(item.totalPrice)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-brand-gold/10 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-brand-ivory/60 gap-2">
                      <div>
                        Delivery: {order.deliveryAddress}, {order.city}
                      </div>
                      <div className="font-bold text-sm text-brand-ivory">
                        Total: <span className="text-brand-gold font-mono">{formatPrice(order.totalAmount)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-3xl p-12 text-center space-y-4">
                <Package className="w-10 h-10 text-brand-gold/40 mx-auto" />
                <h4 className="font-serif font-bold text-lg text-brand-gold">No Orders Found</h4>
                <p className="text-xs text-brand-ivory/60 max-w-sm mx-auto">
                  When you make a purchase with this account, your invoice and live tracking details will appear here.
                </p>
                <Link
                  href="/categories/imported-perfumes"
                  className="inline-block bg-brand-gold text-brand-black px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-brand-gold-light shadow-gold"
                >
                  Start Shopping
                </Link>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SAVED ADDRESSES */}
        {activeTab === "addresses" && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-serif font-bold text-xl text-brand-gold">Saved Addresses</h3>
                <p className="text-xs text-brand-ivory/60">
                  Manage your delivery locations across Karachi and nationwide Pakistan
                </p>
              </div>
              <button
                onClick={() => handleOpenAddressModal()}
                className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-gold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add New Address
              </button>
            </div>

            {addresses.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`bg-[#0e0e14] border rounded-2xl p-5 space-y-3 relative transition-all ${
                      addr.isDefault ? "border-brand-gold bg-[#12121c]" : "border-brand-gold/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-brand-ivory">{addr.recipientName}</span>
                        {addr.isDefault && (
                          <span className="text-[10px] font-bold uppercase tracking-widest bg-brand-gold text-brand-black px-2 py-0.5 rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenAddressModal(addr)}
                          className="p-1.5 text-brand-ivory/60 hover:text-brand-gold transition-colors"
                          title="Edit Address"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteAddress(addr.id)}
                          className="p-1.5 text-rose-400/60 hover:text-rose-400 transition-colors"
                          title="Delete Address"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-brand-ivory/70 space-y-1">
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-brand-gold/60" /> {addr.phone}
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-brand-gold/60 mt-0.5 flex-shrink-0" />
                        <span>{addr.addressLine}, {addr.city}</span>
                      </p>
                    </div>

                    {!addr.isDefault && (
                      <button
                        onClick={() => updateAddress(addr.id, { isDefault: true })}
                        className="text-[11px] font-bold text-brand-gold hover:underline pt-2 block"
                      >
                        Set as Default Address
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-3xl p-12 text-center space-y-4">
                <MapPin className="w-10 h-10 text-brand-gold/40 mx-auto" />
                <h4 className="font-serif font-bold text-lg text-brand-gold">No Addresses Saved</h4>
                <p className="text-xs text-brand-ivory/60 max-w-sm mx-auto">
                  Add your primary delivery address so you can checkout in one click.
                </p>
                <button
                  onClick={() => handleOpenAddressModal()}
                  className="bg-brand-gold text-brand-black px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-brand-gold-light shadow-gold cursor-pointer"
                >
                  Add Your Address
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE & SECURITY */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">
            {/* Edit Profile Form */}
            <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-3xl p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="font-serif font-bold text-lg text-brand-gold">Personal Information</h3>
                <p className="text-xs text-brand-ivory/60">Update your account name and contact numbers</p>
              </div>

              {profileMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    profileMsg.error
                      ? "bg-rose-950/60 border border-rose-500/40 text-rose-300"
                      : "bg-emerald-950/60 border border-emerald-500/40 text-emerald-300"
                  }`}
                >
                  {profileMsg.error ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{profileMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    Account Email (Permanent)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ""}
                    className="w-full bg-[#151520]/50 border border-brand-gold/15 rounded-xl px-4 py-3 text-xs text-brand-ivory/50 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    Mobile Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    WhatsApp Number (For Order Updates)
                  </label>
                  <input
                    type="tel"
                    value={editWhatsapp}
                    onChange={(e) => setEditWhatsapp(e.target.value)}
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-6 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold disabled:opacity-50 cursor-pointer"
                >
                  {savingProfile ? "Saving..." : "Save Profile Details"}
                </button>
              </form>
            </div>

            {/* Change Password Form */}
            <div className="bg-[#0e0e14] border border-brand-gold/20 rounded-3xl p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="font-serif font-bold text-lg text-brand-gold">Security & Password</h3>
                <p className="text-xs text-brand-ivory/60">Change your password with server-side PBKDF2 hashing</p>
              </div>

              {passwordMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    passwordMsg.error
                      ? "bg-rose-950/60 border border-rose-500/40 text-rose-300"
                      : "bg-emerald-950/60 border border-emerald-500/40 text-emerald-300"
                  }`}
                >
                  {passwordMsg.error ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{passwordMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    New Password (min 6 characters)
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-6 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold disabled:opacity-50 cursor-pointer"
                >
                  {savingPassword ? "Updating Password..." : "Update Password"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ADDRESS MODAL */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e0e14] border border-brand-gold/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl relative">
            <button
              onClick={() => setShowAddressModal(false)}
              className="absolute right-5 top-5 text-brand-ivory/60 hover:text-brand-gold transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif font-bold text-xl text-brand-gold">
              {editingAddressId ? "Edit Delivery Address" : "Add New Delivery Address"}
            </h3>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                  Recipient Full Name
                </label>
                <input
                  type="text"
                  required
                  value={addrRecipient}
                  onChange={(e) => setAddrRecipient(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                  Street Address / Apartment / Area
                </label>
                <input
                  type="text"
                  required
                  value={addrLine}
                  onChange={(e) => setAddrLine(e.target.value)}
                  placeholder="House #, Street #, Sector/Block"
                  className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-brand-ivory/80 block mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="e.g. Karachi, Lahore, Islamabad"
                  className="w-full bg-[#151520] border border-brand-gold/20 rounded-xl px-4 py-3 text-xs text-brand-ivory focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="defaultAddress"
                  checked={addrDefault}
                  onChange={(e) => setAddrDefault(e.target.checked)}
                  className="accent-brand-gold rounded"
                />
                <label htmlFor="defaultAddress" className="text-xs text-brand-ivory/80 cursor-pointer">
                  Set as default delivery address
                </label>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="flex-1 bg-brand-gold hover:bg-brand-gold-light text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-gold disabled:opacity-50 cursor-pointer"
                >
                  {savingAddress ? "Saving..." : "Save Address"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="px-4 py-3 bg-white/5 hover:bg-white/10 text-brand-ivory rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0e0e14] border border-brand-gold/30 rounded-3xl p-6 sm:p-8 max-w-2xl w-full space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedOrder(null)}
              className="absolute right-5 top-5 text-brand-ivory/60 hover:text-brand-gold transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-brand-gold/20 pb-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold">
                Official Order Invoice Summary
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono font-bold text-xl text-brand-gold">
                  Order #{selectedOrder.orderNumber}
                </h3>
                <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${getStatusBadge(selectedOrder.orderStatus)}`}>
                  {selectedOrder.orderStatus}
                </span>
              </div>
              <p className="text-xs text-brand-ivory/60">
                Placed on {new Date(selectedOrder.createdAt).toLocaleDateString("en-PK", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>

            {/* Courier Info if dispatched */}
            {selectedOrder.courierInfo && (
              <div className="p-4 bg-blue-950/30 border border-blue-500/30 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-300 flex items-center gap-1.5">
                    <Truck className="w-4 h-4" /> Courier Tracking Information
                  </span>
                  <span className="font-bold text-brand-ivory">{selectedOrder.courierInfo.company}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-brand-ivory/80">
                  <span>Tracking Number: <strong className="font-mono text-brand-gold">{selectedOrder.courierInfo.trackingNumber}</strong></span>
                  {selectedOrder.courierInfo.trackingUrl && (
                    <a
                      href={selectedOrder.courierInfo.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-300 hover:underline flex items-center gap-1 font-bold"
                    >
                      Open Live Courier Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Itemized Products */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-gold">
                Purchased Fragrance Items
              </h4>
              <div className="border border-brand-gold/15 rounded-2xl divide-y divide-brand-gold/10 overflow-hidden bg-[#12121a]">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <p className="font-bold text-brand-ivory">{item.productName}</p>
                      {item.variantDetails && (
                        <p className="text-[11px] text-brand-ivory/60">{item.variantDetails}</p>
                      )}
                      <p className="text-[11px] text-brand-ivory/50">
                        {item.quantity} × {formatPrice(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-brand-gold">
                      {formatPrice(item.totalPrice)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment & Delivery Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-[#151520] border border-brand-gold/15 rounded-2xl space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold block">
                  Delivery Destination
                </span>
                <p className="font-bold text-brand-ivory">{selectedOrder.customerName}</p>
                <p className="text-brand-ivory/70">{selectedOrder.customerPhone}</p>
                <p className="text-brand-ivory/70">{selectedOrder.deliveryAddress}, {selectedOrder.city}</p>
              </div>

              <div className="p-4 bg-[#151520] border border-brand-gold/15 rounded-2xl space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold block">
                  Payment Method
                </span>
                <p className="font-bold text-brand-ivory">{selectedOrder.paymentMethod}</p>
                {selectedOrder.paymentDetails?.transactionId && (
                  <p className="text-brand-ivory/70 font-mono">
                    TXN ID: {selectedOrder.paymentDetails.transactionId}
                  </p>
                )}
                {selectedOrder.paymentDetails?.verificationStatus && (
                  <p className="text-[11px] text-brand-gold">
                    Verification: {selectedOrder.paymentDetails.verificationStatus}
                  </p>
                )}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-4 bg-[#151520] border border-brand-gold/20 rounded-2xl space-y-2 text-xs">
              <div className="flex justify-between text-brand-ivory/70">
                <span>Subtotal:</span>
                <span className="font-mono">{formatPrice(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-brand-ivory/70">
                <span>Shipping Fee:</span>
                <span className="font-mono">
                  {selectedOrder.shippingFee === 0 ? "FREE" : formatPrice(selectedOrder.shippingFee)}
                </span>
              </div>
              {Boolean(selectedOrder.discountAmount) && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ""}:</span>
                  <span className="font-mono">-{formatPrice(selectedOrder.discountAmount || 0)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-brand-gold/20 flex justify-between font-bold text-sm text-brand-ivory">
                <span>Grand Total:</span>
                <span className="text-brand-gold font-mono text-base">{formatPrice(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <a
                href={createWhatsAppChatUrl(`Hello Sajid Hassan team! I am inquiring about Order #${selectedOrder.orderNumber}.`)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" /> WhatsApp Support
              </a>
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 bg-brand-gold text-brand-black hover:bg-brand-gold-light rounded-xl text-xs font-bold uppercase tracking-wider"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
