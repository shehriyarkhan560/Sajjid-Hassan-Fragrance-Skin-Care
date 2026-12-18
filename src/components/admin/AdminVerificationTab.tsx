"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Eye,
  FileText,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { formatPrice, createWhatsAppChatUrl } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

interface VerificationRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: string;
  paymentAmount: number;
  transactionId?: string;
  receiptUrl?: string;
  submissionDate: string;
  verificationStatus: "Unverified" | "Verified" | "Rejected" | "Receipt Requested";
  verifiedAt?: string;
  verifiedBy?: string;
  internalNotes?: string;
}

export function AdminVerificationTab() {
  const [records, setRecords] = useState<VerificationRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<VerificationRecord | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchRecords = async () => {
    try {
      setIsLoading(true);
      const res = await adminFetch("/api/payment-verifications");
      const data = await res.json();
      if (data.success && data.verifications) {
        setRecords(data.verifications);
      }
    } catch (e) {
      console.error("Fetch verifications error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleUpdateStatus = async (
    record: VerificationRecord,
    newStatus: "Unverified" | "Verified" | "Rejected" | "Receipt Requested"
  ) => {
    const payload = {
      ...record,
      verificationStatus: newStatus,
      verifiedBy: "Store Administrator",
      internalNotes: actionNote ? `${record.internalNotes ? record.internalNotes + " | " : ""}${actionNote}` : record.internalNotes,
    };

    try {
      const res = await adminFetch("/api/payment-verifications", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setRecords((prev) => prev.map((r) => (r.id === record.id ? data.verification : r)));
        setSelectedRecord(null);
        setActionNote("");
        setSuccessMsg(`Payment for Order #${record.orderNumber} marked as ${newStatus}!`);
        setTimeout(() => setSuccessMsg(""), 4000);
      }
    } catch (err) {
      console.error("Update verification error:", err);
    }
  };

  const filtered = records.filter((r) => {
    const matchesStatus = filterStatus === "ALL" || r.verificationStatus === filterStatus;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      r.orderNumber.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.customerPhone.includes(q) ||
      (r.transactionId && r.transactionId.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Section 2D: Payment Verification & Audit
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Manual Payment Verification System</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Audit customer transaction IDs and uploaded payment proofs for Easypaisa, JazzCash, and Bank Transfers.
            (Rule: Customer screenshots are never automatically treated as paid until verified here).
          </p>
        </div>

        <button
          onClick={fetchRecords}
          className="p-2.5 rounded-xl bg-brand-ivory-light border border-brand-beige/60 text-xs font-bold uppercase tracking-wider text-brand-espresso hover:text-brand-gold-dark transition-colors flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-ivory-light/40 p-4 rounded-2xl border border-brand-beige/40 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-brand-espresso/50" />
          <input
            type="text"
            placeholder="Search by Order #, Customer Name, Phone, or Txn ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-brand-beige rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-gold"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-brand-espresso/50" />
          <span className="font-semibold text-brand-espresso">Status:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-white border border-brand-beige rounded-xl px-3 py-2 font-semibold text-xs focus:outline-none focus:border-brand-gold"
          >
            <option value="ALL">All ({records.length})</option>
            <option value="Unverified">Unverified (Pending Audit)</option>
            <option value="Verified">Verified (Confirmed)</option>
            <option value="Rejected">Rejected</option>
            <option value="Receipt Requested">Receipt Requested</option>
          </select>
        </div>
      </div>

      {/* Records Table */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">Loading verification records...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-brand-espresso/60 bg-brand-ivory-light/20 rounded-2xl border border-dashed border-brand-beige">
            <ShieldCheck className="w-10 h-10 text-brand-gold mx-auto mb-2 opacity-50" />
            <p className="font-bold text-brand-black">No verification records found</p>
            <p className="text-brand-espresso/60 mt-1">
              When customers submit Easypaisa, JazzCash, or Bank Transfer transaction IDs or receipts, they will appear here.
            </p>
          </div>
        ) : (
          filtered.map((r) => (
            <div
              key={r.id}
              className="p-5 rounded-2xl border border-brand-beige/60 bg-white hover:border-brand-gold/50 transition-all space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-beige/30 pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-serif font-bold text-base text-brand-black">#{r.orderNumber}</span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                      r.verificationStatus === "Verified"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                        : r.verificationStatus === "Rejected"
                        ? "bg-rose-50 text-rose-800 border-rose-300"
                        : r.verificationStatus === "Receipt Requested"
                        ? "bg-amber-50 text-amber-800 border-amber-300"
                        : "bg-blue-50 text-blue-800 border-blue-300"
                    }`}
                  >
                    {r.verificationStatus}
                  </span>
                </div>

                <span className="text-xs text-brand-espresso/60">
                  Submitted: {new Date(r.submissionDate).toLocaleString("en-PK")}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-brand-espresso/80">
                <div>
                  <span className="font-bold text-brand-black block uppercase text-[10px]">Customer:</span>
                  <p className="font-semibold text-brand-black">{r.customerName}</p>
                  <p>{r.customerPhone}</p>
                  <a
                    href={createWhatsAppChatUrl(`Hello ${r.customerName}, regarding your order #${r.orderNumber} payment.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold hover:underline mt-1"
                  >
                    <MessageCircle className="w-3 h-3" /> WhatsApp Customer
                  </a>
                </div>

                <div>
                  <span className="font-bold text-brand-black block uppercase text-[10px]">Payment Method:</span>
                  <p className="font-semibold text-brand-black">{r.paymentMethod}</p>
                  <p className="font-mono text-brand-gold-dark font-bold text-sm">{formatPrice(r.paymentAmount)}</p>
                </div>

                <div>
                  <span className="font-bold text-brand-black block uppercase text-[10px]">Transaction ID:</span>
                  <p className="font-mono font-bold text-xs bg-brand-ivory-light px-2.5 py-1.5 rounded-lg border border-brand-beige inline-block mt-0.5">
                    {r.transactionId || "Not Provided"}
                  </p>
                  {r.receiptUrl && (
                    <a
                      href={r.receiptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[11px] text-blue-700 font-semibold hover:underline mt-1"
                    >
                      <Eye className="w-3 h-3" /> View Receipt Image
                    </a>
                  )}
                </div>

                <div>
                  <span className="font-bold text-brand-black block uppercase text-[10px]">Audit Note:</span>
                  <p className="italic text-xs text-brand-espresso/70">
                    {r.internalNotes || "No internal notes recorded yet."}
                  </p>
                  {r.verifiedAt && (
                    <p className="text-[10px] text-brand-espresso/50 mt-1">
                      Audit by {r.verifiedBy} on {new Date(r.verifiedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-brand-beige/30">
                <button
                  onClick={() => setSelectedRecord(r)}
                  className="px-3.5 py-2 rounded-xl bg-brand-ivory-light border border-brand-beige/60 text-xs font-semibold text-brand-espresso hover:text-brand-black"
                >
                  Add Internal Note
                </button>

                {r.verificationStatus !== "Verified" && (
                  <button
                    onClick={() => handleUpdateStatus(r, "Verified")}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Verify Payment
                  </button>
                )}

                {r.verificationStatus !== "Rejected" && (
                  <button
                    onClick={() => handleUpdateStatus(r, "Rejected")}
                    className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Reject Payment
                  </button>
                )}

                {r.verificationStatus !== "Receipt Requested" && (
                  <button
                    onClick={() => handleUpdateStatus(r, "Receipt Requested")}
                    className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Request New Receipt
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Internal Note Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setSelectedRecord(null)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 border border-brand-beige/60 space-y-4">
              <h4 className="font-serif font-bold text-lg text-brand-black">
                Internal Audit Note: #{selectedRecord.orderNumber}
              </h4>
              <textarea
                rows={4}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder="e.g. Verified with Meezan Bank statement ref #9821. Matched payment amount."
                className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 text-xs focus:outline-none focus:border-brand-gold"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="px-4 py-2 rounded-xl border border-brand-beige text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleUpdateStatus(selectedRecord, selectedRecord.verificationStatus);
                  }}
                  className="px-5 py-2 rounded-xl bg-brand-black text-brand-gold text-xs font-bold uppercase tracking-wider"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
