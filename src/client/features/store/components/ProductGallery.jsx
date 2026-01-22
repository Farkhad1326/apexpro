// client/features/store/components/ProductGallery.jsx

import React, { memo, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

import { cx, normalizeImageUrl } from "../lib/helpers";

// shadcn/ui (səndə hazırdır)
import { Button } from "@/shared/ui/shared/button";
import { Badge } from "@/shared/ui/shared/badge";

const ProductGallery = ({ images = [], title = "Product" }) => {
  const safeImages = useMemo(() => {
    const arr = Array.isArray(images) ? images : [];
    return arr.map(normalizeImageUrl).filter(Boolean);
  }, [images]);

  const [active, setActive] = useState(0);

  /**
   * ✅ Qəliz hissə:
   * ProductDetail başqa məhsula keçəndə images array dəyişir.
   * Əgər active index köhnədən qalsa, out-of-range ola bilər.
   * Ona görə images dəyişəndə active = 0 reset edirik.
   */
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

  // Fallback UI (əgər şəkil yoxdursa)
  if (!safeImages.length) {
    return (
      <div
        className={cx(
          "rounded-3xl overflow-hidden",
          "border border-white/10 bg-white/[0.03]",
          "backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.35)]"
        )}
      >
        <div className="aspect-square flex items-center justify-center p-10 text-center">
          <div>
            <div className="mx-auto h-14 w-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
              <Maximize2 className="text-accent" size={22} />
            </div>
            <p className="mt-3 text-sm text-white/55">
              No images available for this product.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        "rounded-3xl overflow-hidden",
        "border border-white/10 bg-white/[0.03]",
        "backdrop-blur-xl shadow-[0_0_30px_rgba(0,0,0,0.35)]"
      )}
    >
      {/* ================= MAIN IMAGE ================= */}
      <div className="relative aspect-square overflow-hidden">
        <img
          src={current}
          alt={`${title} image ${active + 1}`}
          className={cx(
            "h-full w-full object-cover",
            "transition-transform duration-500",
            "hover:scale-[1.04]"
          )}
          loading="lazy"
        />

        {/* Readability overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />

        {/* Premium glow */}
        <div className="pointer-events-none absolute -top-14 -left-14 h-56 w-56 rounded-full bg-accent/15 blur-[70px]" />

        {/* Top badge */}
        <div className="absolute top-4 left-4 z-10">
          <Badge className="rounded-full bg-white/5 border border-white/10 text-white/70 backdrop-blur-xl">
            {active + 1} / {safeImages.length}
          </Badge>
        </div>

        {/* Desktop arrows */}
        {safeImages.length > 1 && (
          <>
            <Button
              type="button"
              onClick={goPrev}
              disabled={!canGoPrev}
              aria-label="Previous image"
              className={cx(
                "hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-10",
                "h-10 w-10 p-0 rounded-full",
                "bg-black/35 border border-white/10 backdrop-blur-xl",
                "hover:bg-white/10 hover:border-white/20",
                "active:scale-95 transition-all",
                !canGoPrev ? "opacity-40 pointer-events-none" : ""
              )}
            >
              <ChevronLeft size={18} className="text-white" />
            </Button>

            <Button
              type="button"
              onClick={goNext}
              disabled={!canGoNext}
              aria-label="Next image"
              className={cx(
                "hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-10",
                "h-10 w-10 p-0 rounded-full",
                "bg-black/35 border border-white/10 backdrop-blur-xl",
                "hover:bg-white/10 hover:border-white/20",
                "active:scale-95 transition-all",
                !canGoNext ? "opacity-40 pointer-events-none" : ""
              )}
            >
              <ChevronRight size={18} className="text-white" />
            </Button>
          </>
        )}
      </div>

      {/* ================= THUMBNAILS ================= */}
      {safeImages.length > 1 && (
        <div className="p-4">
          {/* 
            Mobile: horizontal scroll thumbnails
            Desktop: grid thumbnails (wrap)
          */}
          <div className="flex sm:grid sm:grid-cols-5 gap-3 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0">
            {safeImages.map((src, idx) => {
              const isActive = idx === active;

              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActive(idx)}
                  className={cx(
                    "relative shrink-0 sm:shrink rounded-2xl overflow-hidden",
                    "h-16 w-16 sm:h-[78px] sm:w-auto",
                    "border transition-all",
                    isActive
                      ? "border-accent/50 shadow-[0_0_18px_rgba(212,244,88,0.18)]"
                      : "border-white/10 hover:border-white/25"
                  )}
                  aria-label={`Select image ${idx + 1}`}
                >
                  <img
                    src={src}
                    alt={`${title} thumbnail ${idx + 1}`}
                    className={cx(
                      "h-full w-full object-cover",
                      "transition-transform duration-300",
                      "hover:scale-[1.06]"
                    )}
                    loading="lazy"
                  />

                  {/* Active overlay */}
                  {isActive && (
                    <div className="absolute inset-0 bg-accent/10 ring-2 ring-accent/25" />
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
