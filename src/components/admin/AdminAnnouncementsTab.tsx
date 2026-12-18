"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Eye,
  Megaphone,
} from "lucide-react";
import {
  AnnouncementBarSettings,
  AnnouncementIconType,
  AnnouncementItem,
} from "@/types";
import { adminFetch } from "@/lib/admin-fetch";
import { AnnouncementMarqueeBar } from "@/components/layout/AnnouncementMarqueeBar";
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_ANNOUNCEMENT_SETTINGS,
} from "@/lib/data/announcements";

const ICON_OPTIONS: { value: AnnouncementIconType; label: string }[] = [
  { value: "sparkles", label: "Sparkles" },
  { value: "truck", label: "Delivery Truck" },
  { value: "map-pin", label: "Location Pin" },
  { value: "clock", label: "Clock / Hours" },
  { value: "gift", label: "Gift" },
  { value: "tag", label: "Offer Tag" },
  { value: "star", label: "Star" },
  { value: "none", label: "No Icon" },
];

export function AdminAnnouncementsTab() {
  const [items, setItems] = useState<AnnouncementItem[]>(DEFAULT_ANNOUNCEMENTS);
  const [settings, setSettings] = useState<AnnouncementBarSettings>(
    DEFAULT_ANNOUNCEMENT_SETTINGS
  );
  const [phoneDisplay, setPhoneDisplay] = useState("0321-2378401");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadAnnouncements = async () => {
    setLoading(true);
    try {
      const [annRes, setRes] = await Promise.all([
        fetch("/api/announcements", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/settings", { cache: "no-store" }).then((r) => r.json()),
      ]);
      if (annRes.success) {
        if (Array.isArray(annRes.items)) setItems(annRes.items);
        if (annRes.settings) setSettings(annRes.settings);
      }
      if (setRes.success && setRes.settings?.phoneDisplay) {
        setPhoneDisplay(setRes.settings.phoneDisplay);
      }
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to load announcements." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const orderedItems = items.map((item, idx) => ({
        ...item,
        displayOrder: idx + 1,
      }));
      const res = await adminFetch("/api/announcements", {
        method: "POST",
        body: JSON.stringify({ items: orderedItems, settings }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save announcements.");
      }
      setItems(data.items);
      setSettings(data.settings);
      setStatusMsg({
        type: "ok",
        text: "Top announcement marquee saved to database and published live!",
      });
      window.dispatchEvent(new Event("sh_announcements_updated"));
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to save announcements." });
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = () => {
    const nextItem: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      text: "NEW ARRIVALS AVAILABLE NOW — EXPLORE LUXURY SCENTS",
      icon: "sparkles",
      link: "/products",
      isActive: true,
      displayOrder: items.length + 1,
    };
    setItems([...items, nextItem]);
  };

  const moveItem = (idx: number, dir: "up" | "down") => {
    const target = dir === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setItems(copy.map((it, i) => ({ ...it, displayOrder: i + 1 })));
  };

  return (
    <div className="bg-white rounded-3xl border border-brand-beige/50 shadow-sm p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-beige/40 pb-5">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-brand-black flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-brand-gold" /> Top Navbar Announcement Marquee
          </h2>
          <p className="text-xs text-brand-espresso/70 mt-1">
            Control scrolling messages, icons, links, scheduling, direction, and speed. Your contact phone ({phoneDisplay}) always stays fixed on the right.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadAnnouncements}
            className="px-3.5 py-2.5 rounded-xl border border-brand-beige text-xs font-bold text-brand-espresso hover:border-brand-gold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-brand-black hover:bg-brand-gold text-brand-gold hover:text-brand-black font-serif font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save & Publish"}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusMsg.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Live Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-black flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-brand-gold-dark" /> Live Top Bar Preview
          </span>
          {!settings.isEnabled && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              Bar Currently Hidden on Storefront
            </span>
          )}
        </div>
        <div className="rounded-xl overflow-hidden border border-brand-gold/40 shadow-sm">
          <AnnouncementMarqueeBar
            items={items}
            settings={settings}
            phoneDisplay={phoneDisplay}
            previewMode
          />
        </div>
      </div>

      {/* Marquee Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-brand-ivory-light border border-brand-beige/60 text-xs">
        <label className="flex items-center gap-2.5 cursor-pointer select-none font-bold text-brand-black">
          <input
            type="checkbox"
            checked={settings.isEnabled}
            onChange={(e) => setSettings({ ...settings, isEnabled: e.target.checked })}
            className="accent-brand-gold w-4 h-4 rounded"
          />
          <span>Enable Top Marquee Bar</span>
        </label>

        <div>
          <label className="font-bold uppercase text-[10px] text-brand-espresso/70 block mb-1">
            Scroll Direction
          </label>
          <select
            value={settings.direction}
            onChange={(e) =>
              setSettings({
                ...settings,
                direction: e.target.value === "rtl" ? "rtl" : "ltr",
              })
            }
            className="w-full bg-white border border-brand-beige rounded-lg px-3 py-2 font-semibold"
          >
            <option value="ltr">Left to Right (Default)</option>
            <option value="rtl">Right to Left</option>
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="font-bold uppercase text-[10px] text-brand-espresso/70">
              Speed ({settings.speedSeconds}s / loop)
            </label>
            <span className="text-[10px] text-brand-gold-dark font-semibold">
              {settings.speedSeconds <= 18
                ? "Fast"
                : settings.speedSeconds <= 35
                ? "Smooth"
                : "Slow"}
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={60}
            step={2}
            value={settings.speedSeconds}
            onChange={(e) =>
              setSettings({ ...settings, speedSeconds: Number(e.target.value) || 28 })
            }
            className="w-full accent-brand-gold cursor-pointer"
          />
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer select-none font-semibold text-brand-black">
          <input
            type="checkbox"
            checked={settings.pauseOnHover}
            onChange={(e) => setSettings({ ...settings, pauseOnHover: e.target.checked })}
            className="accent-brand-gold w-4 h-4 rounded"
          />
          <span>Pause Scrolling on Hover</span>
        </label>
      </div>

      {/* Announcements List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif font-bold text-base text-brand-black">
            Announcement Messages ({items.length})
          </h3>
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2 rounded-xl bg-brand-gold hover:bg-brand-gold-dark text-brand-black hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Announcement
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-brand-espresso/60">
            Loading announcements...
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-xs text-brand-espresso/60 border border-dashed border-brand-beige rounded-2xl">
            No announcements yet. Click &quot;Add Announcement&quot; above to create one.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl border border-brand-beige/60 bg-brand-ivory-light/40 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-brand-black text-brand-gold font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>

                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) =>
                      setItems(
                        items.map((it) =>
                          it.id === item.id ? { ...it, text: e.target.value } : it
                        )
                      )
                    }
                    placeholder="Announcement text..."
                    className="flex-1 min-w-[220px] bg-white border border-brand-beige rounded-xl px-3 py-2 font-semibold text-brand-black focus:outline-none focus:border-brand-gold"
                  />

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, "up")}
                      className="p-2 rounded-lg bg-white border border-brand-beige hover:border-brand-gold disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, "down")}
                      className="p-2 rounded-lg bg-white border border-brand-beige hover:border-brand-gold disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>

                    <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-brand-beige cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={item.isActive !== false}
                        onChange={(e) =>
                          setItems(
                            items.map((it) =>
                              it.id === item.id ? { ...it, isActive: e.target.checked } : it
                            )
                          )
                        }
                        className="accent-brand-gold"
                      />
                      <span className="font-semibold">Active</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm("Delete this announcement?")) return;
                        setItems(items.filter((it) => it.id !== item.id));
                      }}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Delete Announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pl-0 sm:pl-9">
                  <div>
                    <label className="font-bold uppercase text-[10px] text-brand-espresso/60 block mb-1">
                      Optional Icon
                    </label>
                    <select
                      value={item.icon || "sparkles"}
                      onChange={(e) =>
                        setItems(
                          items.map((it) =>
                            it.id === item.id
                              ? { ...it, icon: e.target.value as AnnouncementIconType }
                              : it
                          )
                        )
                      }
                      className="w-full bg-white border border-brand-beige rounded-lg px-2.5 py-1.5"
                    >
                      {ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold uppercase text-[10px] text-brand-espresso/60 block mb-1">
                      Clickable Link (Optional)
                    </label>
                    <input
                      type="text"
                      value={item.link || ""}
                      onChange={(e) =>
                        setItems(
                          items.map((it) =>
                            it.id === item.id ? { ...it, link: e.target.value } : it
                          )
                        )
                      }
                      placeholder="/products or /custom-perfume"
                      className="w-full bg-white border border-brand-beige rounded-lg px-2.5 py-1.5 font-mono text-[11px]"
                    />
                  </div>

                  <div>
                    <label className="font-bold uppercase text-[10px] text-brand-espresso/60 block mb-1">
                      Start Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={item.startDate || ""}
                      onChange={(e) =>
                        setItems(
                          items.map((it) =>
                            it.id === item.id ? { ...it, startDate: e.target.value } : it
                          )
                        )
                      }
                      className="w-full bg-white border border-brand-beige rounded-lg px-2.5 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="font-bold uppercase text-[10px] text-brand-espresso/60 block mb-1">
                      End Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={item.endDate || ""}
                      onChange={(e) =>
                        setItems(
                          items.map((it) =>
                            it.id === item.id ? { ...it, endDate: e.target.value } : it
                          )
                        )
                      }
                      className="w-full bg-white border border-brand-beige rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
