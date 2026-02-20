import React, { useState } from "react";
import { createPortal } from "react-dom"; // ✅ Portal üçün import
import { X, AlertTriangle, Save, Plus } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

import TacInput from "@/admin/components/tactical/TacInput";
import TacTextarea from "@/admin/components/tactical/TacTextarea";
import TacCheckbox from "@/admin/components/tactical/TacCheckbox";

// --- UTILS ---
const toBool = (v) => !!v;

const parseCsv = (s) =>
  String(s || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const parseJsonArray = (s) => {
  const raw = String(s || "").trim();
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return raw
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  }
};

const slugify = (value) => {
  const s = String(value ?? "").trim().toLowerCase();
  if (!s) return "";
  const map = { ə: "e", ı: "i", ö: "o", ü: "u", ş: "s", ç: "c", ğ: "g" };
  const normalized = s
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("");
  return normalized
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

export default function ProductModal({ open, initial, onClose, onSaved, upsertProduct }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const [form, setForm] = useState(() => ({
    id: initial?.id ?? "",
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    price: initial?.price ?? 0,
    compareAtPrice: initial?.compareAtPrice ?? "",
    stock: initial?.stock ?? 0,
    category: initial?.category ?? "",
    brand: initial?.brand ?? "",
    shortDescription: initial?.shortDescription ?? "",
    metaTitle: initial?.metaTitle ?? "",
    metaDescription: initial?.metaDescription ?? "",
    tagsCsv: (initial?.tags || []).join(", "),
    imagesRaw: JSON.stringify(initial?.images || [], null, 2),
    isFeatured: toBool(initial?.isFeatured),
    isBestseller: toBool(initial?.isBestseller),
    isNew: toBool(initial?.isNew),
    isArchived: toBool(initial?.isArchived),
    createdAt: initial?.createdAt ?? "",
  }));

  if (!open) return null;

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const onNameChange = (nextName) => {
    setForm((p) => {
      const prevAuto = slugify(p.name);
      const nextAuto = slugify(nextName);
      const shouldAuto = !slugTouched && (!p.slug || p.slug === prevAuto);
      return { ...p, name: nextName, slug: shouldAuto ? nextAuto : p.slug };
    });
  };

  const onSlugChange = (nextSlug) => {
    setSlugTouched(true);
    set("slug", nextSlug);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");

      const effectiveSlug = String(form.slug || "").trim() || slugify(form.name);

      const payload = {
        ...form,
        slug: effectiveSlug,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice === "" ? null : Number(form.compareAtPrice),
        stock: Number(form.stock),
        tags: parseCsv(form.tagsCsv),
        images: parseJsonArray(form.imagesRaw),
      };

      const saved = upsertProduct(payload);
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      setError(err?.message || "Operation Failed");
    } finally {
      setSaving(false);
    }
  };

  // ✅ MODAL CONTENT-i DEYISHENE YIGIRIQ
  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 md:p-6">
      
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-zinc-900/80 dark:bg-black/80 backdrop-blur-sm transition-opacity" 
        onClick={onClose} 
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-5xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col max-h-[95vh] animate-in zoom-in-95 duration-200 rounded-none overflow-hidden">
        
        {/* --- HEADER --- */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-4">
            <div className="w-2 h-8 bg-accent shadow-[0_0_10px_rgba(212,244,88,0.4)]" />
            <div>
              <h2 className="text-2xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter leading-none">
                {initial?.id ? "Modify Protocol" : "Deploy New Unit"}
              </h2>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-1.5 h-1.5 bg-accent animate-pulse" />
                <span className="font-mono text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em]">
                  Store_Database_Config
                </span>
              </div>
            </div>
          </div>

          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* --- ERROR BANNER --- */}
        {error && (
          <div className="m-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 flex items-center gap-3 text-red-600 dark:text-red-400 font-mono text-xs font-bold uppercase tracking-wide">
            <AlertTriangle size={16} />
            {error}
          </div>
        )}

        {/* --- FORM BODY --- */}
        <form onSubmit={onSubmit} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-10 custom-scrollbar">
          
          {/* Section 1: Core Intel */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Core Intel</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TacInput label="Unit Designation (Name)" value={form.name} onChange={(e) => onNameChange(e.target.value)} required />
              <TacInput label="System Slug" value={form.slug} onChange={(e) => onSlugChange(e.target.value)} placeholder="auto-generated" required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TacInput label="Manufacturer (Brand)" value={form.brand} onChange={(e) => set("brand", e.target.value)} />
              <TacInput label="Class (Category)" value={form.category} onChange={(e) => set("category", e.target.value)} />
            </div>
          </div>

          {/* Section 2: Logistics */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Logistics & Value</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <TacInput type="number" step="0.01" label="Unit Cost ($)" value={form.price} onChange={(e) => set("price", e.target.value)} />
              <TacInput type="number" step="0.01" label="Compare Cost ($)" value={form.compareAtPrice} onChange={(e) => set("compareAtPrice", e.target.value)} placeholder="Optional" />
              <TacInput type="number" step="1" label="Inventory Level" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
            </div>
          </div>

          {/* Section 3: Details */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Briefing Data</span>
            </div>

            <TacTextarea label="Short Briefing (Description)" value={form.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} />
            <TacInput label="Tags (CSV)" value={form.tagsCsv} onChange={(e) => set("tagsCsv", e.target.value)} placeholder="STRENGTH, CARDIO, ELITE" />

            <div className="space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">
                Visual Intel (Images JSON)
              </div>
              <textarea
                className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-300 px-4 py-3 font-mono text-xs focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent transition-all rounded-none min-h-[120px]"
                value={form.imagesRaw}
                onChange={(e) => set("imagesRaw", e.target.value)}
                placeholder='["/assets/img1.png", "/assets/img2.png"]'
              />
            </div>
          </div>

          {/* Section 4: SEO */}
          <div className="space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="h-px w-8 bg-accent" />
              <span className="font-black italic text-zinc-900 dark:text-white uppercase text-lg tracking-tighter">Signal Optimization (SEO)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TacInput label="Meta Title" value={form.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} />
              <TacInput label="Meta Desc" value={form.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} />
            </div>
          </div>

          {/* Section 5: Status Flags */}
          <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-8">
            <TacCheckbox label="Featured Unit" checked={form.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
            <TacCheckbox label="Top Seller" checked={form.isBestseller} onChange={(e) => set("isBestseller", e.target.checked)} />
            <TacCheckbox label="New Arrival" checked={form.isNew} onChange={(e) => set("isNew", e.target.checked)} />
            <TacCheckbox label="Archived (Offline)" checked={form.isArchived} onChange={(e) => set("isArchived", e.target.checked)} />
          </div>
        </form>

        {/* --- FOOTER --- */}
        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end gap-4">
          <button
            onClick={onClose}
            className="px-8 py-4 font-bold uppercase text-xs tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={onSubmit}
            disabled={saving}
            className="group px-8 py-4 bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black font-black uppercase text-xs tracking-[0.2em] transition-all rounded-none flex items-center gap-3 disabled:opacity-50"
          >
            {saving ? (
              "Processing..."
            ) : initial?.id ? (
              <>Confirm Updates <Save size={16} /></>
            ) : (
              <>Initiate Deployment <Plus size={16} /></>
            )}
          </button>
        </div>

      </div>
    </div>
  );

  // ✅ BURADA YARATDIĞIMIZ MODAL CONTENT-i BODY-Ə GÖNDƏRİRİK
  return createPortal(modalContent, document.body);
}