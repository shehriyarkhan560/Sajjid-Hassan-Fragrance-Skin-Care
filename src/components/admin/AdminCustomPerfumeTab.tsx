"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Sparkles,
  Plus,
  Edit,
  Trash2,
  Search,
  Upload,
  CheckCircle2,
  AlertCircle,
  Droplets,
  Package,
  Ruler,
  X,
  ToggleLeft,
  ToggleRight,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  CustomPerfumeProduct,
  OilConcentrationOption,
  PerfumeBottle,
  PerfumeSizeOption,
} from "@/types";
import { adminFetch, uploadAdminImages } from "@/lib/admin-fetch";
import { formatPrice } from "@/lib/utils";

type StudioSubTab = "perfumes" | "sizes-oils" | "bottles";

// Reusable manual tag/note input component with zero predefined restrictions
function NotesTagInput({
  label,
  notes,
  onChange,
  placeholder,
}: {
  label: string;
  notes: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");

  const addDraft = () => {
    const parts = draft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = [...notes];
    for (const part of parts) {
      if (!merged.some((n) => n.toLowerCase() === part.toLowerCase())) {
        merged.push(part);
      }
    }
    onChange(merged);
    setDraft("");
  };

  return (
    <div className="space-y-1.5">
      <label className="font-bold uppercase text-[11px] text-brand-black block">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addDraft();
            }
          }}
          placeholder={placeholder}
          className="flex-1 bg-white border border-brand-beige rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-gold"
        />
        <button
          type="button"
          onClick={addDraft}
          className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-3.5 py-2 rounded-xl font-bold text-xs uppercase"
        >
          + Add
        </button>
      </div>
      {notes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {notes.map((n, idx) => (
            <span
              key={`${n}-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-gold/15 border border-brand-gold/40 text-xs font-semibold text-brand-black"
            >
              {n}
              <button
                type="button"
                onClick={() => onChange(notes.filter((_, i) => i !== idx))}
                className="text-brand-espresso/60 hover:text-rose-600 font-bold"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminCustomPerfumeTab() {
  const [subTab, setSubTab] = useState<StudioSubTab>("perfumes");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [notice, setNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Dedicated Custom Studio Data
  const [customPerfumes, setCustomPerfumes] = useState<CustomPerfumeProduct[]>([]);
  const [sizes, setSizes] = useState<PerfumeSizeOption[]>([]);
  const [oilOptions, setOilOptions] = useState<OilConcentrationOption[]>([]);
  const [bottles, setBottles] = useState<PerfumeBottle[]>([]);
  const [loading, setLoading] = useState(true);

  // Custom Perfume Add/Edit Modal State
  const [isPerfumeModalOpen, setIsPerfumeModalOpen] = useState(false);
  const [editingPerfume, setEditingPerfume] = useState<CustomPerfumeProduct | null>(null);
  const [pName, setPName] = useState("");
  const [pImages, setPImages] = useState<string[]>([]); // index 0 = Main Image, rest = Additional Images
  const [pDesc, setPDesc] = useState("");
  const [pBrand, setPBrand] = useState("Sajid Hassan Signature");
  const [pOrigRef, setPOrigRef] = useState("");
  const [pTypeMode, setPTypeMode] = useState<"Arabic Perfume" | "French Perfume" | "Other">("French Perfume");
  const [pCustomTypeText, setPCustomTypeText] = useState("");
  const [pFamily, setPFamily] = useState("");
  const [pGender, setPGender] = useState("Unisex");
  const [pPrice, setPPrice] = useState<number>(1500);
  const [pAvailable, setPAvailable] = useState(true);
  const [pFeatured, setPFeatured] = useState(false);
  const [pTopNotes, setPTopNotes] = useState<string[]>([]);
  const [pMiddleNotes, setPMiddleNotes] = useState<string[]>([]);
  const [pBaseNotes, setPBaseNotes] = useState<string[]>([]);
  const [pCharacter, setPCharacter] = useState("");
  const [pScentDesc, setPScentDesc] = useState("");
  const [pLongevity, setPLongevity] = useState("");
  const [pSillage, setPSillage] = useState("");
  const [pAdditionalInfo, setPAdditionalInfo] = useState("");
  const [pBottleSuggestions, setPBottleSuggestions] = useState<string[]>([]);
  const [pUploading, setPUploading] = useState(false);
  const perfumeFileRef = useRef<HTMLInputElement | null>(null);

  // Size Modal State
  const [isSizeModalOpen, setIsSizeModalOpen] = useState(false);
  const [editingSize, setEditingSize] = useState<PerfumeSizeOption | null>(null);
  const [szMl, setSzMl] = useState<number>(30);
  const [szLabel, setSzLabel] = useState("30 ML");
  const [szPrice, setSzPrice] = useState<number>(1200);
  const [szAvailable, setSzAvailable] = useState(true);
  const [szDesc, setSzDesc] = useState("");

  // Oil Concentration Modal State (Tied to a Perfume Size)
  const [isOilModalOpen, setIsOilModalOpen] = useState(false);
  const [editingOil, setEditingOil] = useState<OilConcentrationOption | null>(null);
  const [oilSizeId, setOilSizeId] = useState<string>("");
  const [oilSizeMl, setOilSizeMl] = useState<number>(30);
  const [oilQtyMl, setOilQtyMl] = useState<number>(6);
  const [oilQtyLabel, setOilQtyLabel] = useState("6 ML Concentrate");
  const [oilPrice, setOilPrice] = useState<number>(600);
  const [oilAvailable, setOilAvailable] = useState(true);
  const [oilDesc, setOilDesc] = useState("");

  // Bottle Modal State
  const [isBottleModalOpen, setIsBottleModalOpen] = useState(false);
  const [editingBottle, setEditingBottle] = useState<PerfumeBottle | null>(null);
  const [botName, setBotName] = useState("");
  const [botImages, setBotImages] = useState<string[]>([]); // index 0 = Main Image
  const [botCapacityMl, setBotCapacityMl] = useState<number>(50);
  const [botDesc, setBotDesc] = useState("");
  const [botPrice, setBotPrice] = useState<number>(0);
  const [botAvailable, setBotAvailable] = useState(true);
  const [botDisplayOrder, setBotDisplayOrder] = useState<number>(1);
  const [botUploading, setBotUploading] = useState(false);
  const bottleFileRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadAllStudioData = async () => {
    try {
      setLoading(true);
      const [perfRes, cfgRes] = await Promise.all([
        fetch("/api/custom-perfumes", { cache: "no-store" }),
        fetch("/api/custom-perfume/config", { cache: "no-store" }),
      ]);
      const perfData = await perfRes.json();
      const cfgData = await cfgRes.json();

      if (perfData.success) setCustomPerfumes(perfData.perfumes || []);
      if (cfgData.success) {
        setSizes(cfgData.sizes || []);
        setOilOptions(cfgData.oilOptions || []);
        setBottles(cfgData.bottles || []);
      }
    } catch (err) {
      console.error("Load custom studio error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllStudioData();
  }, []);

  // ========================================================
  // A. CUSTOM PERFUME HANDLERS (SEPARATE FROM PRODUCTS TAB)
  // ========================================================
  const openAddPerfume = () => {
    setEditingPerfume(null);
    setPName("");
    setPImages([]);
    setPDesc("");
    setPBrand("Sajid Hassan Signature");
    setPOrigRef("");
    setPTypeMode("French Perfume");
    setPCustomTypeText("");
    setPFamily("");
    setPGender("Unisex");
    setPPrice(1500);
    setPAvailable(true);
    setPFeatured(false);
    setPTopNotes([]);
    setPMiddleNotes([]);
    setPBaseNotes([]);
    setPCharacter("");
    setPScentDesc("");
    setPLongevity("");
    setPSillage("");
    setPAdditionalInfo("");
    setPBottleSuggestions([]);
    setIsPerfumeModalOpen(true);
  };

  const openEditPerfume = (p: CustomPerfumeProduct) => {
    setEditingPerfume(p);
    setPName(p.name);
    setPImages([p.mainImage, ...(p.additionalImages || [])].filter(Boolean));
    setPDesc(p.description || "");
    setPBrand(p.brandName || "Sajid Hassan Signature");
    setPOrigRef(p.originalPerfumeReference || "");
    if (p.perfumeType === "Arabic Perfume" || p.perfumeType === "French Perfume") {
      setPTypeMode(p.perfumeType);
      setPCustomTypeText("");
    } else {
      setPTypeMode("Other");
      setPCustomTypeText(p.perfumeType || "");
    }
    setPFamily(p.fragranceFamily || "");
    setPGender(p.gender || "Unisex");
    setPPrice(p.price ?? 0);
    setPAvailable(p.isAvailable !== false);
    setPFeatured(Boolean(p.isFeatured));
    setPTopNotes(p.topNotes || []);
    setPMiddleNotes(p.middleNotes || []);
    setPBaseNotes(p.baseNotes || []);
    setPCharacter(p.fragranceCharacter || "");
    setPScentDesc(p.scentDescription || "");
    setPLongevity(p.longevity || "");
    setPSillage(p.sillage || "");
    setPAdditionalInfo(p.additionalInfo || "");
    setPBottleSuggestions(p.bottleSuggestions || []);
    setIsPerfumeModalOpen(true);
  };

  const handleUploadPerfumeImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setPUploading(true);
    try {
      const urls = await uploadAdminImages(files, "products");
      setPImages((prev) => [...prev, ...urls]);
    } catch (err: any) {
      showNotice(err?.message || "Failed to upload perfume images.", "error");
    } finally {
      setPUploading(false);
      e.target.value = "";
    }
  };

  const handleSavePerfume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) {
      showNotice("Perfume Name is required.", "error");
      return;
    }
    const resolvedType =
      pTypeMode === "Other" ? pCustomTypeText.trim() || "Custom Signature" : pTypeMode;

    try {
      const res = await adminFetch("/api/custom-perfumes", {
        method: "POST",
        body: JSON.stringify({
          id: editingPerfume?.id,
          slug: editingPerfume?.slug,
          name: pName.trim(),
          mainImage: pImages[0] || "/images/products/custom-perfume.jpg",
          additionalImages: pImages.slice(1),
          description: pDesc.trim(),
          brandName: pBrand.trim() || "Sajid Hassan Signature",
          originalPerfumeReference: pOrigRef.trim() || undefined,
          perfumeType: resolvedType,
          fragranceFamily: pFamily.trim() || undefined,
          gender: pGender,
          price: Math.max(0, Number(pPrice || 0)),
          isAvailable: pAvailable,
          isFeatured: pFeatured,
          topNotes: pTopNotes,
          middleNotes: pMiddleNotes,
          baseNotes: pBaseNotes,
          fragranceCharacter: pCharacter.trim() || undefined,
          scentDescription: pScentDesc.trim() || undefined,
          longevity: pLongevity.trim() || undefined,
          sillage: pSillage.trim() || undefined,
          additionalInfo: pAdditionalInfo.trim() || undefined,
          bottleSuggestions: pBottleSuggestions,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      setIsPerfumeModalOpen(false);
      await loadAllStudioData();
      showNotice(`Custom Perfume "${pName.trim()}" saved!`);
    } catch (err: any) {
      showNotice(err?.message || "Failed to save custom perfume.", "error");
    }
  };

  const handleTogglePerfumeActive = async (p: CustomPerfumeProduct) => {
    const res = await adminFetch("/api/custom-perfumes", {
      method: "POST",
      body: JSON.stringify({ ...p, isAvailable: !p.isAvailable }),
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`"${p.name}" is now ${!p.isAvailable ? "Active" : "Inactive"}.`);
    }
  };

  const handleDeletePerfume = async (p: CustomPerfumeProduct) => {
    if (!confirm(`Delete custom perfume "${p.name}"? This will not affect regular catalog products.`)) return;
    const res = await adminFetch(`/api/custom-perfumes?id=${encodeURIComponent(p.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`Deleted "${p.name}".`);
    }
  };

  // ========================================================
  // B. PERFUME SIZE & SIZE-LINKED CONCENTRATION HANDLERS
  // ========================================================
  const openAddSize = () => {
    setEditingSize(null);
    setSzMl(150);
    setSzLabel("150 ML");
    setSzPrice(4000);
    setSzAvailable(true);
    setSzDesc("");
    setIsSizeModalOpen(true);
  };

  const openEditSize = (s: PerfumeSizeOption) => {
    setEditingSize(s);
    setSzMl(s.sizeMl);
    setSzLabel(s.label);
    setSzPrice(s.price);
    setSzAvailable(s.isAvailable);
    setSzDesc(s.description || "");
    setIsSizeModalOpen(true);
  };

  const handleSaveSize = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch("/api/custom-perfume/config", {
        method: "POST",
        body: JSON.stringify({
          type: "size",
          data: {
            id: editingSize?.id,
            sizeMl: Number(szMl),
            label: szLabel.trim() || `${szMl} ML`,
            price: Number(szPrice),
            isAvailable: szAvailable,
            description: szDesc.trim() || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setIsSizeModalOpen(false);
      await loadAllStudioData();
      showNotice(`Perfume size "${szLabel || szMl + " ML"}" saved!`);
    } catch (err: any) {
      showNotice(err?.message || "Failed to save size.", "error");
    }
  };

  const handleDeleteSize = async (s: PerfumeSizeOption) => {
    if (!confirm(`Delete perfume size "${s.label}"?`)) return;
    const res = await adminFetch(`/api/custom-perfume/config?type=size&id=${encodeURIComponent(s.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`Deleted size "${s.label}".`);
    }
  };

  const openAddOilForSize = (s: PerfumeSizeOption) => {
    setEditingOil(null);
    setOilSizeId(s.id);
    setOilSizeMl(s.sizeMl);
    setOilQtyMl(12);
    setOilQtyLabel("12 ML Concentrate");
    setOilPrice(1200);
    setOilAvailable(true);
    setOilDesc("");
    setIsOilModalOpen(true);
  };

  const openEditOil = (opt: OilConcentrationOption) => {
    setEditingOil(opt);
    setOilSizeId(opt.sizeId);
    setOilSizeMl(opt.sizeMl);
    setOilQtyMl(opt.quantityMl);
    setOilQtyLabel(opt.quantityLabel);
    setOilPrice(opt.price);
    setOilAvailable(opt.isAvailable);
    setOilDesc(opt.description || "");
    setIsOilModalOpen(true);
  };

  const handleSaveOil = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch("/api/custom-perfume/config", {
        method: "POST",
        body: JSON.stringify({
          type: "oil",
          data: {
            id: editingOil?.id,
            sizeId: oilSizeId,
            sizeMl: Number(oilSizeMl),
            quantityMl: Number(oilQtyMl),
            quantityLabel: oilQtyLabel.trim() || `${oilQtyMl} ML Concentrate`,
            concentrationLabel: `${oilQtyMl} ML Pure Oil Concentrate`,
            price: Number(oilPrice),
            isAvailable: oilAvailable,
            description: oilDesc.trim() || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setIsOilModalOpen(false);
      await loadAllStudioData();
      showNotice(`Concentration "${oilQtyLabel}" saved for ${oilSizeMl} ML!`);
    } catch (err: any) {
      showNotice(err?.message || "Failed to save oil concentration.", "error");
    }
  };

  const handleToggleOilAvailable = async (opt: OilConcentrationOption) => {
    const res = await adminFetch("/api/custom-perfume/config", {
      method: "POST",
      body: JSON.stringify({
        type: "oil",
        data: { ...opt, isAvailable: !opt.isAvailable },
      }),
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`"${opt.quantityLabel}" (${opt.sizeMl} ML) is now ${!opt.isAvailable ? "Active" : "Inactive"}.`);
    }
  };

  const handleDeleteOil = async (opt: OilConcentrationOption) => {
    if (!confirm(`Remove "${opt.quantityLabel}" from ${opt.sizeMl} ML?`)) return;
    const res = await adminFetch(`/api/custom-perfume/config?type=oil&id=${encodeURIComponent(opt.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`Removed "${opt.quantityLabel}".`);
    }
  };

  // ========================================================
  // C. PERFUME BOTTLE MANAGEMENT HANDLERS
  // ========================================================
  const openAddBottle = () => {
    setEditingBottle(null);
    setBotName("");
    setBotImages([]);
    setBotCapacityMl(50);
    setBotDesc("");
    setBotPrice(0);
    setBotAvailable(true);
    setBotDisplayOrder(bottles.length + 1);
    setIsBottleModalOpen(true);
  };

  const openEditBottle = (b: PerfumeBottle) => {
    setEditingBottle(b);
    setBotName(b.name);
    setBotImages([b.imageUrl, ...(b.images || []).filter((img) => img !== b.imageUrl)].filter(Boolean));
    setBotCapacityMl(b.capacityMl);
    setBotDesc(b.description || "");
    setBotPrice(b.additionalPrice);
    setBotAvailable(b.isAvailable);
    setBotDisplayOrder(b.displayOrder ?? 1);
    setIsBottleModalOpen(true);
  };

  const handleUploadBottleImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBotUploading(true);
    try {
      const urls = await uploadAdminImages(files, "bottles");
      setBotImages((prev) => [...prev, ...urls]);
    } catch (err: any) {
      showNotice(err?.message || "Bottle image upload failed.", "error");
    } finally {
      setBotUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveBottle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botName.trim()) {
      showNotice("Bottle Name is required.", "error");
      return;
    }
    if (botImages.length === 0) {
      showNotice("Please upload at least the Main Bottle Picture.", "error");
      return;
    }
    try {
      const res = await adminFetch("/api/custom-perfume/config", {
        method: "POST",
        body: JSON.stringify({
          type: "bottle",
          data: {
            id: editingBottle?.id,
            name: botName.trim(),
            imageUrl: botImages[0],
            images: botImages,
            capacityMl: Number(botCapacityMl),
            capacityLabel: `${botCapacityMl} ML`,
            description: botDesc.trim() || undefined,
            additionalPrice: Number(botPrice),
            isAvailable: botAvailable,
            displayOrder: Number(botDisplayOrder),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setIsBottleModalOpen(false);
      await loadAllStudioData();
      showNotice(`Bottle "${botName.trim()}" saved!`);
    } catch (err: any) {
      showNotice(err?.message || "Failed to save bottle.", "error");
    }
  };

  const handleToggleBottleAvailable = async (b: PerfumeBottle) => {
    const res = await adminFetch("/api/custom-perfume/config", {
      method: "POST",
      body: JSON.stringify({
        type: "bottle",
        data: { ...b, isAvailable: !b.isAvailable },
      }),
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`Bottle "${b.name}" is now ${!b.isAvailable ? "Active" : "Inactive"}.`);
    }
  };

  const handleDeleteBottle = async (b: PerfumeBottle) => {
    if (!confirm(`Delete bottle "${b.name}"?`)) return;
    const res = await adminFetch(`/api/custom-perfume/config?type=bottle&id=${encodeURIComponent(b.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadAllStudioData();
      showNotice(`Deleted bottle "${b.name}".`);
    }
  };

  const filteredPerfumes = customPerfumes.filter((p) => {
    if (typeFilter !== "ALL") {
      if (typeFilter === "Other") {
        if (p.perfumeType === "Arabic Perfume" || p.perfumeType === "French Perfume") return false;
      } else if (!p.perfumeType.toLowerCase().includes(typeFilter.toLowerCase())) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        (p.originalPerfumeReference && p.originalPerfumeReference.toLowerCase().includes(q)) ||
        (p.fragranceFamily && p.fragranceFamily.toLowerCase().includes(q)) ||
        p.topNotes.some((n) => n.toLowerCase().includes(q)) ||
        p.middleNotes.some((n) => n.toLowerCase().includes(q)) ||
        p.baseNotes.some((n) => n.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Dedicated Bespoke Studio Section (Separate from Regular Products)
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-gold" /> CUSTOMIZE YOUR PERFUME MANAGEMENT
          </h3>
          <p className="text-xs text-brand-espresso/70 mt-1">
            Manage custom-made perfumes, Top/Middle/Base notes, Perfume Sizes, size-linked Oil Concentrations, and Bottle Pictures.
          </p>
        </div>

        {/* Sub-navigation Pills */}
        <div className="flex flex-wrap gap-1.5 bg-brand-ivory-light p-1.5 rounded-2xl border border-brand-beige/60 text-xs">
          {[
            { id: "perfumes", label: `Custom Perfumes (${customPerfumes.length})`, icon: Sparkles },
            { id: "sizes-oils", label: `Sizes & Oil Concentrations (${sizes.length})`, icon: Droplets },
            { id: "bottles", label: `Perfume Bottle Management (${bottles.length})`, icon: Package },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as StudioSubTab)}
                className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all ${
                  subTab === tab.id
                    ? "bg-brand-black text-brand-gold shadow-sm"
                    : "text-brand-espresso/70 hover:text-brand-black hover:bg-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
              : "bg-rose-50 border-rose-300 text-rose-800"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          SUB-TAB 1: CUSTOM PERFUMES MANAGEMENT
         ──────────────────────────────────────────────────────── */}
      {subTab === "perfumes" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["ALL", "French Perfume", "Arabic Perfume", "Other"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    typeFilter === t
                      ? "bg-brand-black text-brand-gold"
                      : "bg-brand-ivory-light text-brand-espresso/70 hover:bg-brand-beige/40"
                  }`}
                >
                  {t === "ALL" ? "All Custom Perfumes" : t}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openAddPerfume}
              className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" /> Add New Custom Perfume
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-brand-espresso/40 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search custom perfumes by name, brand, reference, family, or notes..."
              className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-brand-gold"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-brand-beige/40">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-brand-ivory-light/80 border-b border-brand-beige/40 text-brand-espresso/70 uppercase font-bold text-[11px]">
                  <th className="py-3 px-4">Perfume &amp; Main Image</th>
                  <th className="py-3 px-3">Type &amp; Gender</th>
                  <th className="py-3 px-3">Fragrance Notes</th>
                  <th className="py-3 px-3">Starting Price</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-beige/30">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-brand-espresso/60">
                      Loading custom perfumes...
                    </td>
                  </tr>
                ) : filteredPerfumes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-brand-espresso/60">
                      No custom perfumes found. Click &quot;Add New Custom Perfume&quot; to add one.
                    </td>
                  </tr>
                ) : (
                  filteredPerfumes.map((p) => (
                    <tr key={p.id} className="hover:bg-brand-ivory-light/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-brand-ivory-light border border-brand-beige/50 flex-shrink-0">
                            <Image src={p.mainImage} alt={p.name} fill className="object-cover" />
                            {p.additionalImages?.length > 0 && (
                              <span className="absolute bottom-0.5 right-0.5 bg-brand-black/85 text-brand-gold text-[9px] font-bold px-1 rounded">
                                +{p.additionalImages.length}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-serif font-bold text-brand-black text-sm">{p.name}</p>
                              {p.isFeatured && (
                                <Star className="w-3.5 h-3.5 fill-brand-gold text-brand-gold flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-brand-gold-dark font-semibold">{p.brandName}</p>
                            {p.originalPerfumeReference && (
                              <span className="text-[10px] text-brand-espresso/60">
                                Ref: {p.originalPerfumeReference}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-1 rounded-full bg-brand-black text-brand-gold text-[10px] font-bold inline-block">
                          {p.perfumeType}
                        </span>
                        <span className="block text-[10px] text-brand-espresso/65 mt-1">
                          {p.gender || "Unisex"}
                          {p.fragranceFamily ? ` • ${p.fragranceFamily}` : ""}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[11px] max-w-xs space-y-0.5">
                        {p.topNotes?.length > 0 && (
                          <p className="truncate">
                            <strong>Top:</strong> {p.topNotes.join(", ")}
                          </p>
                        )}
                        {p.middleNotes?.length > 0 && (
                          <p className="truncate">
                            <strong>Middle:</strong> {p.middleNotes.join(", ")}
                          </p>
                        )}
                        {p.baseNotes?.length > 0 && (
                          <p className="truncate">
                            <strong>Base:</strong> {p.baseNotes.join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold text-brand-black">{formatPrice(p.price)}</td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleTogglePerfumeActive(p)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            p.isAvailable
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-rose-50 text-rose-800 border-rose-200"
                          }`}
                        >
                          {p.isAvailable ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                          {p.isAvailable ? "Available" : "Inactive"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditPerfume(p)}
                            className="p-2 rounded-lg text-brand-espresso/70 hover:text-brand-gold-dark hover:bg-brand-ivory-light"
                            title="Edit Custom Perfume"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePerfume(p)}
                            className="p-2 rounded-lg text-brand-espresso/70 hover:text-rose-600 hover:bg-rose-50"
                            title="Delete Custom Perfume"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          SUB-TAB 2: PERFUME SIZES & SIZE-LINKED OIL CONCENTRATIONS
         ──────────────────────────────────────────────────────── */}
      {subTab === "sizes-oils" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-serif font-bold text-lg text-brand-black">
                Perfume Sizes &amp; Exact Oil Concentration Options
              </h4>
              <p className="text-xs text-brand-espresso/70">
                Each final perfume size (e.g. 30 ML, 50 ML, 100 ML) has its own specific oil concentration options. Customers only see options matching their selected size.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddSize}
              className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-4 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Perfume Size
            </button>
          </div>

          <div className="space-y-5">
            {sizes.map((sz) => {
              const sizeOils = oilOptions.filter(
                (o) => o.sizeId === sz.id || o.sizeMl === sz.sizeMl
              );

              return (
                <div
                  key={sz.id}
                  className="rounded-2xl border border-brand-gold/40 bg-brand-ivory-light/30 p-5 space-y-4"
                >
                  {/* Size Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-beige/50 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="px-3.5 py-1.5 rounded-xl bg-brand-black text-brand-gold font-serif font-bold text-lg">
                        {sz.label}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-brand-black">
                          Base Size Price: <span className="text-brand-gold-dark">{formatPrice(sz.price)}</span>
                          <span
                            className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${
                              sz.isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {sz.isAvailable ? "Available" : "Hidden"}
                          </span>
                        </p>
                        {sz.description && <p className="text-[11px] text-brand-espresso/70">{sz.description}</p>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAddOilForSize(sz)}
                        className="bg-brand-gold text-brand-black hover:bg-brand-gold-light px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Concentration for {sz.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSize(sz)}
                        className="p-1.5 rounded-lg bg-white border border-brand-beige hover:border-brand-gold text-brand-espresso/70"
                        title="Edit Size"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSize(sz)}
                        className="p-1.5 rounded-lg bg-white border border-brand-beige hover:border-rose-400 text-rose-600"
                        title="Delete Size"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Oil Concentrations for this Size */}
                  {sizeOils.length === 0 ? (
                    <p className="text-xs text-brand-espresso/60 italic">
                      No oil concentration options configured for {sz.label} yet. Click &quot;Add Concentration for {sz.label}&quot; above.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {sizeOils.map((opt) => (
                        <div
                          key={opt.id}
                          className="p-4 rounded-xl bg-white border border-brand-beige/60 flex flex-col justify-between space-y-2.5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-serif font-bold text-sm text-brand-black">
                                {opt.quantityLabel}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleOilAvailable(opt)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  opt.isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {opt.isAvailable ? "Active" : "Inactive"}
                              </button>
                            </div>
                            {opt.description && (
                              <p className="text-[11px] text-brand-espresso/70 mt-1">{opt.description}</p>
                            )}
                          </div>
                          <div className="pt-2 border-t border-brand-beige/40 flex items-center justify-between">
                            <span className="font-sans font-bold text-sm text-brand-gold-dark">
                              {formatPrice(opt.price)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditOil(opt)}
                                className="p-1 rounded hover:bg-brand-ivory-light text-brand-espresso/70"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteOil(opt)}
                                className="p-1 rounded hover:bg-rose-50 text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────
          SUB-TAB 3: PERFUME BOTTLE MANAGEMENT WITH ACTUAL IMAGES
         ──────────────────────────────────────────────────────── */}
      {subTab === "bottles" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-serif font-bold text-lg text-brand-black">PERFUME BOTTLE MANAGEMENT</h4>
              <p className="text-xs text-brand-espresso/70">
                Upload pictures of actual perfume bottles available in your shop. Only active Admin-uploaded bottles appear in Choose Your Bottle.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddBottle}
              className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-5 py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add New Bottle
            </button>
          </div>

          {bottles.length === 0 ? (
            <div className="py-12 text-center bg-brand-ivory-light/40 rounded-2xl border border-dashed border-brand-beige space-y-3">
              <Package className="w-8 h-8 text-brand-gold-dark mx-auto" />
              <p className="font-serif font-bold text-base text-brand-black">No Bottles Uploaded Yet</p>
              <p className="text-xs text-brand-espresso/70 max-w-md mx-auto">
                Upload actual pictures of the perfume bottles in your shop (with capacity in ML and optional extra charges) so customers can select them visually.
              </p>
              <button
                type="button"
                onClick={openAddBottle}
                className="bg-brand-black text-brand-gold px-5 py-2.5 rounded-xl text-xs font-bold uppercase"
              >
                + Upload First Bottle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {bottles.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-brand-beige/60 overflow-hidden bg-white shadow-sm flex flex-col"
                >
                  <div className="relative aspect-[4/3] w-full bg-brand-ivory-light">
                    <Image src={b.imageUrl} alt={b.name} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => handleToggleBottleAvailable(b)}
                      className={`absolute top-3 right-3 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                        b.isAvailable ? "bg-emerald-950/85 text-emerald-300" : "bg-rose-950/85 text-rose-300"
                      }`}
                    >
                      {b.isAvailable ? "Available" : "Inactive"}
                    </button>
                    <span className="absolute bottom-3 left-3 bg-brand-black/85 text-brand-gold text-[10px] font-bold px-2.5 py-1 rounded-full">
                      Capacity: {b.capacityMl} ML
                    </span>
                    {b.images && b.images.length > 1 && (
                      <span className="absolute bottom-3 right-3 bg-black/75 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {b.images.length} photos
                      </span>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <h5 className="font-serif font-bold text-base text-brand-black">{b.name}</h5>
                        <span className="text-[10px] text-brand-espresso/50">Order #{b.displayOrder ?? 1}</span>
                      </div>
                      {b.description && <p className="text-xs text-brand-espresso/70 mt-1">{b.description}</p>}
                    </div>
                    <div className="pt-3 border-t border-brand-beige/40 flex items-center justify-between">
                      <span className="font-sans font-bold text-sm text-brand-black">
                        {b.additionalPrice > 0 ? `+${formatPrice(b.additionalPrice)}` : "Included (Rs. 0)"}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditBottle(b)}
                          className="p-1.5 rounded-lg hover:bg-brand-ivory-light text-brand-espresso/70 hover:text-brand-gold-dark"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBottle(b)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-brand-espresso/70 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          MODAL 1: ADD / EDIT CUSTOM PERFUME (PART 2 COMPLETE FORM)
         ======================================================== */}
      {isPerfumeModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsPerfumeModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div>
                  <h3 className="font-serif font-bold text-xl text-brand-black">
                    {editingPerfume ? `Edit Custom Perfume: ${editingPerfume.name}` : "Add New Custom Perfume"}
                  </h3>
                  <p className="text-xs text-brand-espresso/70">
                    The first uploaded image is used as the Main Perfume Image. Add Top, Middle, and Base notes freely.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPerfumeModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-brand-ivory-light flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSavePerfume} className="space-y-5 text-xs">
                {/* SECTION A: MAIN PERFUME INFORMATION */}
                <div className="bg-brand-ivory-light/60 p-4 rounded-2xl border border-brand-beige/50 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <h4 className="sm:col-span-2 font-serif font-bold text-sm text-brand-black uppercase">
                    A. Main Perfume Information
                  </h4>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Perfume Name *</label>
                    <input
                      type="text"
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="e.g. Royal Oud Al-Majlis"
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Brand Name</label>
                    <input
                      type="text"
                      value={pBrand}
                      onChange={(e) => setPBrand(e.target.value)}
                      placeholder="e.g. Sajid Hassan Signature"
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Original Perfume Reference (Optional)</label>
                    <input
                      type="text"
                      value={pOrigRef}
                      onChange={(e) => setPOrigRef(e.target.value)}
                      placeholder="e.g. Creed Aventus / Baccarat Rouge 540"
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Perfume Type *</label>
                    <div className="flex gap-2">
                      <select
                        value={pTypeMode}
                        onChange={(e) => setPTypeMode(e.target.value as any)}
                        className="bg-white border border-brand-beige rounded-xl p-2.5 font-semibold"
                      >
                        <option value="French Perfume">French Perfume</option>
                        <option value="Arabic Perfume">Arabic Perfume</option>
                        <option value="Other">Other</option>
                      </select>
                      {pTypeMode === "Other" && (
                        <input
                          type="text"
                          value={pCustomTypeText}
                          onChange={(e) => setPCustomTypeText(e.target.value)}
                          placeholder="Type custom perfume type..."
                          className="flex-1 bg-white border border-brand-beige rounded-xl p-2.5"
                        />
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Fragrance Family (Optional)</label>
                    <input
                      type="text"
                      value={pFamily}
                      onChange={(e) => setPFamily(e.target.value)}
                      placeholder="e.g. Woody Oriental, Floral Amber"
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Gender</label>
                    <select
                      value={pGender}
                      onChange={(e) => setPGender(e.target.value)}
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                    >
                      <option value="Unisex">Unisex</option>
                      <option value="Men">Men</option>
                      <option value="Women">Women</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold uppercase text-[11px]">Product Price / Starting Price (PKR) *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={pPrice}
                      onChange={(e) => setPPrice(Number(e.target.value))}
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5 font-bold"
                    />
                  </div>

                  <div className="flex flex-wrap items-end gap-4 pb-1">
                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pAvailable}
                        onChange={(e) => setPAvailable(e.target.checked)}
                        className="accent-brand-gold w-4 h-4"
                      />
                      Available
                    </label>
                    <label className="flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pFeatured}
                        onChange={(e) => setPFeatured(e.target.checked)}
                        className="accent-brand-gold w-4 h-4"
                      />
                      Featured
                    </label>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold uppercase text-[11px]">Perfume Description</label>
                    <textarea
                      rows={2}
                      value={pDesc}
                      onChange={(e) => setPDesc(e.target.value)}
                      placeholder="Describe this custom fragrance..."
                      className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                    />
                  </div>

                  {/* Main Image (#1) & Additional Images */}
                  <div className="sm:col-span-2 space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="font-bold uppercase text-[11px] block">
                          Main Perfume Image &amp; Additional Images ({pImages.length})
                        </label>
                        <span className="text-[10px] text-brand-espresso/60">
                          First image (#1) is automatically treated as the Main Perfume Image.
                        </span>
                      </div>
                      <div>
                        <input
                          ref={perfumeFileRef}
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleUploadPerfumeImages}
                        />
                        <button
                          type="button"
                          onClick={() => perfumeFileRef.current?.click()}
                          disabled={pUploading}
                          className="bg-brand-black text-brand-gold px-3.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" /> {pUploading ? "Uploading..." : "Upload Perfume Images"}
                        </button>
                      </div>
                    </div>

                    {pImages.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {pImages.map((img, i) => (
                          <div
                            key={i}
                            className={`relative w-20 rounded-xl overflow-hidden border p-1 bg-white ${
                              i === 0 ? "border-brand-gold ring-2 ring-brand-gold/40" : "border-brand-beige"
                            }`}
                          >
                            <div className="relative aspect-square rounded-lg overflow-hidden">
                              <Image src={img} alt="Perfume" fill className="object-cover" />
                              {i === 0 && (
                                <span className="absolute top-1 left-1 bg-brand-gold text-brand-black text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                                  Main
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-1">
                              <button
                                type="button"
                                disabled={i === 0}
                                onClick={() =>
                                  setPImages((prev) => {
                                    const target = prev[i];
                                    return [target, ...prev.filter((_, idx) => idx !== i)];
                                  })
                                }
                                className="text-[9px] font-bold text-brand-gold-dark disabled:opacity-30"
                              >
                                Make Main
                              </button>
                              <button
                                type="button"
                                onClick={() => setPImages((prev) => prev.filter((_, idx) => idx !== i))}
                                className="text-[10px] font-bold text-rose-600"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* SECTION B: COMPLETE PERFUME NOTES MANAGEMENT */}
                <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-brand-gold/30 space-y-4">
                  <h4 className="font-serif font-bold text-sm text-brand-black uppercase">
                    B. Complete Perfume Notes Management
                  </h4>

                  <NotesTagInput
                    label="Top Notes"
                    notes={pTopNotes}
                    onChange={setPTopNotes}
                    placeholder="Type a note (e.g. Bergamot, Saffron) and press Enter or Add..."
                  />
                  <NotesTagInput
                    label="Middle / Heart Notes"
                    notes={pMiddleNotes}
                    onChange={setPMiddleNotes}
                    placeholder="Type a note (e.g. Rose, Jasmine) and press Enter or Add..."
                  />
                  <NotesTagInput
                    label="Base Notes"
                    notes={pBaseNotes}
                    onChange={setPBaseNotes}
                    placeholder="Type a note (e.g. Oud, Musk, Amber, Vanilla, Sandalwood)..."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[11px]">Fragrance Character</label>
                      <input
                        type="text"
                        value={pCharacter}
                        onChange={(e) => setPCharacter(e.target.value)}
                        placeholder="e.g. Warm Spicy, Fresh Woody"
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[11px]">Longevity</label>
                      <input
                        type="text"
                        value={pLongevity}
                        onChange={(e) => setPLongevity(e.target.value)}
                        placeholder="e.g. 16 - 24 Hours"
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[11px]">Sillage</label>
                      <input
                        type="text"
                        value={pSillage}
                        onChange={(e) => setPSillage(e.target.value)}
                        placeholder="e.g. Heavy / Radiant"
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[11px]">Scent Description</label>
                      <input
                        type="text"
                        value={pScentDesc}
                        onChange={(e) => setPScentDesc(e.target.value)}
                        placeholder="Brief scent profile summary"
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="font-bold uppercase text-[11px]">Additional Information</label>
                      <textarea
                        rows={2}
                        value={pAdditionalInfo}
                        onChange={(e) => setPAdditionalInfo(e.target.value)}
                        placeholder="Additional blending or wearing notes..."
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsPerfumeModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-brand-beige font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-7 py-2.5 rounded-xl font-serif font-bold uppercase tracking-wider"
                  >
                    Save Custom Perfume
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: ADD / EDIT PERFUME SIZE
         ======================================================== */}
      {isSizeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-brand-beige/40 pb-3">
              <h3 className="font-serif font-bold text-lg text-brand-black">
                {editingSize ? "Edit Perfume Size" : "Add Final Perfume Size"}
              </h3>
              <button type="button" onClick={() => setIsSizeModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSize} className="space-y-3 text-xs">
              <div>
                <label className="font-bold uppercase block mb-1">Size in ML *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={szMl}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSzMl(val);
                    if (!editingSize) setSzLabel(`${val} ML`);
                  }}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-bold"
                />
              </div>
              <div>
                <label className="font-bold uppercase block mb-1">Display Label *</label>
                <input
                  type="text"
                  required
                  value={szLabel}
                  onChange={(e) => setSzLabel(e.target.value)}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="font-bold uppercase block mb-1">Base Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={szPrice}
                  onChange={(e) => setSzPrice(Number(e.target.value))}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-bold"
                />
              </div>
              <div>
                <label className="font-bold uppercase block mb-1">Optional Description</label>
                <textarea
                  rows={2}
                  value={szDesc}
                  onChange={(e) => setSzDesc(e.target.value)}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={szAvailable}
                  onChange={(e) => setSzAvailable(e.target.checked)}
                  className="accent-brand-gold"
                />
                Available for customers
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsSizeModalOpen(false)} className="px-4 py-2 rounded-xl border border-brand-beige">
                  Cancel
                </button>
                <button type="submit" className="bg-brand-black text-brand-gold px-5 py-2 rounded-xl font-bold uppercase">
                  Save Size
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: ADD / EDIT OIL CONCENTRATION FOR A SIZE
         ======================================================== */}
      {isOilModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-brand-beige/40 pb-3">
              <h3 className="font-serif font-bold text-lg text-brand-black">
                {editingOil ? `Edit Concentration (${oilSizeMl} ML)` : `Add Concentration for ${oilSizeMl} ML`}
              </h3>
              <button type="button" onClick={() => setIsOilModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveOil} className="space-y-3 text-xs">
              <div>
                <label className="font-bold uppercase block mb-1">Oil Quantity (ML) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={oilQtyMl}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setOilQtyMl(val);
                    if (!editingOil) setOilQtyLabel(`${val} ML Concentrate`);
                  }}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-bold"
                />
              </div>
              <div>
                <label className="font-bold uppercase block mb-1">Display Label *</label>
                <input
                  type="text"
                  required
                  value={oilQtyLabel}
                  onChange={(e) => setOilQtyLabel(e.target.value)}
                  placeholder="e.g. 12 ML Concentrate"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="font-bold uppercase block mb-1">Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={oilPrice}
                  onChange={(e) => setOilPrice(Number(e.target.value))}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-bold"
                />
              </div>
              <div>
                <label className="font-bold uppercase block mb-1">Optional Description</label>
                <textarea
                  rows={2}
                  value={oilDesc}
                  onChange={(e) => setOilDesc(e.target.value)}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={oilAvailable}
                  onChange={(e) => setOilAvailable(e.target.checked)}
                  className="accent-brand-gold"
                />
                Active &amp; Available
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsOilModalOpen(false)} className="px-4 py-2 rounded-xl border border-brand-beige">
                  Cancel
                </button>
                <button type="submit" className="bg-brand-black text-brand-gold px-5 py-2 rounded-xl font-bold uppercase">
                  Save Concentration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: ADD / EDIT PERFUME BOTTLE (PART 5)
         ======================================================== */}
      {isBottleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-brand-beige/40 pb-3">
              <h3 className="font-serif font-bold text-lg text-brand-black">
                {editingBottle ? "Edit Perfume Bottle" : "Add New Bottle Design"}
              </h3>
              <button type="button" onClick={() => setIsBottleModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveBottle} className="space-y-3 text-xs">
              <div>
                <label className="font-bold uppercase block mb-1">Bottle Name *</label>
                <input
                  type="text"
                  required
                  value={botName}
                  onChange={(e) => setBotName(e.target.value)}
                  placeholder="e.g. Crystal Square Magnetic Cap Flacon"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold uppercase">
                    Bottle Main Image (#1) &amp; Additional Images *
                  </label>
                  <div>
                    <input
                      ref={bottleFileRef}
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handleUploadBottleImages}
                    />
                    <button
                      type="button"
                      onClick={() => bottleFileRef.current?.click()}
                      disabled={botUploading}
                      className="bg-brand-black text-brand-gold px-3 py-1.5 rounded-xl font-bold flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" /> {botUploading ? "Uploading..." : "Upload Bottle Picture(s)"}
                    </button>
                  </div>
                </div>
                {botImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {botImages.map((img, i) => (
                      <div
                        key={i}
                        className={`relative w-16 h-16 rounded-xl overflow-hidden border ${
                          i === 0 ? "border-brand-gold ring-2 ring-brand-gold/40" : "border-brand-beige"
                        }`}
                      >
                        <Image src={img} alt="Bottle" fill className="object-cover" />
                        {i === 0 && (
                          <span className="absolute bottom-0 inset-x-0 bg-brand-gold text-brand-black text-[8px] font-bold text-center">
                            Main
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setBotImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-0.5 right-0.5 bg-rose-600 text-white rounded-full w-4 h-4 text-[10px]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold uppercase block mb-1">Bottle Capacity (ML) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={botCapacityMl}
                    onChange={(e) => setBotCapacityMl(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase block mb-1">Additional Bottle Price (PKR) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={botPrice}
                    onChange={(e) => setBotPrice(Number(e.target.value))}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase block mb-1">Display Order</label>
                <input
                  type="number"
                  value={botDisplayOrder}
                  onChange={(e) => setBotDisplayOrder(Number(e.target.value))}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>

              <div>
                <label className="font-bold uppercase block mb-1">Bottle Description</label>
                <textarea
                  rows={2}
                  value={botDesc}
                  onChange={(e) => setBotDesc(e.target.value)}
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                />
              </div>

              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={botAvailable}
                  onChange={(e) => setBotAvailable(e.target.checked)}
                  className="accent-brand-gold"
                />
                Available for customers
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsBottleModalOpen(false)} className="px-4 py-2 rounded-xl border border-brand-beige">
                  Cancel
                </button>
                <button type="submit" className="bg-brand-black text-brand-gold px-5 py-2 rounded-xl font-bold uppercase">
                  Save Bottle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
