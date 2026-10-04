// src/admin/features/store/reviews/components/ReviewsDrawer.jsx
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom"; // ✅ Portal üçün
import { X, Pencil, Trash2, CheckCircle2, ShieldCheck, ShieldX, Send } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

import * as reviewsService from "@/admin/features/store/reviews/services/reviewsService";
import * as productsService from "@/admin/features/store/products/services/productsService";

const LS_REVIEWS_KEY = "apexpro.store.reviews.v1";

const safeStr = (v) => String(v ?? "").trim();
const isBrowser = () => typeof window !== "undefined";

const readLS = (key, fallback) => {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const writeLS = (key, value) => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
};

const formatMoney = (cents, currency = "USD") => {
  const n = Number(cents || 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(n);
  } catch {
    return `$${n.toFixed(2)}`;
  }
};

// --- Tactical Star Row ---
const StarRow = ({ rating = 0 }) => {
  const r = Math.max(0, Math.min(5, Number(rating || 0)));
  const full = Math.round(r);
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={cx(
            "w-2.5 h-2.5 rotate-45 border transition-all duration-300",
            i < full 
              ? "bg-accent border-accent shadow-[0_0_5px_rgba(212,244,88,0.5)]" 
              : "bg-zinc-200 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700"
          )}
          title={`${r}/5`}
        />
      ))}
      <div className="ml-2 font-mono text-[10px] font-black text-zinc-900 dark:text-white bg-zinc-200 dark:bg-zinc-800 px-1.5 py-0.5 border border-zinc-300 dark:border-zinc-700">
        {Number(r || 0).toFixed(1)}
      </div>
    </div>
  );
};

export default function ReviewsDrawer({
  open,
  reviewId,
  review: reviewProp,
  onClose,
  onEdit,
  onChanged,
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const review = useMemo(() => {
    if (!open) return null;
    if (reviewProp) return reviewProp;
    const id = safeStr(reviewId);
    if (!id) return null;

    const byId = typeof reviewsService.getReviewById === "function" ? reviewsService.getReviewById(id) : null;
    if (byId) return byId;

    const all = typeof reviewsService.listReviews === "function" ? reviewsService.listReviews({}) : [];
    const found = Array.isArray(all) ? all.find((r) => safeStr(r.id) === id) : null;
    return found || null;
  }, [open, reviewId, reviewProp]);

  const product = useMemo(() => {
    const pid = safeStr(review?.productId);
    if (!pid) return null;

    try {
      if (typeof productsService.getProductById === "function") return productsService.getProductById(pid);
    } catch { }

    try {
      if (typeof productsService.getAdminProductById === "function") return productsService.getAdminProductById(pid);
    } catch { }

    return null;
  }, [review?.productId]);

  useEffect(() => {
    if (!open) {
      setError("");
      setBusy(false);
      setNote("");
    }
  }, [open]);

  if (!open) return null;

  const id = safeStr(review?.id);

  // --------- fallback patcher ----------
  const patchReviewLS = (rid, patchFn) => {
    const ridSafe = safeStr(rid);
    if (!ridSafe) throw new Error("Missing review id.");

    const arr = readLS(LS_REVIEWS_KEY, []);
    const list = Array.isArray(arr) ? arr : [];

    const idx = list.findIndex((r) => safeStr(r?.id) === ridSafe);

    if (idx === -1) {
      const base = review ? { ...review } : { id: ridSafe };
      const next = patchFn(base);
      writeLS(LS_REVIEWS_KEY, [next, ...list]);
      return next;
    }

    const nextList = [...list];
    nextList[idx] = patchFn(nextList[idx]);
    writeLS(LS_REVIEWS_KEY, nextList);
    return nextList[idx];
  };

  // --------- actions ----------
  const doToggleApproved = async () => {
    try {
      setBusy(true);
      setError("");
      const nextApproved = !(review?.isApproved ?? review?.approved ?? true);

      if (typeof reviewsService.setReviewApproved === "function") {
        await reviewsService.setReviewApproved(id, nextApproved);
      } else if (typeof reviewsService.setReviewStatus === "function") {
        await reviewsService.setReviewStatus(id, nextApproved ? "approved" : "hidden");
      } else {
        patchReviewLS(id, (r) => ({
          ...r,
          isApproved: nextApproved,
          approved: nextApproved,
          isHidden: !nextApproved,
          updatedAt: new Date().toISOString(),
        }));
      }
      onChanged?.();
    } catch (e) {
      setError(e?.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const doToggleVerified = async () => {
    try {
      setBusy(true);
      setError("");
      const nextVerified = !(review?.verified ?? review?.isVerified ?? false);

      if (typeof reviewsService.setReviewVerified === "function") {
        await reviewsService.setReviewVerified(id, nextVerified);
      } else if (typeof reviewsService.toggleReviewVerified === "function") {
        await reviewsService.toggleReviewVerified(id);
      } else {
        patchReviewLS(id, (r) => ({
          ...r,
          verified: nextVerified,
          isVerified: nextVerified,
          updatedAt: new Date().toISOString(),
        }));
      }
      onChanged?.();
    } catch (e) {
      setError(e?.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const doAddNote = async () => {
    const text = safeStr(note);
    if (!text) return;
    try {
      setBusy(true);
      setError("");

      if (typeof reviewsService.addReviewNote === "function") {
        await reviewsService.addReviewNote(id, text);
      } else {
        patchReviewLS(id, (r) => {
          const prev = Array.isArray(r?.internal?.notes) ? r.internal.notes : Array.isArray(r?.notes) ? r.notes : [];
          const entry = { text, at: new Date().toISOString() };
          return {
            ...r,
            internal: { ...(r.internal || {}), notes: [entry, ...prev] },
            updatedAt: new Date().toISOString(),
          };
        });
      }

      setNote("");
      onChanged?.();
    } catch (e) {
      setError(e?.message || "Note failed.");
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!id) return;
    const ok = window.confirm("Delete this review? This cannot be undone.");
    if (!ok) return;

    try {
      setBusy(true);
      setError("");

      if (typeof reviewsService.deleteReview === "function") {
        await reviewsService.deleteReview(id);
      } else {
        const arr = readLS(LS_REVIEWS_KEY, []);
        const list = Array.isArray(arr) ? arr : [];
        writeLS(
          LS_REVIEWS_KEY,
          list.filter((r) => safeStr(r?.id) !== id)
        );
      }
      onChanged?.();
      onClose?.();
    } catch (e) {
      setError(e?.message || "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  const approved = Boolean(review?.isApproved ?? review?.approved ?? true);
  const verified = Boolean(review?.verified ?? review?.isVerified ?? false);

  const customerName = safeStr(review?.userName ?? review?.customerName ?? review?.customer?.name);
  const customerEmail = safeStr(review?.email ?? review?.customerEmail ?? review?.customer?.email);
  const customerPhone = safeStr(review?.phone ?? review?.customerPhone ?? review?.customer?.phone);

  const createdAt = safeStr(review?.createdAt);
  const rating = Number(review?.rating ?? 0);

  const internalNotes =
    (Array.isArray(review?.internal?.notes) && review.internal.notes) ||
    (Array.isArray(review?.notes) && review.notes) ||
    [];

  // ✅ DRAWER KONTENTİNİ DƏYİŞƏNƏ YIĞIRIQ
  const drawerContent = (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      {/* Overlay */}
      <div className="absolute inset-0 bg-zinc-900/60 dark:bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose} />

      {/* Drawer Container */}
      <div className="relative w-full max-w-[520px] h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right-full duration-300 ease-out">
        
        {/* --- HEADER --- */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400 font-bold">
              Review Detail Intel
            </div>
            <div className="mt-1 flex items-center gap-3">
              <div className="text-xl font-black italic uppercase tracking-tight text-zinc-900 dark:text-white truncate">
                {safeStr(review?.id) || "REVIEW"}
              </div>
              <div
                className={cx(
                  "text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 border transition-colors shadow-sm",
                  approved
                    ? "border-accent text-accent bg-accent/5 shadow-[0_0_8px_rgba(212,244,88,0.2)]"
                    : "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800"
                )}
              >
                {approved ? "Approved" : "Hidden"}
              </div>
            </div>
            <div className="mt-3">
              <StarRow rating={rating} />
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

        {/* --- BODY --- */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          
          {/* Target Product */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
            <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 font-bold flex items-center gap-2">
               <div className="w-1 h-1 bg-accent" /> Target Product
            </div>
            <div className="p-5 flex gap-4">
              <div className="w-14 h-14 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden flex-shrink-0">
                {product?.images?.[0] || product?.image ? (
                  <img src={product?.images?.[0] || product?.image} alt="" className="w-full h-full object-cover grayscale" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400 dark:text-zinc-600 text-[9px] font-mono">N/A</div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-zinc-900 dark:text-white font-bold text-sm uppercase tracking-tight truncate">
                  {safeStr(product?.title ?? product?.name) || "Unknown Unit"}
                </div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
                  ID: {safeStr(review?.productId) || "—"} • {safeStr(product?.slug) || "—"}
                </div>
                <div className="mt-2 font-mono text-xs font-black text-zinc-900 dark:text-white">
                  {product ? `${formatMoney(Math.round(Number(product.price || 0) * 100), product.currency || "USD")}` : "—"}
                </div>
              </div>
            </div>
          </div>

          {/* Customer */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
            <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 font-bold flex items-center gap-2">
              <div className="w-1 h-1 bg-accent" /> Customer Intel
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono text-xs text-zinc-500 dark:text-zinc-400">
              <div className="flex flex-col"><span className="text-[9px] uppercase tracking-widest mb-1 text-zinc-400">Name</span> <span className="text-zinc-900 dark:text-white font-bold">{customerName || "—"}</span></div>
              <div className="flex flex-col"><span className="text-[9px] uppercase tracking-widest mb-1 text-zinc-400">Email</span> <span className="text-zinc-900 dark:text-white">{customerEmail || "—"}</span></div>
              <div className="flex flex-col"><span className="text-[9px] uppercase tracking-widest mb-1 text-zinc-400">Phone</span> <span className="text-zinc-900 dark:text-white">{customerPhone || "—"}</span></div>
              <div className="flex flex-col"><span className="text-[9px] uppercase tracking-widest mb-1 text-zinc-400">Log Created</span> <span className="text-zinc-900 dark:text-white">{createdAt ? new Date(createdAt).toLocaleString() : "—"}</span></div>
            </div>
          </div>

          {/* Review Content */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
            <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 font-bold flex items-center gap-2">
              <div className="w-1 h-1 bg-accent" /> Review Content
            </div>
            <div className="p-5 space-y-4">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500 mb-1">Subject</div>
                <div className="text-zinc-900 dark:text-white font-bold text-sm">
                  {safeStr(review?.title) || "—"}
                </div>
              </div>
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-400 dark:text-zinc-500 mb-1">Comment</div>
                <div className="text-zinc-600 dark:text-zinc-300 font-mono text-xs leading-relaxed whitespace-pre-wrap border-l-2 border-zinc-200 dark:border-zinc-700 pl-3">
                  {safeStr(review?.comment) || "—"}
                </div>
              </div>
            </div>
          </div>

          {/* Internal Notes */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 shadow-sm">
            <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 font-bold flex items-center gap-2">
               <div className="w-1 h-1 bg-zinc-400" /> Staff Intel (Internal)
            </div>
            <div className="p-5 space-y-4">
              <div className="flex gap-0 shadow-sm">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Record an internal log..."
                  className="flex-1 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 border-r-0 text-zinc-900 dark:text-white px-4 py-3 font-mono text-xs focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-colors rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                />
                <button
                  onClick={doAddNote}
                  disabled={busy || !note.trim()}
                  className="px-5 py-3 bg-accent text-black hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-black font-black uppercase text-[10px] tracking-widest transition-all rounded-none disabled:opacity-50 flex items-center justify-center border border-accent"
                >
                  <Send size={14} />
                </button>
              </div>

              <div className="space-y-2 mt-4">
                {internalNotes.length === 0 ? (
                  <div className="text-zinc-400 dark:text-zinc-600 font-mono text-[10px] uppercase tracking-widest border border-dashed border-zinc-200 dark:border-zinc-800 p-4 text-center">
                    No logs recorded.
                  </div>
                ) : (
                  internalNotes.map((n, idx) => (
                    <div key={idx} className="border-l-2 border-accent bg-zinc-50 dark:bg-zinc-900/30 p-3 shadow-sm">
                      <div className="text-zinc-900 dark:text-zinc-300 font-mono text-xs whitespace-pre-wrap">{safeStr(n?.text ?? n)}</div>
                      <div className="mt-2 text-zinc-400 dark:text-zinc-600 font-mono text-[9px] uppercase tracking-wider">
                        {n?.at ? new Date(n.at).toLocaleString() : ""}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>

        {/* --- FOOTER ACTIONS --- */}
        <div className="p-5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={doDelete}
            disabled={busy}
            className="px-4 py-3 border border-red-500/50 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all rounded-none font-mono text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 flex items-center gap-2"
            title="Delete Review"
          >
            <Trash2 size={14} /> Delete
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={doToggleVerified}
              disabled={busy}
              className={cx(
                "px-4 py-3 border transition-all rounded-none font-mono text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 flex items-center gap-2 shadow-sm",
                verified 
                  ? "border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-500 hover:text-white"
                  : "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              {verified ? <ShieldCheck size={14} /> : <ShieldX size={14} />} {verified ? "Verified" : "Unverified"}
            </button>

            <button
              onClick={doToggleApproved}
              disabled={busy}
              className={cx(
                "px-4 py-3 border transition-all rounded-none font-mono text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 flex items-center gap-2 shadow-sm",
                approved
                  ? "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  : "border-accent text-accent hover:bg-accent hover:text-black shadow-[0_0_10px_rgba(212,244,88,0.2)]"
              )}
            >
              <CheckCircle2 size={14} /> {approved ? "Hide" : "Approve"}
            </button>

            <button
              onClick={() => onEdit?.(review)}
              disabled={busy}
              className="px-4 py-3 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:border-accent hover:bg-accent hover:text-black transition-all rounded-none font-mono text-[10px] font-bold uppercase tracking-widest disabled:opacity-50 flex items-center gap-2 shadow-sm hover:shadow-[0_0_10px_rgba(212,244,88,0.3)]"
            >
              <Pencil size={14} /> Edit
            </button>
          </div>
        </div>
        
      </div>
    </div>
  );

  // ✅ PORTAL İLƏ BÜTÜN DİV-LƏRİN ÜSTÜNƏ (BODY-yə) ÇIXARIRIQ
  return createPortal(drawerContent, document.body);
}