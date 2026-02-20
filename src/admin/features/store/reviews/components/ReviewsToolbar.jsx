// src/admin/features/store/reviews/components/ReviewsToolbar.jsx
import React from "react";
import { Search, RefreshCcw, Star, ShieldCheck, SortDesc } from "lucide-react";
import { cx } from "@/client/features/store/lib/helpers";

const RATINGS = ["all", "5", "4", "3", "2", "1"];
const VERIFIED = ["all", "verified", "unverified"];
const SORTS = [
  { value: "newest", label: "NEWEST_LOGS" },
  { value: "oldest", label: "OLDEST_RECORDS" },
  { value: "rating_desc", label: "TOP_RATED" },
];

export default function ReviewsToolbar({
  q = "",
  onQChange,
  rating = "all",
  onRatingChange,
  verified = "all",
  onVerifiedChange,
  sort = "newest",
  onSortChange,
  onRefresh,
  refreshing = false,
}) {
  return (
    <div className="flex flex-col xl:flex-row gap-6 items-stretch xl:items-center justify-between mb-8">
      
      {/* --- TACTICAL SEARCH --- */}
      <div className="relative group w-full xl:max-w-md">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search
            size={16}
            className="text-zinc-400 dark:text-zinc-600 group-focus-within:text-accent transition-colors duration-300"
          />
        </div>
        <input
          type="text"
          placeholder="SCAN INTEL DATABASE..."
          value={q}
          onChange={(e) => onQChange?.(e.target.value)}
          className="w-full bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white pl-12 pr-4 py-4 font-mono text-xs tracking-widest uppercase focus:outline-none focus:border-accent dark:focus:border-accent focus:ring-1 focus:ring-accent/50 transition-all rounded-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
        />
        {q && (
          <div className="absolute bottom-0 left-0 h-px bg-accent animate-pulse w-full shadow-[0_0_10px_rgba(212,244,88,0.5)]" />
        )}
      </div>

      {/* --- HUD FILTERS GROUP --- */}
      <div className="flex flex-wrap items-center gap-4 justify-start xl:justify-end">
        
        {/* Rating Filter */}
        <div className="flex items-center border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm group">
          <div className="pl-3 pr-2 py-3 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center gap-2">
            <Star size={12} className="text-zinc-400 group-hover:text-accent transition-colors" />
            <span className="font-mono text-[9px] uppercase tracking-widest font-bold text-zinc-500">Rank</span>
          </div>
          <select
            value={String(rating)}
            onChange={(e) => onRatingChange?.(e.target.value)}
            className="bg-transparent text-zinc-900 dark:text-white px-4 py-3 font-mono text-xs font-bold tracking-widest uppercase focus:outline-none cursor-pointer min-w-[120px] appearance-none"
          >
            {RATINGS.map((r) => (
              <option key={r} value={r} className="bg-white dark:bg-zinc-900">
                {r === "all" ? "ALL_LEVELS" : `${r}_STARS`}
              </option>
            ))}
          </select>
        </div>

        {/* Verified Status */}
        <div className="flex items-center border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm group">
          <div className="pl-3 pr-2 py-3 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center gap-2">
            <ShieldCheck size={12} className="text-zinc-400 group-hover:text-accent transition-colors" />
            <span className="font-mono text-[9px] uppercase tracking-widest font-bold text-zinc-500">Auth</span>
          </div>
          <select
            value={String(verified)}
            onChange={(e) => onVerifiedChange?.(e.target.value)}
            className="bg-transparent text-zinc-900 dark:text-white px-4 py-3 font-mono text-xs font-bold tracking-widest uppercase focus:outline-none cursor-pointer min-w-[130px] appearance-none"
          >
            {VERIFIED.map((v) => (
              <option key={v} value={v} className="bg-white dark:bg-zinc-900">
                {v.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Order */}
        <div className="flex items-center border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm group">
          <div className="pl-3 pr-2 py-3 border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center gap-2">
            <SortDesc size={12} className="text-zinc-400 group-hover:text-accent transition-colors" />
            <span className="font-mono text-[9px] uppercase tracking-widest font-bold text-zinc-500">Sort</span>
          </div>
          <select
            value={String(sort)}
            onChange={(e) => onSortChange?.(e.target.value)}
            className="bg-transparent text-zinc-900 dark:text-white px-4 py-3 font-mono text-xs font-bold tracking-widest uppercase focus:outline-none cursor-pointer min-w-[160px] appearance-none"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value} className="bg-white dark:bg-zinc-900">
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sync / Refresh */}
        <button
          onClick={() => onRefresh?.()}
          disabled={refreshing}
          className="group h-[46px] px-6 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 hover:border-accent hover:text-black dark:hover:text-black hover:bg-accent transition-all duration-300 rounded-none flex items-center gap-3 shadow-sm hover:shadow-[0_0_15px_rgba(212,244,88,0.3)] disabled:opacity-50"
          title="Sync Database"
        >
          <RefreshCcw size={14} className={cx("transition-transform duration-700", refreshing ? "animate-spin" : "group-hover:rotate-180")} />
          <span className="font-mono text-[10px] uppercase tracking-widest font-bold hidden sm:inline">
            {refreshing ? "SYNCING..." : "SYNC_DATA"}
          </span>
        </button>

      </div>
    </div>
  );
}