// client/features/store/components/ProductGallery.jsx

import React, { memo, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, ImageOff } from "lucide-react";

import { cx, normalizeImageUrl } from "../lib/helpers";

// shadcn/ui
import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";

const ProductGallery = ({ images = [], title = "Product" }) => {
  const safeImages = useMemo(() => {
    const arr = Array.isArray(images) ? images : [];
    return arr.map(normalizeImageUrl).filter(Boolean);
  }, [images]);

  const [active, setActive] = useState(0);

  // Reset active index when images change
  useEffect(() => {
    setActive(0);
  }, [safeImages.length]);

  const canGoPrev = active > 0;
  const canGoNext = active < safeImages.length - 1;

  const goPrev = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setActive((x) => Math.max(0, x - 1));
  };

  const goNext = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setActive((x) => Math.min(safeImages.length - 1, x + 1));
  };

  const current = safeImages[active];

  // --- FALLBACK UI (NO IMAGES) ---
  if (!safeImages.length) {
    return (
      <div
        className={cx(
          "rounded-3xl overflow-hidden aspect-square flex items-center justify-center text-center",
          // Light
          "bg-gray-100 border border-gray-200",
          // Dark
          "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_30px_rgba(0,0,0,0.35)]"
        )}
      >
        <div>
          <div className="mx-auto h-16 w-16 rounded-full bg-white border border-gray-200 dark:bg-white/5 dark:border-white/10 flex items-center justify-center mb-4 shadow-sm">
            <ImageOff className="text-gray-400 dark:text-accent" size={24} />
          </div>
          <p className="text-sm font-medium text-gray-500 dark:text-white/55">
            No images available
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        "flex flex-col gap-4",
        "rounded-3xl p-1.5 sm:p-2",
        // Container Background (Light: Clean White, Dark: Glass)
        "bg-white border border-gray-200 shadow-sm",
        "dark:bg-white/[0.03] dark:border-white/10 dark:backdrop-blur-xl dark:shadow-[0_0_40px_rgba(0,0,0,0.4)]"
      )}
    >
      {/* ================= MAIN IMAGE AREA ================= */}
      <div className="relative aspect-square sm:aspect-[4/3] lg:aspect-square overflow-hidden rounded-2xl bg-gray-50 dark:bg-black/20 group">
        
        {/* Main Image */}
        <img
          src={current}
          alt={`${title} view ${active + 1}`}
          className={cx(
            "h-full w-full object-cover object-center",
            "transition-transform duration-700 ease-in-out",
            "group-hover:scale-105" // Subtle zoom on hover
          )}
          loading="lazy"
        />

        {/* --- PREMIUM EFFECTS --- */}
        
        {/* Dark Mode: Neon Glow Blob (Behind Image) */}
        <div className="hidden dark:block pointer-events-none absolute -top-20 -left-20 h-64 w-64 rounded-full bg-accent/10 blur-[80px]" />

        {/* Dark Mode: Bottom Gradient (Text readability) */}
        <div className="hidden dark:block pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

        {/* --- CONTROLS & BADGES --- */}

        {/* Counter Badge */}
        <div className="absolute top-4 left-4 z-10">
          <Badge 
            className={cx(
              "rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md shadow-sm",
              // Light: Black text on White
              "bg-white/90 text-zinc-900 border border-gray-200",
              // Dark: White text on Glass
              "dark:bg-black/40 dark:text-white dark:border-white/10"
            )}
          >
            {active + 1} / {safeImages.length}
          </Badge>
        </div>

        {/* Maximize Icon (Visual only for now) */}
        <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
           <div className="h-8 w-8 rounded-full bg-white/90 dark:bg-black/50 flex items-center justify-center shadow-md cursor-pointer">
              <Maximize2 size={16} className="text-zinc-900 dark:text-white" />
           </div>
        </div>

        {/* Navigation Arrows (Desktop) */}
        {safeImages.length > 1 && (
          <>
            <Button
              type="button"
              onClick={goPrev}
              disabled={!canGoPrev}
              className={cx(
                "hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20",
                "h-11 w-11 p-0 rounded-full",
                "transition-all duration-300 active:scale-95",
                // Light: White button, Dark shadow (Nike style)
                "bg-white text-zinc-900 shadow-[0_4px_20px_rgba(0,0,0,0.12)] hover:bg-gray-50 border border-gray-100",
                // Dark: Glass button
                "dark:bg-black/40 dark:text-white dark:border-white/10 dark:hover:bg-white/10 dark:shadow-none",
                !canGoPrev ? "opacity-0 pointer-events-none" : "opacity-0 group-hover:opacity-100"
              )}
            >
              <ChevronLeft size={20} />
            </Button>

            <Button
              type="button"
              onClick={goNext}
              disabled={!canGoNext}
              className={cx(
                "hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20",
                "h-11 w-11 p-0 rounded-full",
                "transition-all duration-300 active:scale-95",
                // Light
                "bg-white text-zinc-900 shadow-[0_4px_20px_rgba(0,0,0,0.12)] hover:bg-gray-50 border border-gray-100",
                // Dark
                "dark:bg-black/40 dark:text-white dark:border-white/10 dark:hover:bg-white/10 dark:shadow-none",
                !canGoNext ? "opacity-0 pointer-events-none" : "opacity-0 group-hover:opacity-100"
              )}
            >
              <ChevronRight size={20} />
            </Button>
          </>
        )}
      </div>

      {/* ================= THUMBNAILS ================= */}
      {safeImages.length > 1 && (
        <div className="px-1 pb-1">
          <div className="flex sm:grid sm:grid-cols-5 gap-3 overflow-x-auto sm:overflow-visible scrollbar-hide py-1">
            {safeImages.map((src, idx) => {
              const isActive = idx === active;

              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActive(idx)}
                  className={cx(
                    "relative shrink-0 sm:shrink rounded-xl overflow-hidden",
                    "h-16 w-16 sm:h-20 sm:w-auto",
                    "border-2 transition-all duration-300",
                    
                    // Light Mode Active State (Black Ring)
                    isActive 
                      ? "border-zinc-900 ring-1 ring-zinc-900 shadow-sm opacity-100" 
                      : "border-transparent opacity-70 hover:opacity-100 hover:bg-gray-50",
                    
                    // Dark Mode Active State (Neon Ring)
                    "dark:border-transparent",
                    isActive 
                      ? "dark:!border-accent dark:shadow-[0_0_15px_rgba(212,244,88,0.25)] dark:opacity-100" 
                      : "dark:hover:bg-white/5"
                  )}
                  aria-label={`Select image ${idx + 1}`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  {/* Overlay for inactive items */}
                  {!isActive && (
                    <div className="absolute inset-0 bg-white/20 dark:bg-black/30 transition-colors hover:bg-transparent" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default memo(ProductGallery);