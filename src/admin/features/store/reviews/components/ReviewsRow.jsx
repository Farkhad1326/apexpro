// src/admin/features/store/reviews/components/ReviewsRow.jsx
import React from "react";
import { Eye, Trash2, CheckCircle2, XCircle, BadgeCheck } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

const safeStr = (v) => String(v ?? "").trim();

const formatDate = (iso) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const clampRating = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(5, n));
};

const getProductLabel = (review) => {
  return (
    safeStr(review?.productTitle) ||
    safeStr(review?.productName) ||
    safeStr(review?.product?.title) ||
    safeStr(review?.product?.name) ||
    (safeStr(review?.productSlug) ? `/${safeStr(review?.productSlug)}` : "") ||
    (safeStr(review?.productId) ? `#${safeStr(review?.productId)}` : "") ||
    "Unknown Unit"
  );
};

const getCustomerLabel = (review) => {
  return (
    safeStr(review?.userName) ||
    safeStr(review?.customerName) ||
    safeStr(review?.authorName) ||
    safeStr(review?.email) ||
    "UNKNOWN_ENTITY"
  );
};

const getStatus = (review) => {
  const explicit = safeStr(review?.status).toLowerCase();
  const isApproved = Boolean(review?.isApproved) || Boolean(review?.approved) || explicit === "approved";
  const isHidden = Boolean(review?.isHidden) || Boolean(review?.hidden) || explicit === "hidden" || explicit === "deleted";

  if (isHidden) return { key: "hidden", label: "HIDDEN", tone: "danger" };
  if (isApproved) return { key: "approved", label: "APPROVED", tone: "ok" };
  return { key: "pending", label: "PENDING", tone: "warn" };
};

export default function ReviewsRow({ review, onOpen, onToggleApprove, onDelete }) {
  const r = review || {};
  const productLabel = getProductLabel(r);
  const customerLabel = getCustomerLabel(r);
  const rating = clampRating(r.rating);
  const title = safeStr(r.title) || "—";
  const comment = safeStr(r.comment) || "—";
  const createdAt = formatDate(r.createdAt);
  const verified = Boolean(r.verified);
  const status = getStatus(r);

  // Tactical Status Theme Mapping
  const getStatusClass = () => {
    const base = "px-2 py-0.5 border font-mono text-[9px] uppercase tracking-widest font-bold transition-all shadow-sm";
    if (status.tone === "ok") return cx(base, "border-accent text-accent bg-accent/5 shadow-[0_0_8px_rgba(212,244,88,0.2)]");
    if (status.tone === "danger") return cx(base, "border-red-500/50 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10");
    return cx(base, "border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10");
  };

  return (
    <div
      className={cx(
        "group grid grid-cols-12 gap-4 px-6 py-5 items-start border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all",
        status.key === "hidden" ? "opacity-50 grayscale hover:opacity-100 transition-opacity" : ""
      )}
    >
      {/* --- UNIT & CLIENT INTEL --- */}
      <div className="col-span-12 md:col-span-4 min-w-0 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="font-black text-sm text-zinc-900 dark:text-white uppercase tracking-tight truncate group-hover:text-accent transition-colors leading-none">
            {productLabel}
          </div>

          <span className={getStatusClass()}>
            {status.label}
          </span>

          {verified && (
            <span className="shrink-0 flex items-center gap-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-400 shadow-sm">
              <BadgeCheck size={12} className="text-accent" />
              Verified
            </span>
          )}
        </div>

        <div className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-2">
          <span className="text-zinc-400 dark:text-zinc-600">Client:</span> 
          <span className="font-bold text-zinc-700 dark:text-zinc-300">{customerLabel}</span>
        </div>

        <div className="font-mono text-[9px] text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] flex items-center gap-2">
          <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700" />
          {createdAt}
        </div>
      </div>

      {/* --- RATING INTEL --- */}
      <div className="col-span-6 md:col-span-2">
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 font-bold mb-2">
          Rating_Level
        </div>
        <div className="flex items-center gap-3">
          <div className="font-mono text-sm text-zinc-900 dark:text-white font-black bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 border border-zinc-200 dark:border-zinc-800">
            {rating.toFixed(1)}
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => {
              const on = i < Math.round(rating);
              return (
                <div
                  key={i}
                  className={cx(
                    "h-2 w-2 rotate-45 border transition-all duration-300",
                    on
                      ? "bg-accent border-accent shadow-[0_0_5px_rgba(212,244,88,0.5)]"
                      : "bg-transparent border-zinc-300 dark:border-zinc-700"
                  )}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* --- REVIEW BODY --- */}
      <div className="col-span-12 md:col-span-5 min-w-0">
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400 font-bold mb-1">
          Review_Intel
        </div>

        <div className="text-zinc-900 dark:text-white text-sm font-bold truncate mb-1">
          {title}
        </div>

        <div className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed line-clamp-2 italic border-l-2 border-zinc-100 dark:border-zinc-800 pl-3">
          {comment}
        </div>
      </div>

      {/* --- OPERATIONAL ACTIONS --- */}
      <div className="col-span-6 md:col-span-1 flex justify-end gap-1.5 items-center">
        {/* View Drawer */}
        <button
          onClick={() => onOpen?.(r)}
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-accent hover:bg-accent hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm"
          title="Inspect Intel"
        >
          <Eye size={16} />
        </button>

        {/* Approve/Pending Toggle */}
        <button
          onClick={() => onToggleApprove?.(r)}
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-zinc-900 hover:bg-zinc-900 hover:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm"
          title={status.key === "approved" ? "Set to Pending" : "Initiate Approval"}
        >
          {status.key === "approved" ? (
            <XCircle size={16} className="text-amber-500 dark:text-amber-400" />
          ) : (
            <CheckCircle2 size={16} className="text-accent" />
          )}
        </button>

        {/* Delete / Hide */}
        <button
          onClick={() => onDelete?.(r)}
          className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-red-500 hover:bg-red-500 hover:text-white bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm"
          title="Retire Intel"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}