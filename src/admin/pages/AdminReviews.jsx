// src/admin/pages/AdminReviews.jsx
import React, { useMemo, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  RefreshCcw,
  Eye,
  EyeOff,
  Trash2,
  MessageSquare,
  Star,
  X,
  AlertTriangle,
  Send,
} from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

import {
  listReviews,
  setReviewVisibility,
  deleteReview,
  replyToReview,
} from "@/admin/features/store/reviews/services/reviewsService";

// -----------------------------
// Small UI helpers (Hybrid design)
// -----------------------------
const Badge = ({ children }) => (
  <span className="font-mono text-[9px] md:text-[10px] uppercase border border-zinc-200 dark:border-zinc-800 px-2 py-0.5 text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900 font-bold shadow-sm">
    {children}
  </span>
);

const Stars = ({ value = 0 }) => {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div className="flex items-center gap-1 justify-end">
      {Array.from({ length: 5 }).map((_, i) => {
        const filled = i < Math.round(v);
        return (
          <div
            key={i}
            className={cx(
              "w-2.5 h-2.5 rotate-45 border transition-all duration-300",
              filled 
                ? "bg-accent border-accent shadow-[0_0_5px_rgba(212,244,88,0.5)]" 
                : "bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700"
            )}
          />
        );
      })}
    </div>
  );
};

const safeStr = (v) => String(v ?? "").trim();
const fmtDate = (iso) => {
  const d = new Date(iso || 0);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
};

// -----------------------------
// Drawer (Right-side, Tactical Portal)
// -----------------------------
function ReviewsDrawer({ open, review, onClose, onSaved }) {
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) {
      setNote("");
      setErr("");
    }
  }, [open]);

  if (!open || !review) return null;

  const productTitle =
    safeStr(review.product?.titleSnapshot) ||
    safeStr(review.product?.nameSnapshot) ||
    safeStr(review.productTitle) ||
    safeStr(review.productName) ||
    safeStr(review.product?.title) ||
    safeStr(review.product?.name) ||
    "Unknown Unit";

  const authorName = safeStr(review.user?.name) || safeStr(review.userName) || safeStr(review.authorName) || "—";
  const authorEmail = safeStr(review.user?.email) || safeStr(review.userEmail) || safeStr(review.email) || "—";
  const phone = safeStr(review.user?.phone) || safeStr(review.phone) || "—";
  const rating = Number(review.rating ?? 0);
  const comment = safeStr(review.comment) || safeStr(review.text) || safeStr(review.message) || "—";
  const isHidden = Boolean(review.isHidden ?? review.hidden ?? false);

  const onToggleVisibility = async () => {
    try {
      setSaving(true);
      setErr("");
      await setReviewVisibility(review.id, isHidden ? "visible" : "hidden");
      onSaved?.();
    } catch (e) {
      setErr(e?.message || "Operation failed.");
    } finally {
      setSaving(false);
    }
  };

  const onSendReply = async () => {
    const text = safeStr(note);
    if (!text) return;
    try {
      setSaving(true);
      setErr("");
      await replyToReview(review.id, text);
      setNote("");
      onSaved?.();
    } catch (e) {
      setErr(e?.message || "Reply failed.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if(!window.confirm("Protocol Delete?")) return;
    try {
      setSaving(true);
      setErr("");
      await deleteReview(review.id);
      onClose?.();
      onSaved?.();
    } catch (e) {
      setErr(e?.message || "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  const drawerContent = (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      <div className="absolute inset-0 bg-zinc-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="relative w-full max-w-[520px] h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-300">
        
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-start gap-4">
             <div className="w-1.5 h-12 bg-accent shadow-[0_0_10px_rgba(212,244,88,0.4)]" />
             <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400 font-bold">
                  Intel Detail // Monitor
                </div>
                <div className="text-xl md:text-2xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter leading-none mt-1 truncate max-w-[320px]">
                  {productTitle}
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <Badge>{isHidden ? "HIDDEN" : "VISIBLE"}</Badge>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-600">
                    {fmtDate(review.createdAt)}
                  </div>
                </div>
             </div>
          </div>

          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <X size={24} />
          </button>
        </div>

        {err && (
          <div className="m-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 flex items-center gap-3 text-red-600 dark:text-red-400 font-mono text-xs font-bold uppercase tracking-wide">
            <AlertTriangle size={16} />
            {err}
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">
          
          {/* Customer Card */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 p-5 shadow-sm">
            <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-bold mb-4 border-b border-zinc-100 dark:border-zinc-800 pb-2 flex items-center gap-2">
              <div className="w-1 h-1 bg-accent" /> Client Intel
            </div>
            <div className="grid grid-cols-2 gap-y-3 text-xs font-mono">
              <div className="text-zinc-400 uppercase tracking-widest text-[9px]">Name</div>
              <div className="text-right text-zinc-900 dark:text-white font-bold truncate">{authorName}</div>
              <div className="text-zinc-400 uppercase tracking-widest text-[9px]">Email</div>
              <div className="text-right text-zinc-600 dark:text-zinc-400 truncate">{authorEmail}</div>
              <div className="text-zinc-400 uppercase tracking-widest text-[9px]">Phone</div>
              <div className="text-right text-zinc-600 dark:text-zinc-400">{phone}</div>
            </div>
          </div>

          {/* Rating + Comment Card */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-bold">
                Rating Level
              </div>
              <Stars value={rating} />
            </div>
            <div className="font-mono text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap italic border-l-2 border-zinc-200 dark:border-zinc-700 pl-4">
              {comment}
            </div>
          </div>

          {/* Admin Operations Panel */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 p-5 space-y-6">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-bold">
                Operational Control
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={saving}
                  onClick={onToggleVisibility}
                  className={cx(
                    "px-4 py-2 border font-mono text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-2 shadow-sm",
                    isHidden
                      ? "border-accent text-accent hover:bg-accent hover:text-black shadow-[0_0_8px_rgba(212,244,88,0.2)]"
                      : "border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white"
                  )}
                >
                  {isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                  {isHidden ? "Show" : "Hide"}
                </button>

                <button
                  disabled={saving}
                  onClick={onDelete}
                  className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black font-mono text-[10px] uppercase tracking-widest font-bold transition-all shadow-sm"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Reply Input */}
            <div className="space-y-3">
               <div className="flex gap-0 shadow-sm">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Inject an admin response..."
                  className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 border-r-0 text-zinc-900 dark:text-white px-4 py-3 font-mono text-xs focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-colors rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                />
                <button
                  disabled={saving || !safeStr(note)}
                  onClick={onSendReply}
                  className="px-5 py-3 bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black font-black uppercase text-[10px] tracking-widest transition-all rounded-none disabled:opacity-50 flex items-center justify-center border border-accent shadow-sm"
                >
                  <Send size={14} />
                </button>
              </div>

              {/* Reply Preview */}
              <div className="p-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-accent shadow-sm">
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500 mb-2 font-bold">
                  Active Response Intel
                </div>
                <div className="font-mono text-xs text-zinc-600 dark:text-zinc-400 italic">
                  {safeStr(review.adminReply?.text) || "/// NO RESPONSE PROTOCOL RECORDED ///"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex justify-end">
          <button onClick={onClose} className="px-8 py-4 font-bold uppercase text-xs tracking-widest text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
            Close Panel
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(drawerContent, document.body);
}

// -----------------------------
// PAGE
// -----------------------------
export default function AdminReviews() {
  const [q, setQ] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [refresh, setRefresh] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [active, setActive] = useState(null);

  const rows = useMemo(() => {
    try {
      return listReviews({ q, visibility });
    } catch {
      return [];
    }
  }, [q, visibility, refresh]);

  const open = (r) => {
    setActive(r);
    setDrawerOpen(true);
  };

  const close = () => {
    setDrawerOpen(false);
    setActive(null);
  };

  const onSaved = () => setRefresh((x) => x + 1);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 transition-colors">
      
      {/* HEADER (Zirehli & Hibrid) */}
      <div className="relative border-l-[6px] border-accent pl-6 py-2 mb-8">
        <h1 className="text-5xl md:text-7xl lg:text-8xl font-black italic uppercase tracking-tighter leading-[0.85] text-zinc-900 dark:text-white">
          Reviews <span className="text-zinc-300 dark:text-zinc-700">Monitor</span>
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-4 md:gap-6">
          <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-accent flex items-center gap-2">
            <span className="w-2 h-2 rounded-none bg-accent animate-pulse shadow-[0_0_8px_rgba(212,244,88,0.4)]" />
            Sector_Store_Ops
          </div>
          <div className="hidden md:block h-px w-12 bg-zinc-200 dark:bg-zinc-800" />
          <div className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.3em] font-bold text-zinc-500 dark:text-zinc-400">
            Records_Detected: <span className="text-zinc-900 dark:text-white ml-1">[{rows.length}]</span>
          </div>
        </div>
      </div>

      {/* TOOLBAR (Tactical & Hybrid) */}
      <div className="flex flex-col xl:flex-row gap-6 items-stretch xl:items-center justify-between">
        
        {/* Search Input */}
        <div className="relative group w-full xl:max-w-md">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={16} className="text-zinc-400 dark:text-zinc-600 group-focus-within:text-accent transition-colors duration-300" />
          </div>
          <input
            type="text"
            placeholder="SCAN REVIEWS DATABASE..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white pl-12 pr-4 py-4 font-mono text-xs tracking-widest uppercase focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600 shadow-sm"
          />
          {q && (
            <div className="absolute bottom-0 left-0 h-px bg-accent animate-pulse w-full shadow-[0_0_10px_rgba(212,244,88,0.5)]" />
          )}
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm group">
            <div className="pl-4 pr-3 py-3.5 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 font-mono text-[10px] uppercase tracking-widest font-bold text-zinc-500">
               State
            </div>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="bg-transparent text-zinc-900 dark:text-white px-4 py-3.5 font-mono text-xs font-bold uppercase tracking-widest focus:outline-none cursor-pointer appearance-none min-w-[120px]"
            >
              <option value="all">ALL_STATES</option>
              <option value="visible" className="bg-white dark:bg-zinc-900">VISIBLE</option>
              <option value="hidden" className="bg-white dark:bg-zinc-900">HIDDEN</option>
            </select>
          </div>

          <button
            onClick={() => setRefresh((x) => x + 1)}
            className="group h-[50px] px-8 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 hover:border-accent hover:text-black dark:hover:text-black hover:bg-accent transition-all duration-300 rounded-none flex items-center gap-3 shadow-sm hover:shadow-[0_0_15px_rgba(212,244,88,0.3)]"
          >
            <RefreshCcw size={16} className="group-hover:rotate-180 transition-transform duration-500" />
            <span className="font-black uppercase tracking-[0.2em] text-[10px]">Sync_Data</span>
          </button>
        </div>
      </div>

      {/* GRID (Tactical Container) */}
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[9px] md:text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
          <div className="col-span-5">Unit Designation</div>
          <div className="col-span-2 text-right">Rating Level</div>
          <div className="col-span-3">Client Intel</div>
          <div className="col-span-1 text-center">State</div>
          <div className="col-span-1 text-right">Ops</div>
        </div>

        {/* Rows */}
        <div className="flex flex-col">
          {rows.length === 0 ? (
            <div className="p-20 text-center flex flex-col items-center justify-center gap-4 bg-zinc-50/50 dark:bg-zinc-900/20">
              <MessageSquare size={32} className="text-zinc-200 dark:text-zinc-800" />
              <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
                /// NO LOG RECORDS DETECTED ///
              </div>
            </div>
          ) : (
            rows.map((r) => {
              const productTitle = safeStr(r.product?.titleSnapshot) || safeStr(r.product?.nameSnapshot) || safeStr(r.productTitle) || safeStr(r.productName) || safeStr(r.product?.title) || safeStr(r.product?.name) || "Unknown Unit";
              const customer = safeStr(r.user?.name) || safeStr(r.userName) || safeStr(r.authorName) || "UNKNOWN_ENTITY";
              const hidden = Boolean(r.isHidden ?? r.hidden ?? false);

              return (
                <div
                  key={r.id}
                  className={cx(
                    "group grid grid-cols-12 gap-4 px-6 py-5 items-center border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all cursor-default",
                    hidden ? "opacity-50 grayscale hover:opacity-100 transition-opacity" : ""
                  )}
                >
                  <div className="col-span-5 min-w-0">
                    <div className="flex items-center gap-3">
                      <div className="font-black text-sm text-zinc-900 dark:text-white uppercase tracking-tight leading-none group-hover:text-accent transition-colors truncate">
                        {productTitle}
                      </div>
                      {hidden && <Badge>HIDDEN</Badge>}
                    </div>
                    <div className="font-mono text-[9px] md:text-[10px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest mt-1.5 flex items-center gap-2">
                      <div className="w-1 h-1 bg-zinc-200 dark:bg-zinc-800 group-hover:bg-accent transition-colors" />
                      {fmtDate(r.createdAt)}
                    </div>
                  </div>

                  <div className="col-span-2 text-right">
                    <Stars value={Number(r.rating ?? 0)} />
                  </div>

                  <div className="col-span-3 min-w-0">
                    <div className="font-mono text-[11px] font-bold text-zinc-600 dark:text-zinc-300 truncate group-hover:text-zinc-900 dark:group-hover:text-white transition-colors uppercase">{customer}</div>
                    <div className="font-mono text-[9px] text-zinc-400 dark:text-zinc-600 uppercase tracking-widest truncate mt-0.5 italic">
                      {safeStr(r.user?.email) || safeStr(r.email) || "---"}
                    </div>
                  </div>

                  <div className="col-span-1 text-center">
                    <span className={cx(
                      "font-mono text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 border",
                      hidden ? "border-zinc-200 dark:border-zinc-800 text-zinc-400" : "border-accent/40 text-accent bg-accent/5"
                    )}>
                      {hidden ? "HID" : "VIS"}
                    </span>
                  </div>

                  <div className="col-span-1 flex justify-end">
                    <button
                      onClick={() => open(r)}
                      className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-accent hover:bg-accent hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm hover:shadow-[0_0_15px_rgba(212,244,88,0.3)]"
                      title="Inspect Intel"
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Portal Drawer */}
      <ReviewsDrawer open={drawerOpen} review={active} onClose={close} onSaved={onSaved} />
    </div>
  );
}