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
  X,
  ToggleLeft,
  ToggleRight,
  FlaskConical,
} from "lucide-react";
import { Product, TesterSet, TesterSetItem } from "@/types";
import { getAllProducts, syncProductsFromServer } from "@/lib/store";
import { adminFetch, uploadAdminImages } from "@/lib/admin-fetch";
import { formatPrice } from "@/lib/utils";

export function AdminTesterSetsTab() {
  const [testerSets, setTesterSets] = useState<Array<TesterSet & { stockStatus?: any }>>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [collectionFilter, setCollectionFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<TesterSet | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [collection, setCollection] = useState<"Arabic Perfume" | "French Perfume" | "Mixed">("Mixed");
  const [images, setImages] = useState<string[]>([]);
  const [items, setItems] = useState<TesterSetItem[]>([]);
  const [bundlePrice, setBundlePrice] = useState<number>(2500);
  const [originalPrice, setOriginalPrice] = useState<number>(0);
  const [stockQty, setStockQty] = useState<number>(20);
  const [isAvailable, setIsAvailable] = useState(true);
  const [packagingDetails, setPackagingDetails] = useState("Luxury Velvet-Lined Tester Discovery Box");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);

  const [pickerSearch, setPickerSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const boxFileRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadTesterSets = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/tester-sets", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setTesterSets(data.testerSets || []);
      }
    } catch (e) {
      console.error("Load tester sets error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setProducts(getAllProducts());
    syncProductsFromServer(true).then(setProducts);
    loadTesterSets();
  }, []);

  const perfumeCatalog = products.filter(
    (p) =>
      p.isCustomizable ||
      p.customPerfumeType ||
      p.categorySlug?.includes("perfume") ||
      p.category?.toLowerCase().includes("perfume") ||
      p.category?.toLowerCase().includes("fragrance") ||
      p.category?.toLowerCase().includes("attar")
  );

  const openAddSet = () => {
    setEditingSet(null);
    setName("");
    setDescription("");
    setCollection("Mixed");
    setImages([]);
    setItems([]);
    setBundlePrice(2500);
    setOriginalPrice(0);
    setStockQty(20);
    setIsAvailable(true);
    setPackagingDetails("Luxury Velvet-Lined Tester Discovery Box");
    setIsFeatured(false);
    setIsBestSeller(false);
    setPickerSearch("");
    setIsModalOpen(true);
  };

  const openEditSet = (s: TesterSet) => {
    setEditingSet(s);
    setName(s.name);
    setDescription(s.description || "");
    setCollection(s.collection);
    setImages(s.images?.length ? [...s.images] : s.coverImage ? [s.coverImage] : []);
    setItems(s.items ? [...s.items] : []);
    setBundlePrice(s.bundlePrice);
    setOriginalPrice(s.originalPrice ?? 0);
    setStockQty(s.stockQuantity);
    setIsAvailable(s.isAvailable);
    setPackagingDetails(s.packagingDetails || "");
    setIsFeatured(Boolean(s.isFeatured));
    setIsBestSeller(Boolean(s.isBestSeller));
    setPickerSearch("");
    setIsModalOpen(true);
  };

  const handleUploadBoxImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const urls = await uploadAdminImages(files, "testers");
      setImages((prev) => [...prev, ...urls]);
    } catch (err: any) {
      showNotice(err?.message || "Upload failed.", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleUploadTesterItemImage = async (idx: number, files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const urls = await uploadAdminImages(files, "testers");
      if (urls[0]) {
        setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, imageUrl: urls[0] } : it)));
      }
    } catch (err: any) {
      showNotice(err?.message || "Tester image upload failed.", "error");
    }
  };

  const handleAddPerfumeToTesterSet = (p: Product) => {
    setItems((prev) => [
      ...prev,
      {
        productId: p.id,
        productSlug: p.slug,
        productName: p.name,
        imageUrl: p.images?.[0],
        sizeMl: 5,
        sizeLabel: "5 ML",
        quantity: 1,
        unitPrice: undefined,
      },
    ]);
  };

  const handleUpdateTesterItem = (idx: number, patch: Partial<TesterSetItem>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const nextSizeMl = patch.sizeMl !== undefined ? patch.sizeMl : it.sizeMl;
        return {
          ...it,
          ...patch,
          sizeLabel: patch.sizeLabel ?? (patch.sizeMl !== undefined ? `${nextSizeMl} ML` : it.sizeLabel),
        };
      })
    );
  };

  const handleSaveTesterSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showNotice("Tester Set name is required.", "error");
      return;
    }
    if (items.length === 0) {
      showNotice("Please select at least one perfume to include in this tester box.", "error");
      return;
    }

    try {
      const cover = images[0] || items[0]?.imageUrl || "/images/products/custom-perfume.jpg";
      const totalTesters = items.reduce((sum, it) => sum + Math.max(1, it.quantity), 0);

      const res = await adminFetch("/api/tester-sets", {
        method: "POST",
        body: JSON.stringify({
          id: editingSet?.id,
          slug: editingSet?.slug,
          name: name.trim(),
          description: description.trim(),
          collection,
          coverImage: cover,
          images: images.length > 0 ? images : [cover],
          items,
          testerCount: totalTesters,
          bundlePrice,
          originalPrice: originalPrice > bundlePrice ? originalPrice : undefined,
          stockQuantity: stockQty,
          isAvailable,
          packagingDetails: packagingDetails.trim() || undefined,
          isFeatured,
          isBestSeller,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      setIsModalOpen(false);
      await loadTesterSets();
      showNotice(`Tester Set "${name.trim()}" saved!`);
    } catch (err: any) {
      showNotice(err?.message || "Failed to save tester set.", "error");
    }
  };

  const handleDeleteSet = async (s: TesterSet) => {
    if (!confirm(`Delete tester set "${s.name}"?`)) return;
    const res = await adminFetch(`/api/tester-sets?id=${encodeURIComponent(s.id)}`, { method: "DELETE" });
    if (res.ok) {
      await loadTesterSets();
      showNotice(`Deleted "${s.name}".`);
    }
  };

  const handleToggleSetActive = async (s: TesterSet) => {
    const res = await adminFetch("/api/tester-sets", {
      method: "POST",
      body: JSON.stringify({ ...s, isAvailable: !s.isAvailable }),
    });
    if (res.ok) {
      await loadTesterSets();
      showNotice(`"${s.name}" is now ${!s.isAvailable ? "Active" : "Inactive"}.`);
    }
  };

  const filteredSets = testerSets.filter((s) => {
    if (collectionFilter !== "ALL" && s.collection !== collectionFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.items.some((it) => it.productName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const pickerPerfumes = perfumeCatalog.filter((p) => {
    if (!pickerSearch.trim()) return true;
    const q = pickerSearch.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
  });

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold-dark block mb-1">
            Perfume Discovery & Sample Boxes
          </span>
          <h3 className="font-serif font-bold text-2xl text-brand-black flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-brand-gold" /> Perfume Tester Set Management
          </h3>
          <p className="text-xs text-brand-espresso/70 mt-1">
            Create customizable 3-piece, 5-piece, 6-piece, or 10-piece Perfume Tester Boxes with individual tester ML sizes, images, and pricing.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddSet}
          className="bg-brand-black text-brand-gold hover:bg-brand-gold hover:text-brand-black px-5 py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-2 self-start lg:self-auto"
        >
          <Plus className="w-4 h-4" /> Create Tester Set
        </button>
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

      <div className="flex flex-wrap gap-1.5 bg-brand-ivory-light p-2 rounded-2xl border border-brand-beige/60 text-xs">
        {["ALL", "French Perfume", "Arabic Perfume", "Mixed"].map((col) => (
          <button
            key={col}
            type="button"
            onClick={() => setCollectionFilter(col)}
            className={`px-3.5 py-1.5 rounded-xl font-bold ${
              collectionFilter === col ? "bg-brand-black text-brand-gold" : "text-brand-espresso/70 hover:bg-white"
            }`}
          >
            {col === "ALL" ? `All Tester Sets (${testerSets.length})` : col}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-brand-espresso/40 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search tester sets by name or included perfume..."
          className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-brand-gold"
        />
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-brand-espresso/60">Loading tester sets...</div>
      ) : filteredSets.length === 0 ? (
        <div className="py-12 text-center bg-brand-ivory-light/40 rounded-2xl border border-dashed border-brand-beige space-y-3">
          <FlaskConical className="w-8 h-8 text-brand-gold-dark mx-auto" />
          <p className="font-serif font-bold text-base text-brand-black">No Perfume Tester Sets Yet</p>
          <p className="text-xs text-brand-espresso/70 max-w-md mx-auto">
            Build discovery boxes containing any combination and number of perfumes from your catalog.
          </p>
          <button
            type="button"
            onClick={openAddSet}
            className="bg-brand-black text-brand-gold px-5 py-2.5 rounded-xl text-xs font-bold uppercase"
          >
            + Create First Tester Box
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSets.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-brand-beige/60 overflow-hidden bg-white shadow-sm flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-brand-ivory-light">
                <Image src={s.coverImage} alt={s.name} fill className="object-cover" />
                <span className="absolute top-3 left-3 bg-brand-black text-brand-gold text-[10px] font-bold px-2.5 py-1 rounded-full">
                  {s.collection} • {s.testerCount} Testers
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <h4 className="font-serif font-bold text-base text-brand-black">{s.name}</h4>
                  <p className="text-xs text-brand-espresso/70 line-clamp-2">{s.description}</p>
                  <div className="pt-1 space-y-0.5">
                    <span className="text-[10px] uppercase font-bold text-brand-gold-dark block">
                      Included Testers:
                    </span>
                    <ul className="text-[11px] text-brand-espresso/80 space-y-0.5 max-h-24 overflow-y-auto">
                      {s.items.map((it, idx) => (
                        <li key={`${it.productId}-${idx}`} className="truncate">
                          • {it.quantity}× {it.productName} ({it.sizeLabel})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-brand-beige/40 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="font-sans font-bold text-lg text-brand-black">
                        {formatPrice(s.bundlePrice)}
                      </span>
                      {s.originalPrice && s.originalPrice > s.bundlePrice && (
                        <span className="text-xs text-brand-espresso/45 line-through ml-2">
                          {formatPrice(s.originalPrice)}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-brand-espresso/70">Stock: {s.stockQuantity}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSetActive(s)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border ${
                        s.isAvailable
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-rose-50 text-rose-800 border-rose-200"
                      }`}
                    >
                      {s.isAvailable ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                      {s.isAvailable ? "Active" : "Inactive"}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditSet(s)}
                        className="p-1.5 rounded-lg hover:bg-brand-ivory-light text-brand-espresso/70 hover:text-brand-gold-dark"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSet(s)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-brand-espresso/70 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT TESTER SET MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div onClick={() => setIsModalOpen(false)} className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-brand-beige/60 space-y-6 my-8">
              <div className="flex items-center justify-between border-b border-brand-beige/40 pb-4">
                <div>
                  <h3 className="font-serif font-bold text-xl text-brand-black">
                    {editingSet ? `Edit Tester Set: ${editingSet.name}` : "Create Perfume Tester Set"}
                  </h3>
                  <p className="text-xs text-brand-espresso/70">
                    Add any number of perfumes from your catalog, configure each tester&apos;s ML size & quantity, and set box pricing.
                  </p>
                </div>
                <button type="button" onClick={() => setIsModalOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveTesterSet} className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
                <div className="lg:col-span-6 space-y-4">
                  <div className="space-y-3">
                    <div>
                      <label className="font-bold uppercase block mb-1">Tester Set Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. 5-Piece Royal Arabic Discovery Tester Box"
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase block mb-1">Collection *</label>
                      <select
                        value={collection}
                        onChange={(e) => setCollection(e.target.value as any)}
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 font-semibold"
                      >
                        <option value="French Perfume">French Perfume</option>
                        <option value="Arabic Perfume">Arabic Perfume</option>
                        <option value="Mixed">Mixed (Arabic & French)</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-bold uppercase block mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe this discovery set..."
                        className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                  </div>

                  {/* Box Images */}
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-brand-gold/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold uppercase text-[11px]">Tester Box Images ({images.length})</span>
                      <div>
                        <input
                          ref={boxFileRef}
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleUploadBoxImages}
                        />
                        <button
                          type="button"
                          onClick={() => boxFileRef.current?.click()}
                          disabled={uploading}
                          className="bg-brand-black text-brand-gold px-3 py-1.5 rounded-lg font-bold flex items-center gap-1"
                        >
                          <Upload className="w-3.5 h-3.5" /> {uploading ? "Uploading..." : "Upload Box Images"}
                        </button>
                      </div>
                    </div>
                    {images.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {images.map((img, i) => (
                          <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-brand-gold/40">
                            <Image src={img} alt="Tester Box" fill className="object-cover" />
                            <button
                              type="button"
                              onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                              className="absolute top-0.5 right-0.5 bg-rose-600 text-white rounded-full w-4 h-4 text-[10px]"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Pricing & Stock */}
                  <div className="p-4 rounded-2xl bg-brand-ivory-light/60 border border-brand-beige/60 grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Tester Set Price (PKR) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={bundlePrice}
                        onChange={(e) => setBundlePrice(Number(e.target.value))}
                        className="w-full bg-emerald-50 border border-emerald-400 rounded-xl p-2.5 font-bold text-emerald-900"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Original Price (Optional)</label>
                      <input
                        type="number"
                        min={0}
                        value={originalPrice}
                        onChange={(e) => setOriginalPrice(Number(e.target.value))}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Available Stock *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={stockQty}
                        onChange={(e) => setStockQty(Number(e.target.value))}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5 font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] block mb-1">Packaging Details</label>
                      <input
                        type="text"
                        value={packagingDetails}
                        onChange={(e) => setPackagingDetails(e.target.value)}
                        className="w-full bg-white border border-brand-beige rounded-xl p-2.5"
                      />
                    </div>
                    <div className="col-span-2 flex flex-wrap gap-4 pt-1">
                      <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                        <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
                        Active & Available
                      </label>
                      <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                        <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                        Featured
                      </label>
                      <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                        <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} />
                        Best Seller
                      </label>
                    </div>
                  </div>
                </div>

                {/* Right: Selected Testers & Perfume Catalog */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="p-4 rounded-2xl border border-brand-gold/40 bg-[#FAF8F5] space-y-3">
                    <h4 className="font-serif font-bold text-sm text-brand-black flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-brand-gold-dark" /> Included Perfumes ({items.length} selections,{" "}
                        {items.reduce((s, it) => s + it.quantity, 0)} total testers)
                      </span>
                    </h4>

                    {items.length > 0 && (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {items.map((it, idx) => (
                          <div
                            key={`${it.productId}-${idx}`}
                            className="p-2.5 rounded-xl bg-white border border-brand-beige/60 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {it.imageUrl && (
                                  <div className="relative w-9 h-9 rounded-lg overflow-hidden border border-brand-beige/50 flex-shrink-0">
                                    <Image src={it.imageUrl} alt={it.productName} fill className="object-cover" />
                                  </div>
                                )}
                                <p className="font-bold text-brand-black truncate">{it.productName}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                                className="text-rose-600 text-xs font-bold px-1.5"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[9px] uppercase font-bold text-brand-espresso/60 block">ML Size</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={it.sizeMl}
                                  onChange={(e) => handleUpdateTesterItem(idx, { sizeMl: Number(e.target.value) })}
                                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-lg px-2 py-1 text-xs font-bold"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] uppercase font-bold text-brand-espresso/60 block">Quantity</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={it.quantity}
                                  onChange={(e) => handleUpdateTesterItem(idx, { quantity: Number(e.target.value) })}
                                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-lg px-2 py-1 text-xs font-bold"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] uppercase font-bold text-brand-espresso/60 block">Tester Image</label>
                                <label className="block bg-brand-black text-brand-gold text-[10px] font-bold text-center py-1 px-2 rounded-lg cursor-pointer">
                                  Upload
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleUploadTesterItemImage(idx, e.target.files)}
                                  />
                                </label>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="relative pt-2 border-t border-brand-beige/40">
                      <Search className="w-3.5 h-3.5 text-brand-espresso/40 absolute left-3 top-5" />
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder="Search perfume catalog to add testers..."
                        className="w-full bg-white border border-brand-beige rounded-xl pl-8 pr-3 py-2 text-xs"
                      />
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                      {pickerPerfumes.slice(0, 40).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleAddPerfumeToTesterSet(p)}
                          className="w-full flex items-center justify-between gap-2 p-2 rounded-xl bg-white hover:bg-brand-gold/10 border border-brand-beige/40 text-left"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-brand-black truncate">{p.name}</p>
                            <p className="text-[10px] text-brand-espresso/60">
                              {p.customPerfumeType || p.category} • {p.brand}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold bg-brand-black text-brand-gold px-2 py-1 rounded-lg">
                            + Add Tester
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl border border-brand-beige font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-7 py-2.5 rounded-xl font-serif font-bold uppercase tracking-wider"
                    >
                      Save Tester Set
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
