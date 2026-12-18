"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FolderPlus,
  Edit2,
  Trash2,
  Plus,
  ChevronDown,
  ChevronRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Layers,
  X,
  ExternalLink,
  Tag,
  Upload,
} from "lucide-react";
import { HierarchicalCategory, SubcategoryConfig, ProductTypeConfig } from "@/types";
import { adminFetch, uploadAdminImages } from "@/lib/admin-fetch";

interface AdminCategoriesTabProps {
  onCategoryUpdated?: () => void;
}

export function AdminCategoriesTab({ onCategoryUpdated }: AdminCategoriesTabProps) {
  const [categories, setCategories] = useState<HierarchicalCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [expandedCatIds, setExpandedCatIds] = useState<Record<string, boolean>>({});

  // Modals state
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<HierarchicalCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catCustomLink, setCatCustomLink] = useState("");
  const [catDisplayOrder, setCatDisplayOrder] = useState<number>(1);
  const [catDesc, setCatDesc] = useState("");
  const [catImage, setCatImage] = useState("/images/products/imported-perfume.jpg");
  const [catBadge, setCatBadge] = useState("");
  const [catBadgeColor, setCatBadgeColor] = useState("#dc2626");
  const [isUploadingCatImg, setIsUploadingCatImg] = useState(false);
  const [catFeatured, setCatFeatured] = useState(false);
  const [catActive, setCatActive] = useState(true);

  // Subcategory Modal
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [subParentId, setSubParentId] = useState("");
  const [editingSub, setEditingSub] = useState<SubcategoryConfig | null>(null);
  const [subName, setSubName] = useState("");
  const [subSlug, setSubSlug] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subActive, setSubActive] = useState(true);

  // Product Type Modal
  const [isPtModalOpen, setIsPtModalOpen] = useState(false);
  const [ptParentId, setPtParentId] = useState("");
  const [ptSubId, setPtSubId] = useState("");
  const [ptName, setPtName] = useState("");
  const [ptSlug, setPtSlug] = useState("");

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (data.success && Array.isArray(data.categories)) {
        setCategories(data.categories);
        // Expand first two by default
        const initExpand: Record<string, boolean> = {};
        data.categories.forEach((c: HierarchicalCategory, idx: number) => {
          if (idx < 2) initExpand[c.id] = true;
        });
        setExpandedCatIds((prev) => (Object.keys(prev).length === 0 ? initExpand : prev));
      }
    } catch (err: any) {
      console.error("Failed to load categories:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const toggleExpand = (catId: string) => {
    setExpandedCatIds((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  // Open Main Category Modal
  const handleOpenCatModal = (cat?: HierarchicalCategory) => {
    setErrorMsg("");
    setSuccessMsg("");
    if (cat) {
      setEditingCat(cat);
      setCatName(cat.name);
      setCatSlug(cat.slug);
      setCatCustomLink(cat.customLink || "");
      setCatDisplayOrder(cat.displayOrder ?? 1);
      setCatDesc(cat.description || "");
      setCatImage(cat.image || "/images/products/imported-perfume.jpg");
      setCatBadge(cat.badge || "");
      setCatBadgeColor(cat.badgeColor || "#dc2626");
      setCatFeatured(Boolean(cat.featured));
      setCatActive(cat.isActive !== false);
    } else {
      setEditingCat(null);
      setCatName("");
      setCatSlug("");
      setCatCustomLink("");
      setCatDisplayOrder(categories.length + 1);
      setCatDesc("");
      setCatImage("/images/products/imported-perfume.jpg");
      setCatBadge("");
      setCatBadgeColor("#dc2626");
      setCatFeatured(false);
      setCatActive(true);
    }
    setIsCatModalOpen(true);
  };

  // Save Main Category
  const handleSaveMainCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!catName.trim()) {
      setErrorMsg("Category name is required.");
      return;
    }

    const payload = {
      id: editingCat?.id,
      name: catName.trim(),
      slug: catSlug.trim() || catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      customLink: catCustomLink.trim() || undefined,
      displayOrder: Number(catDisplayOrder) || 1,
      description: catDesc.trim(),
      image: catImage.trim(),
      badge: catBadge.trim() || undefined,
      badgeColor: catBadge.trim() ? catBadgeColor : undefined,
      featured: catFeatured,
      isActive: catActive,
    };

    try {
      const res = await adminFetch("/api/categories", {
        method: "POST",
        body: JSON.stringify({ categoryData: payload }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(editingCat ? "Category updated successfully!" : "Category created successfully!");
        setIsCatModalOpen(false);
        fetchCategories();
        onCategoryUpdated?.();
        window.dispatchEvent(new Event("sh_homepage_sections_updated"));
      } else {
        setErrorMsg(data.error || "Failed to save category.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error.");
    }
  };

  // Delete Main Category
  const handleDeleteCategory = async (cat: HierarchicalCategory) => {
    if (!confirm(`Are you sure you want to delete category '${cat.name}'?`)) return;
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await adminFetch(`/api/categories?id=${encodeURIComponent(cat.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Category '${cat.name}' deleted successfully.`);
        fetchCategories();
        onCategoryUpdated?.();
      } else {
        setErrorMsg(data.error || "Could not delete category.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error.");
    }
  };

  // Open Subcategory Modal
  const handleOpenSubModal = (parentId: string, sub?: SubcategoryConfig) => {
    setErrorMsg("");
    setSuccessMsg("");
    setSubParentId(parentId);
    if (sub) {
      setEditingSub(sub);
      setSubName(sub.name);
      setSubSlug(sub.slug);
      setSubDesc(sub.description || "");
      setSubActive(sub.isActive !== false);
    } else {
      setEditingSub(null);
      setSubName("");
      setSubSlug("");
      setSubDesc("");
      setSubActive(true);
    }
    setIsSubModalOpen(true);
  };

  // Save Subcategory
  const handleSaveSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!subName.trim()) {
      setErrorMsg("Subcategory name is required.");
      return;
    }

    const payload = {
      id: editingSub?.id,
      name: subName.trim(),
      slug: subSlug.trim() || subName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: subDesc.trim(),
      isActive: subActive,
    };

    try {
      const res = await adminFetch("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          level: "subcategory",
          parentId: subParentId,
          categoryData: payload,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(editingSub ? "Subcategory updated successfully!" : "Subcategory added successfully!");
        setIsSubModalOpen(false);
        fetchCategories();
        onCategoryUpdated?.();
      } else {
        setErrorMsg(data.error || "Failed to save subcategory.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error.");
    }
  };

  // Delete Subcategory
  const handleDeleteSubcategory = async (parentId: string, sub: SubcategoryConfig) => {
    if (!confirm(`Are you sure you want to delete subcategory '${sub.name}'?`)) return;
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await adminFetch(
        `/api/categories?level=subcategory&parentId=${encodeURIComponent(parentId)}&id=${encodeURIComponent(sub.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Subcategory '${sub.name}' deleted successfully.`);
        fetchCategories();
        onCategoryUpdated?.();
      } else {
        setErrorMsg(data.error || "Could not delete subcategory.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error.");
    }
  };

  // Open Product Type Modal
  const handleOpenPtModal = (parentId: string, subId: string) => {
    setPtParentId(parentId);
    setPtSubId(subId);
    setPtName("");
    setPtSlug("");
    setIsPtModalOpen(true);
  };

  // Save Product Type
  const handleSaveProductType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ptName.trim()) return;

    const payload = {
      name: ptName.trim(),
      slug: ptSlug.trim() || ptName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      isActive: true,
    };

    try {
      const res = await adminFetch("/api/categories", {
        method: "POST",
        body: JSON.stringify({
          level: "productType",
          parentId: ptParentId,
          subcategoryId: ptSubId,
          categoryData: payload,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsPtModalOpen(false);
        fetchCategories();
        onCategoryUpdated?.();
      } else {
        setErrorMsg(data.error || "Failed to save product type.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error.");
    }
  };

  // Delete Product Type
  const handleDeleteProductType = async (parentId: string, subId: string, ptId: string, ptName: string) => {
    if (!confirm(`Delete product type '${ptName}'?`)) return;
    try {
      const res = await adminFetch(
        `/api/categories?level=productType&parentId=${encodeURIComponent(parentId)}&subcategoryId=${encodeURIComponent(subId)}&id=${encodeURIComponent(ptId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        fetchCategories();
        onCategoryUpdated?.();
      } else {
        setErrorMsg(data.error || "Could not delete product type.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error.");
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-6 sm:p-8 space-y-6">
      {/* Header and Add Main Category Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-brand-beige/40 gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-brand-gold-dark block mb-0.5">
            Hierarchical Catalog Architecture
          </span>
          <h3 className="font-serif font-bold text-xl text-brand-black flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-gold" /> Category & Subcategory Management
          </h3>
          <p className="text-xs text-brand-espresso/70 mt-0.5">
            Organize main categories, nested subcategories, and 3rd level product types synced directly with frontend navigation.
          </p>
        </div>

        <button
          onClick={() => handleOpenCatModal()}
          className="bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black px-4 py-2.5 rounded-xl text-xs font-serif font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" /> Add Main Category
        </button>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Categories Tree */}
      {loading ? (
        <div className="py-12 text-center text-xs text-brand-espresso/50">
          Loading category hierarchy...
        </div>
      ) : categories.length > 0 ? (
        <div className="space-y-4">
          {categories.map((cat) => {
            const isExpanded = Boolean(expandedCatIds[cat.id]);
            const subCount = cat.subcategories?.length || 0;

            return (
              <div
                key={cat.id}
                className="border border-brand-beige/60 hover:border-brand-gold/50 rounded-2xl overflow-hidden transition-all bg-white shadow-sm"
              >
                {/* Main Category Header Row */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-brand-ivory-light/50 border-b border-brand-beige/30">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleExpand(cat.id)}
                      className="p-1.5 hover:bg-white rounded-lg text-brand-espresso/70 hover:text-brand-gold transition-colors"
                      title={isExpanded ? "Collapse" : "Expand"}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-brand-gold" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-brand-espresso/60" />
                      )}
                    </button>

                    <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-white border border-brand-beige/50 flex-shrink-0">
                      <Image
                        src={cat.image || "/images/products/imported-perfume.jpg"}
                        alt={cat.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-serif font-bold text-sm sm:text-base text-brand-black">
                          {cat.name}
                        </h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold-dark border border-brand-gold/30">
                          {cat.itemCount ?? 0} Products
                        </span>
                        {cat.featured && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Featured
                          </span>
                        )}
                        {!cat.isActive && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-brand-espresso/60 line-clamp-1">
                        Order: #{cat.displayOrder ?? "-"} • Link:{" "}
                        <code className="text-brand-gold-dark font-mono">
                          {cat.customLink || `/categories/${cat.slug}`}
                        </code>{" "}
                        • {subCount} Subcategories
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:self-center pl-9 sm:pl-0">
                    <button
                      onClick={() => handleOpenSubModal(cat.id)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold-dark border border-brand-gold/30 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Subcategory
                    </button>

                    <button
                      onClick={() => handleOpenCatModal(cat)}
                      className="p-1.5 hover:bg-white text-brand-espresso/70 hover:text-brand-gold rounded-lg transition-colors border border-transparent hover:border-brand-beige"
                      title="Edit Category"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteCategory(cat)}
                      className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <Link
                      href={cat.customLink || `/categories/${cat.slug}`}
                      target="_blank"
                      className="p-1.5 hover:bg-white text-brand-espresso/70 hover:text-brand-gold rounded-lg transition-colors"
                      title="View on Storefront"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Subcategories Container */}
                {isExpanded && (
                  <div className="p-4 sm:p-5 space-y-3 bg-white">
                    {subCount > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {cat.subcategories.map((sub) => {
                          const ptCount = sub.productTypes?.length || 0;

                          return (
                            <div
                              key={sub.id}
                              className="p-3.5 rounded-xl border border-brand-beige/50 bg-brand-ivory-light/30 hover:border-brand-gold/40 transition-all space-y-2.5"
                            >
                              <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-2">
                                    <span className="font-serif font-bold text-xs sm:text-sm text-brand-black">
                                      {sub.name}
                                    </span>
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-brand-beige/40 text-brand-espresso">
                                      {sub.itemCount ?? 0}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-brand-espresso/60 font-mono">
                                    slug: {sub.slug}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleOpenPtModal(cat.id, sub.id)}
                                    className="px-2 py-1 bg-white hover:bg-brand-gold/15 text-brand-espresso/80 text-[10px] font-bold rounded border border-brand-beige/60 flex items-center gap-1"
                                    title="Add 3rd-level Product Type"
                                  >
                                    <Plus className="w-2.5 h-2.5" /> Type
                                  </button>
                                  <button
                                    onClick={() => handleOpenSubModal(cat.id, sub)}
                                    className="p-1 hover:bg-white text-brand-espresso/60 hover:text-brand-gold rounded"
                                    title="Edit Subcategory"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteSubcategory(cat.id, sub)}
                                    className="p-1 hover:bg-rose-50 text-rose-500 rounded"
                                    title="Delete Subcategory"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>

                              {/* 3rd Level Product Types Pills */}
                              {ptCount > 0 && (
                                <div className="pt-2 border-t border-brand-beige/30 flex flex-wrap gap-1.5 items-center">
                                  <span className="text-[9px] uppercase font-bold text-brand-espresso/50 flex items-center gap-1">
                                    <Tag className="w-2.5 h-2.5" /> Types:
                                  </span>
                                  {sub.productTypes!.map((pt) => (
                                    <span
                                      key={pt.id}
                                      className="inline-flex items-center gap-1 text-[10px] bg-white border border-brand-beige/70 text-brand-espresso px-2 py-0.5 rounded-md"
                                    >
                                      <span>{pt.name}</span>
                                      <button
                                        onClick={() => handleDeleteProductType(cat.id, sub.id, pt.id, pt.name)}
                                        className="text-brand-espresso/40 hover:text-rose-600 ml-0.5"
                                        title="Delete type"
                                      >
                                        ×
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-4 text-center text-xs text-brand-espresso/50">
                        No subcategories under {cat.name} yet. Click &quot;Add Subcategory&quot; to create one.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-xs text-brand-espresso/50">
          No categories found. Click &quot;Add Main Category&quot; above to create one.
        </div>
      )}

      {/* ── MODAL 1: ADD / EDIT MAIN CATEGORY ────────────────────────── */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setIsCatModalOpen(false)}
              className="absolute right-5 top-5 text-brand-espresso/50 hover:text-brand-black"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif font-bold text-xl text-brand-black">
              {editingCat ? "Edit Main Category" : "Add New Main Category"}
            </h3>

            <form onSubmit={handleSaveMainCategory} className="space-y-4 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (!editingCat) {
                      setCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                    }
                  }}
                  placeholder="e.g. Skin Care, Hair Care, Fragrances"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    placeholder="e.g. skin-care"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={catDisplayOrder}
                    onChange={(e) => setCatDisplayOrder(Number(e.target.value) || 1)}
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Custom Destination Link (Optional)
                </label>
                <input
                  type="text"
                  value={catCustomLink}
                  onChange={(e) => setCatCustomLink(e.target.value)}
                  placeholder="e.g. /custom-perfume (leave blank for /categories/[slug])"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-mono"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Brief description for category banner and SEO"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1.5">
                  Circular Category Image *
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <div className="relative w-16 h-16 rounded-full overflow-hidden border border-neutral-300 bg-[#F3F2EE] flex-shrink-0">
                    <Image
                      src={catImage || "/images/products/imported-perfume.jpg"}
                      alt="Category preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-bold uppercase tracking-wider cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingCatImg ? "Uploading..." : "Upload Image"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const files = e.target.files;
                          if (!files || files.length === 0) return;
                          try {
                            setIsUploadingCatImg(true);
                            const urls = await uploadAdminImages(files, "categories");
                            if (urls[0]) setCatImage(urls[0]);
                          } catch (err: any) {
                            setErrorMsg(err?.message || "Image upload failed.");
                          } finally {
                            setIsUploadingCatImg(false);
                            e.target.value = "";
                          }
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={catImage}
                      onChange={(e) => setCatImage(e.target.value)}
                      placeholder="/images/categories/..."
                      className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 focus:outline-none focus:border-brand-gold font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Promotional Badge (Optional)
                  </label>
                  <input
                    type="text"
                    value={catBadge}
                    onChange={(e) => setCatBadge(e.target.value)}
                    placeholder="e.g. NEW, SAVE (leave blank to hide)"
                    className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 focus:outline-none focus:border-brand-gold"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                    Badge Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={catBadgeColor}
                      onChange={(e) => setCatBadgeColor(e.target.value)}
                      className="w-10 h-9 rounded border border-brand-beige cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-brand-espresso/70">{catBadgeColor}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={catFeatured}
                    onChange={(e) => setCatFeatured(e.target.checked)}
                    className="accent-brand-gold rounded"
                  />
                  <span className="font-semibold text-brand-black">Featured on Homepage</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={catActive}
                    onChange={(e) => setCatActive(e.target.checked)}
                    className="accent-brand-gold rounded"
                  />
                  <span className="font-semibold text-brand-black">Active</span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  className="flex-1 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                >
                  {editingCat ? "Update Category" : "Save Category"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-5 py-3 bg-brand-ivory-light text-brand-espresso rounded-xl font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: ADD / EDIT SUBCATEGORY ─────────────────────────── */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setIsSubModalOpen(false)}
              className="absolute right-5 top-5 text-brand-espresso/50 hover:text-brand-black"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif font-bold text-xl text-brand-black">
              {editingSub ? "Edit Subcategory" : "Add New Subcategory"}
            </h3>

            <form onSubmit={handleSaveSubcategory} className="space-y-4 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Subcategory Name *
                </label>
                <input
                  type="text"
                  required
                  value={subName}
                  onChange={(e) => {
                    setSubName(e.target.value);
                    if (!editingSub) {
                      setSubSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                    }
                  }}
                  placeholder="e.g. Face Wash, Hair Color Shampoos, French Perfumes"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-medium"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Subcategory Slug
                </label>
                <input
                  type="text"
                  value={subSlug}
                  onChange={(e) => setSubSlug(e.target.value)}
                  placeholder="e.g. face-wash"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold font-mono"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={subDesc}
                  onChange={(e) => setSubDesc(e.target.value)}
                  placeholder="Optional brief description"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-3 focus:outline-none focus:border-brand-gold"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="subActive"
                  checked={subActive}
                  onChange={(e) => setSubActive(e.target.checked)}
                  className="accent-brand-gold rounded"
                />
                <label htmlFor="subActive" className="font-semibold text-brand-black cursor-pointer">
                  Active (visible in dropdowns & filters)
                </label>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  className="flex-1 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-3 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                >
                  {editingSub ? "Update Subcategory" : "Save Subcategory"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsSubModalOpen(false)}
                  className="px-5 py-3 bg-brand-ivory-light text-brand-espresso rounded-xl font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: ADD PRODUCT TYPE (3RD LEVEL) ─────────────────────── */}
      {isPtModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-brand-gold/40 max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setIsPtModalOpen(false)}
              className="absolute right-5 top-5 text-brand-espresso/50 hover:text-brand-black"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif font-bold text-lg text-brand-black">
              Add 3rd-Level Product Type
            </h3>
            <p className="text-xs text-brand-espresso/60">
              E.g. Charcoal Face Wash, 24K Gold Serum, Moroccan Argan Oil.
            </p>

            <form onSubmit={handleSaveProductType} className="space-y-3 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Product Type Name *
                </label>
                <input
                  type="text"
                  required
                  value={ptName}
                  onChange={(e) => {
                    setPtName(e.target.value);
                    setPtSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                  }}
                  placeholder="e.g. Charcoal Face Wash"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 focus:outline-none focus:border-brand-gold font-medium"
                />
              </div>

              <div>
                <label className="font-bold uppercase tracking-wider text-brand-black block mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={ptSlug}
                  onChange={(e) => setPtSlug(e.target.value)}
                  placeholder="e.g. charcoal-face-wash"
                  className="w-full bg-brand-ivory-light border border-brand-beige rounded-xl p-2.5 focus:outline-none focus:border-brand-gold font-mono"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black py-2.5 rounded-xl font-serif font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Add Type
                </button>
                <button
                  type="button"
                  onClick={() => setIsPtModalOpen(false)}
                  className="px-4 py-2.5 bg-brand-ivory-light text-brand-espresso rounded-xl font-bold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
