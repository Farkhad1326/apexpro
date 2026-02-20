// src/admin/features/store/reviews/components/ReviewsGrid.jsx
import React from "react";
import { Eye, Pencil, Star, MessageSquareOff } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers"; // cx utiliti

// --- HELPERS ---
const safeStr = (v) => String(v ?? "").trim();

const fmtDateTime = (isoLike) => {
  const t = new Date(isoLike || 0);
  const ok = Number.isFinite(t.getTime());
  if (!ok) return "—";
  const yyyy = t.getFullYear();
  const mm = String(t.getMonth() + 1).padStart(2, "0");
  const dd = String(t.getDate()).padStart(2, "0");
  const hh = String(t.getHours()).padStart(2, "0");
  const mi = String(t.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
};

const clampRating = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(5, Math.round(n)));
};

const getProductLabel = (r) => {
  return (
    safeStr(r?.productTitleSnapshot) ||
    safeStr(r?.productTitle) ||
    safeStr(r?.product?.title) ||
    safeStr(r?.product?.name) ||
    safeStr(r?.productNameSnapshot) ||
    safeStr(r?.productName) ||
    safeStr(r?.productSlug) ||
    safeStr(r?.slug) ||
    "Unknown Unit"
  );
};

const getAuthorLabel = (r) => {
  return (
    safeStr(r?.userName) ||
    safeStr(r?.authorName) ||
    safeStr(r?.customer?.name) ||
    safeStr(r?.name) ||
    safeStr(r?.email) ||
    safeStr(r?.customer?.email) ||
    "UNKNOWN_ENTITY"
  );
};

const getStatusLabel = (r) => {
  if (r?.isHidden) return "hidden";
  if (r?.status) return safeStr(r.status);
  if (r?.verified === false) return "unverified";
  if (r?.verified === true) return "verified";
  return "unverified";
};

// Tactical Status Badge Styling
const getStatusStyle = (s) => {
  const base = "px-1.5 py-0.5 border font-mono text-[9px] uppercase tracking-widest font-bold transition-colors shadow-sm";
  switch (s?.toLowerCase()) {
    case "verified":
      return cx(base, "border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10");
    case "hidden":
      return cx(base, "border-red-500/50 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10");
    case "unverified":
    default:
      return cx(base, "border-zinc-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800");
  }
};

export default function ReviewsGrid(props) {
  const rows = Array.isArray(props.rows) ? props.rows : [];

  // Maks kompat: page hansı adı göndərsə işləsin
  const onView = props.onView || props.onOpen || props.onOpenDrawer || props.onSelect || null;
  const onEdit = props.onEdit || props.onOpenEdit || props.onEditReview || null;

  const handleView = (r) => {
    if (typeof onView === "function") onView(r);
  };

  const handleEdit = (r) => {
    if (typeof onEdit === "function") onEdit(r);
  };

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm">
      
      {/* --- GRID HEADER --- */}
      <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[9px] md:text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
        <div className="col-span-6 md:col-span-5">Client Intel (Review)</div>
        <div className="col-span-3 hidden md:block">Target Product</div>
        <div className="col-span-4 md:col-span-3 text-right">Rating Level</div>
        <div className="col-span-2 md:col-span-1 text-right">Ops</div>
      </div>

      {/* --- GRID BODY --- */}
      <div className="flex flex-col">
        {rows.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center gap-4 bg-zinc-50/50 dark:bg-zinc-900/20 border-t border-dashed border-transparent">
            <MessageSquareOff size={32} className="text-zinc-300 dark:text-zinc-800" />
            <div className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-bold">
              /// No Reviews Detected ///
            </div>
          </div>
        ) : (
          rows.map((r) => {
            const id = safeStr(r?.id) || safeStr(r?._id) || `${Math.random()}`;
            const author = getAuthorLabel(r);
            const productLabel = getProductLabel(r);
            const title = safeStr(r?.title) || safeStr(r?.headline) || safeStr(r?.subject) || "";
            const comment = safeStr(r?.comment) || safeStr(r?.body) || safeStr(r?.text) || "";
            const createdAt = r?.createdAt || r?.created_at || r?.date || r?.at || null;
            const rating = clampRating(r?.rating);
            const status = getStatusLabel(r);

            return (
              <div
                key={id}
                className="group grid grid-cols-12 gap-4 px-6 py-5 items-start border-b border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all cursor-default"
                onDoubleClick={() => handleView(r)}
              >
                {/* --- Review (Author + Intel) --- */}
                <div className="col-span-6 md:col-span-5 min-w-0 flex flex-col gap-1.5">
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 min-w-0">
                    <div className="font-black text-sm text-zinc-900 dark:text-white uppercase tracking-tight leading-none truncate group-hover:text-accent transition-colors">
                      {author}
                    </div>
                    {/* Status Badge */}
                    <div className="flex items-center">
                      <span className={getStatusStyle(status)}>{status}</span>
                    </div>
                  </div>

                  <div className="font-mono text-[9px] md:text-[10px] text-zinc-500 uppercase tracking-widest truncate flex items-center gap-2 mt-1">
                    <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-none group-hover:bg-accent transition-colors" />
                    {createdAt ? fmtDateTime(createdAt) : "—"}
                  </div>

                  <div className="mt-1 flex flex-col gap-1">
                    {title && (
                      <span className="font-bold text-xs text-zinc-700 dark:text-zinc-300 truncate">
                        {title}
                      </span>
                    )}
                    {comment && (
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2 italic border-l-2 border-zinc-200 dark:border-zinc-700 pl-2">
                        {comment}
                      </div>
                    )}
                  </div>
                </div>

                {/* --- Product Label --- */}
                <div className="col-span-3 hidden md:flex items-center min-w-0">
                  <span className="font-mono text-[10px] font-bold uppercase border border-zinc-200 dark:border-zinc-800 px-2 py-1 text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-950 shadow-sm truncate w-full">
                    {productLabel}
                  </span>
                </div>

                {/* --- Rating Stars --- */}
                <div className="col-span-4 md:col-span-3 flex justify-end items-center">
                  <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 px-2 py-1.5 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                    {Array.from({ length: 5 }).map((_, i) => {
                      const filled = i < rating;
                      return (
                        <Star
                          key={i}
                          size={14}
                          className={cx(
                            "transition-colors",
                            filled 
                              ? "text-accent drop-shadow-[0_0_3px_rgba(212,244,88,0.5)]" 
                              : "text-zinc-300 dark:text-zinc-700 group-hover:text-zinc-400 dark:group-hover:text-zinc-600"
                          )}
                          fill={filled ? "currentColor" : "none"}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* --- Ops (Actions) --- */}
                <div className="col-span-2 md:col-span-1 flex justify-end gap-1.5 items-center">
                  <button
                    onClick={() => handleView(r)}
                    className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-accent hover:bg-accent hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm"
                    title="Inspect Review"
                    type="button"
                  >
                    <Eye size={14} />
                  </button>

                  <button
                    onClick={() => handleEdit(r)}
                    className="p-2 border border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500 hover:border-zinc-900 hover:bg-zinc-900 hover:text-white dark:hover:border-white dark:hover:bg-white dark:hover:text-black bg-white dark:bg-zinc-950 transition-all rounded-none shadow-sm"
                    title="Edit Review"
                    type="button"
                  >
                    <Pencil size={14} />
                  </button>
                </div>
                
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}