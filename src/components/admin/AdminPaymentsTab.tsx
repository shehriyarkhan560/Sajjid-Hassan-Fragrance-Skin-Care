"use client";

import React, { useState, useEffect } from "react";
import {
  CreditCard,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building2,
  Smartphone,
  Banknote,
  Globe,
  Save,
  X,
  Shield,
  Copy,
} from "lucide-react";
import { PaymentMethodConfig } from "@/types";

export function AdminPaymentsTab() {
  const [methods, setMethods] = useState<PaymentMethodConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethodConfig | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // Form states
  const [formType, setFormType] = useState<PaymentMethodConfig["type"]>("bank");
  const [formName, setFormName] = useState("");
  const [formAccountTitle, setFormAccountTitle] = useState("");
  const [formAccountNumber, setFormAccountNumber] = useState("");
  const [formBankName, setFormBankName] = useState("");
  const [formIban, setFormIban] = useState("");
  const [formBranchName, setFormBranchName] = useState("");
  const [formInstructions, setFormInstructions] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formDisplayOrder, setFormDisplayOrder] = useState(1);
  const [gatewayProvider, setGatewayProvider] = useState<"payfast" | "safepay" | "other">("payfast");
  const [gatewayMerchantId, setGatewayMerchantId] = useState("");
  const [gatewayTestMode, setGatewayTestMode] = useState(true);

  const fetchMethods = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/payment-methods");
      const data = await res.json();
      if (data.success && data.methods) {
        setMethods(data.methods);
      }
    } catch (e) {
      console.error("Fetch payment methods error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  const openCreateModal = () => {
    setEditingMethod(null);
    setFormType("bank");
    setFormName("");
    setFormAccountTitle("");
    setFormAccountNumber("");
    setFormBankName("");
    setFormIban("");
    setFormBranchName("");
    setFormInstructions("");
    setFormIsActive(true);
    setFormDisplayOrder(methods.length + 1);
    setGatewayProvider("payfast");
    setGatewayMerchantId("");
    setGatewayTestMode(true);
    setIsModalOpen(true);
  };

  const openEditModal = (m: PaymentMethodConfig) => {
    setEditingMethod(m);
    setFormType(m.type);
    setFormName(m.name);
    setFormAccountTitle(m.accountTitle || "");
    setFormAccountNumber(m.accountNumber || "");
    setFormBankName(m.bankName || "");
    setFormIban(m.iban || "");
    setFormBranchName(m.branchName || "");
    setFormInstructions(m.instructions || "");
    setFormIsActive(m.isActive);
    setFormDisplayOrder(m.displayOrder);
    if (m.gatewayConfig) {
      setGatewayProvider(m.gatewayConfig.provider || "payfast");
      setGatewayMerchantId(m.gatewayConfig.merchantId || "");
      setGatewayTestMode(m.gatewayConfig.testMode ?? true);
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: PaymentMethodConfig = {
      id: editingMethod ? editingMethod.id : `pm-${formType}-${Date.now()}`,
      type: formType,
      name: formName.trim(),
      accountTitle: formAccountTitle.trim() || undefined,
      accountNumber: formAccountNumber.trim() || undefined,
      bankName: formBankName.trim() || undefined,
      iban: formIban.trim() || undefined,
      branchName: formBranchName.trim() || undefined,
      instructions: formInstructions.trim() || undefined,
      isActive: formIsActive,
      displayOrder: Number(formDisplayOrder),
      gatewayConfig:
        formType === "gateway"
          ? {
              provider: gatewayProvider,
              merchantId: gatewayMerchantId.trim() || "MERCHANT_SH_2026",
              securedKeyMasked: "******************3421",
              testMode: gatewayTestMode,
            }
          : undefined,
    };

    try {
      const res = await fetch("/api/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setMethods(data.methods);
        setIsModalOpen(false);
        setSuccessMessage(`Payment method '${payload.name}' saved successfully!`);
        setTimeout(() => setSuccessMessage(""), 4000);
      }
    } catch (err) {
      console.error("Save payment method error:", err);
    }
  };

  const handleToggleActive = async (m: PaymentMethodConfig) => {
    const updated = { ...m, isActive: !m.isActive };
    try {
      const res = await fetch("/api/payment-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      if (data.success) {
        setMethods(data.methods);
      }
    } catch (err) {
      console.error("Toggle active error:", err);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete payment method "${name}"?`)) return;
    try {
      const res = await fetch(`/api/payment-methods?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setMethods(data.methods);
        setSuccessMessage(`Payment method deleted successfully.`);
        setTimeout(() => setSuccessMessage(""), 4000);
      }
    } catch (err) {
      console.error("Delete payment method error:", err);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const getTypeIcon = (type: PaymentMethodConfig["type"]) => {
    switch (type) {
      case "cod":
        return <Banknote className="w-5 h-5 text-emerald-600" />;
      case "easypaisa":
      case "jazzcash":
        return <Smartphone className="w-5 h-5 text-amber-600" />;
      case "bank":
        return <Building2 className="w-5 h-5 text-blue-600" />;
      case "gateway":
        return <Globe className="w-5 h-5 text-purple-600" />;
      default:
        return <CreditCard className="w-5 h-5 text-brand-gold-dark" />;
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Section 2B & 2C
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black">Payment Methods Management</h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Manage Pakistani payment accounts (Easypaisa, JazzCash, Bank Transfers, COD, and Online Gateways) without code edits.
            All active methods automatically reflect on the checkout page.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black text-xs font-serif font-bold uppercase tracking-wider px-5 py-3 rounded-xl transition-all shadow-md flex items-center gap-2 flex-shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Payment Method
        </button>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Methods List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">Loading payment configurations...</div>
        ) : methods.length === 0 ? (
          <div className="p-10 text-center text-xs text-brand-espresso/60">No payment methods configured. Click Add above.</div>
        ) : (
          methods.map((m) => (
            <div
              key={m.id}
              className={`p-5 rounded-2xl border transition-all ${
                m.isActive
                  ? "bg-brand-ivory-light/40 border-brand-beige/70"
                  : "bg-gray-50 border-gray-200 opacity-60"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-white border border-brand-beige/60 shadow-sm flex-shrink-0">
                    {getTypeIcon(m.type)}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h4 className="font-serif font-bold text-base text-brand-black">{m.name}</h4>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          m.isActive
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-gray-100 text-gray-600 border-gray-300"
                        }`}
                      >
                        {m.isActive ? "Active on Checkout" : "Inactive"}
                      </span>
                      <span className="text-[10px] font-semibold text-brand-espresso/60 uppercase">
                        Order #{m.displayOrder}
                      </span>
                    </div>

                    {/* Details row */}
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-brand-espresso/80 pt-1">
                      {m.accountTitle && (
                        <div>
                          <span className="font-semibold text-brand-black">Title:</span> {m.accountTitle}
                        </div>
                      )}
                      {m.accountNumber && (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-brand-black">Account/Number:</span>
                          <span className="font-mono font-bold text-brand-gold-dark">{m.accountNumber}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(m.accountNumber!, `acc-${m.id}`)}
                            className="text-brand-espresso/50 hover:text-brand-gold-dark"
                            title="Copy Account Number"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {copiedId === `acc-${m.id}` && (
                            <span className="text-[9px] text-emerald-600 font-bold">Copied!</span>
                          )}
                        </div>
                      )}
                      {m.bankName && (
                        <div>
                          <span className="font-semibold text-brand-black">Bank:</span> {m.bankName}
                        </div>
                      )}
                      {m.iban && (
                        <div>
                          <span className="font-semibold text-brand-black">IBAN:</span>{" "}
                          <span className="font-mono text-xs">{m.iban}</span>
                        </div>
                      )}
                      {m.branchName && (
                        <div>
                          <span className="font-semibold text-brand-black">Branch:</span> {m.branchName}
                        </div>
                      )}
                      {m.gatewayConfig && (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-purple-700">Provider:</span>
                          <span className="uppercase font-bold text-purple-900">{m.gatewayConfig.provider}</span>
                          <span className="text-[10px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200">
                            {m.gatewayConfig.testMode ? "Sandbox / 3DS Ready" : "Live Production"}
                          </span>
                        </div>
                      )}
                    </div>

                    {m.instructions && (
                      <p className="text-xs text-brand-espresso/70 italic pt-1 border-t border-brand-beige/30 mt-2">
                        Instructions shown to customer: &quot;{m.instructions}&quot;
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-end lg:self-center">
                  <button
                    onClick={() => handleToggleActive(m)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      m.isActive
                        ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                        : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    }`}
                  >
                    {m.isActive ? "Disable" : "Enable"}
                  </button>

                  <button
                    onClick={() => openEditModal(m)}
                    className="p-2 rounded-xl bg-brand-ivory-light border border-brand-beige/60 text-brand-espresso hover:text-brand-gold-dark hover:border-brand-gold/60 transition-colors"
                    title="Edit Method"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(m.id, m.name)}
                    className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors"
                    title="Delete Method"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Gateway Security Notice */}
      <div className="p-4 rounded-2xl bg-brand-gold/10 border border-brand-gold/30 text-xs text-brand-espresso space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-brand-black">
          <Shield className="w-4 h-4 text-brand-gold-dark" />
          <span>Security & Pakistani Gateway Architecture (Section 2C)</span>
        </div>
        <p>
          Online payment transactions (PayFast / Safepay) are processed strictly via server-side verification with encrypted tokens and 3D Secure authentication. Secret merchant keys are never exposed to browser clients.
        </p>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <h3 className="font-serif font-bold text-xl text-brand-black">
                  {editingMethod ? `Edit: ${editingMethod.name}` : "Add Payment Method"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-brand-ivory-light flex items-center justify-center text-brand-espresso hover:text-brand-black"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Method Type */}
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Method Category *</label>
                  <select
                    value={formType}
                    onChange={(e) => {
                      const t = e.target.value as PaymentMethodConfig["type"];
                      setFormType(t);
                      if (t === "easypaisa" && !formName) setFormName("EasyPaisa Mobile Account");
                      if (t === "jazzcash" && !formName) setFormName("JazzCash Mobile Account");
                      if (t === "bank" && !formName) setFormName("Bank Transfer");
                      if (t === "gateway" && !formName) setFormName("Credit / Debit Card (Online Gateway)");
                      if (t === "cod" && !formName) setFormName("Cash on Delivery (COD)");
                    }}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-semibold focus:outline-none focus:border-brand-gold"
                  >
                    <option value="bank">Bank Transfer (Meezan, HBL, Alfalah, etc.)</option>
                    <option value="easypaisa">EasyPaisa Mobile Wallet</option>
                    <option value="jazzcash">JazzCash Mobile Account</option>
                    <option value="gateway">Online Payment Gateway (PayFast / Safepay)</option>
                    <option value="cod">Cash on Delivery (COD)</option>
                    <option value="custom">Other Custom Method</option>
                  </select>
                </div>

                {/* Display Name */}
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Display Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Meezan Bank Ltd (Direct Transfer)"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Bank / Wallet Specific Fields */}
                {formType !== "cod" && formType !== "gateway" && (
                  <>
                    <div className="space-y-1">
                      <label className="font-bold uppercase tracking-wider text-brand-black">Account Title *</label>
                      <input
                        type="text"
                        value={formAccountTitle}
                        onChange={(e) => setFormAccountTitle(e.target.value)}
                        placeholder="e.g. SAJID HASSAN or Store Legal Name"
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase tracking-wider text-brand-black">Account Number *</label>
                      <input
                        type="text"
                        value={formAccountNumber}
                        onChange={(e) => setFormAccountNumber(e.target.value)}
                        placeholder="e.g. 03212378401 or 0101010928374"
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                      />
                    </div>

                    {formType === "bank" && (
                      <>
                        <div className="space-y-1">
                          <label className="font-bold uppercase tracking-wider text-brand-black">Bank Name</label>
                          <input
                            type="text"
                            value={formBankName}
                            onChange={(e) => setFormBankName(e.target.value)}
                            placeholder="e.g. Meezan Bank Ltd / Bank Alfalah"
                            className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold uppercase tracking-wider text-brand-black">IBAN (24 Characters)</label>
                          <input
                            type="text"
                            value={formIban}
                            onChange={(e) => setFormIban(e.target.value)}
                            placeholder="e.g. PK92MEZN000101010928374"
                            className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-1">
                          <label className="font-bold uppercase tracking-wider text-brand-black">Branch Name / City</label>
                          <input
                            type="text"
                            value={formBranchName}
                            onChange={(e) => setFormBranchName(e.target.value)}
                            placeholder="e.g. Ocean Mall Clifton Branch, Karachi"
                            className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* Gateway Specific Configuration */}
                {formType === "gateway" && (
                  <>
                    <div className="space-y-1">
                      <label className="font-bold uppercase tracking-wider text-brand-black">Gateway Provider</label>
                      <select
                        value={gatewayProvider}
                        onChange={(e) => setGatewayProvider(e.target.value as any)}
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 font-semibold focus:outline-none focus:border-brand-gold"
                      >
                        <option value="payfast">PayFast (APG Pakistan)</option>
                        <option value="safepay">Safepay Checkout</option>
                        <option value="other">Custom Pakistan Gateway</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase tracking-wider text-brand-black">Merchant ID / Account ID</label>
                      <input
                        type="text"
                        value={gatewayMerchantId}
                        onChange={(e) => setGatewayMerchantId(e.target.value)}
                        placeholder="e.g. MERCHANT_SH_2026"
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-2 cursor-pointer font-bold text-xs">
                        <input
                          type="checkbox"
                          checked={gatewayTestMode}
                          onChange={(e) => setGatewayTestMode(e.target.checked)}
                          className="w-4 h-4 accent-brand-gold"
                        />
                        <span>Sandbox Test Mode (Safe simulated transactions for verification)</span>
                      </label>
                    </div>
                  </>
                )}

                {/* Payment Instructions */}
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">
                    Customer Payment Instructions (Shown during Checkout)
                  </label>
                  <textarea
                    rows={3}
                    value={formInstructions}
                    onChange={(e) => setFormInstructions(e.target.value)}
                    placeholder="e.g. Please transfer the grand total to the account above and enter your Transaction ID or send screenshot on WhatsApp."
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {/* Display Order & Active Toggle */}
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-brand-black">Sort Order Position</label>
                  <input
                    type="number"
                    min={1}
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                <div className="flex items-center pt-6">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-xs">
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      className="w-4 h-4 accent-brand-gold"
                    />
                    <span>Active: Customers can choose this method at Checkout</span>
                  </label>
                </div>

                {/* Submit button */}
                <div className="sm:col-span-2 pt-4 border-t border-brand-beige/40 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-3 rounded-xl border border-brand-beige font-semibold hover:bg-brand-ivory-light"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-gold hover:bg-brand-gold-light text-brand-black px-8 py-3 rounded-xl font-serif font-bold uppercase tracking-wider transition-all shadow-md flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" /> Save Method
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
