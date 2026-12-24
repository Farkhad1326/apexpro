"use client";

import Image from "next/image";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  ATLAS_FRAME_COUNT,
  ATLAS_FRAME_HEIGHT,
  ATLAS_FRAME_WIDTH,
  ATLAS_PEAK_FRAME_INDEX,
  clampAtlasDpr,
  clampAtlasFrameIndex,
  computeAtlasCoverRect,
  getAtlasFrameUrl,
  type AtlasLiftId,
} from "@/features/home/sections/exercise-atlas/atlas-kinematics";
import { cn } from "@/lib/utils";

export type AtlasCanvasStageHandle = Readonly<{
  drawFrame: (liftId: AtlasLiftId, frameIndex: number, force?: boolean) => void;
}>;

export type AtlasCanvasStageProps = Readonly<{
  activeLift: AtlasLiftId;
  posterSrcByLift: Readonly<Record<AtlasLiftId, string>>;
  posterAltByLift: Readonly<Record<AtlasLiftId, string>>;
  canvasAriaLabel: string;
  shouldPreload: boolean;
  prefersReducedMotion: boolean;
}>;

const PRELOAD_ORDER: readonly number[] = (() => {
  const order: number[] = [];
  const seen = new Set<number>();
  const add = (index: number) => {
    if (index >= 0 && index < ATLAS_FRAME_COUNT && !seen.has(index)) {
      seen.add(index);
      order.push(index);
    }
  };
  // Key anchor frames first for instant scrubbing responsiveness
  add(0);
  add(ATLAS_PEAK_FRAME_INDEX);
  add(ATLAS_FRAME_COUNT - 1);
  for (let i = 0; i < ATLAS_FRAME_COUNT; i += 2) add(i);
  for (let i = 1; i < ATLAS_FRAME_COUNT; i += 2) add(i);
  return order;
})();

function findNearestLoadedFrame(
  frames: readonly (HTMLImageElement | null)[],
  targetIndex: number,
): HTMLImageElement | null {
  const exact = frames[targetIndex];
  if (exact && exact.complete && exact.naturalWidth > 0) return exact;

  for (let offset = 1; offset < ATLAS_FRAME_COUNT; offset += 1) {
    const prev = frames[targetIndex - offset];
    if (prev && prev.complete && prev.naturalWidth > 0) return prev;
    const next = frames[targetIndex + offset];
    if (next && next.complete && next.naturalWidth > 0) return next;
  }
  return null;
}

/**
 * Isolated 60fps DPR-clamped `<canvas>` frame scrubber with zero-LCP lazy
 * sequence preloading (`IntersectionObserver` gated), nearest-loaded-frame
 * fallback (zero black flash on lift switch), and seamless multi-edge `#090A0C`
 * studio vignette feathering.
 */
export const AtlasCanvasStage = forwardRef<
  AtlasCanvasStageHandle,
  AtlasCanvasStageProps
>(function AtlasCanvasStage(
  {
    activeLift,
    posterSrcByLift,
    posterAltByLift,
    canvasAriaLabel,
    shouldPreload,
    prefersReducedMotion,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameCacheRef = useRef<Map<AtlasLiftId, (HTMLImageElement | null)[]>>(
    new Map(),
  );
  const startedPreloadsRef = useRef<Set<AtlasLiftId>>(new Set());
  const lastDrawnRef = useRef<{
    liftId: AtlasLiftId;
    frameIndex: number;
    width: number;
    height: number;
    img: HTMLImageElement | null;
  } | null>(null);
  const desiredStateRef = useRef<{
    liftId: AtlasLiftId;
    frameIndex: number;
  }>({
    liftId: activeLift,
    frameIndex: prefersReducedMotion ? ATLAS_PEAK_FRAME_INDEX : 0,
  });

  const [hasPaintedCanvas, setHasPaintedCanvas] = useState(false);

  const paintCanvas = (
    liftId: AtlasLiftId,
    rawFrameIndex: number,
    force = false,
  ) => {
    const frameIndex = clampAtlasFrameIndex(rawFrameIndex);
    desiredStateRef.current = { liftId, frameIndex };

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const frames = frameCacheRef.current.get(liftId);
    if (!frames) return;

    const image = findNearestLoadedFrame(frames, frameIndex);
    if (!image) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = clampAtlasDpr(window.devicePixelRatio || 1);
    const targetPixelW = Math.max(1, Math.round(rect.width * dpr));
    const targetPixelH = Math.max(1, Math.round(rect.height * dpr));

    const prev = lastDrawnRef.current;
    if (
      !force &&
      prev &&
      prev.liftId === liftId &&
      prev.frameIndex === frameIndex &&
      prev.img === image &&
      prev.width === targetPixelW &&
      prev.height === targetPixelH
    ) {
      return;
    }

    if (canvas.width !== targetPixelW || canvas.height !== targetPixelH) {
      canvas.width = targetPixelW;
      canvas.height = targetPixelH;
    }

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const cover = computeAtlasCoverRect(
      targetPixelW,
      targetPixelH,
      image.naturalWidth || ATLAS_FRAME_WIDTH,
      image.naturalHeight || ATLAS_FRAME_HEIGHT,
    );

    ctx.fillStyle = "#090A0C";
    ctx.fillRect(0, 0, targetPixelW, targetPixelH);
    ctx.drawImage(image, cover.dx, cover.dy, cover.dw, cover.dh);

    lastDrawnRef.current = {
      liftId,
      frameIndex,
      width: targetPixelW,
      height: targetPixelH,
      img: image,
    };

    setHasPaintedCanvas((alreadyPainted) =>
      alreadyPainted ? alreadyPainted : true,
    );
  };

  useImperativeHandle(
    ref,
    () => ({
      drawFrame(liftId: AtlasLiftId, frameIndex: number, force = false) {
        paintCanvas(liftId, frameIndex, force);
      },
    }),
    [],
  );

  // Lazy-stream only the active lift's 36 WebP frames once Section 04 is near viewport
  useEffect(() => {
    if (!shouldPreload || prefersReducedMotion) return;
    if (startedPreloadsRef.current.has(activeLift)) {
      const target = desiredStateRef.current;
      paintCanvas(activeLift, target.frameIndex, true);
      return;
    }

    startedPreloadsRef.current.add(activeLift);
    const slots: (HTMLImageElement | null)[] = Array.from(
      { length: ATLAS_FRAME_COUNT },
      () => null,
    );
    frameCacheRef.current.set(activeLift, slots);

    let cancelled = false;

    for (const index of PRELOAD_ORDER) {
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        if (cancelled) return;
        slots[index] = img;
        const current = desiredStateRef.current;
        if (current.liftId === activeLift) {
          paintCanvas(activeLift, current.frameIndex, false);
        }
      };
      img.src = getAtlasFrameUrl(activeLift, index);
    }

    return () => {
      cancelled = true;
    };
  }, [activeLift, shouldPreload, prefersReducedMotion]);

  // Repaint crisply on viewport resize
  useEffect(() => {
    if (prefersReducedMotion) return;
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      const current = desiredStateRef.current;
      paintCanvas(current.liftId, current.frameIndex, true);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const posterSrc = prefersReducedMotion
    ? getAtlasFrameUrl(activeLift, ATLAS_PEAK_FRAME_INDEX)
    : posterSrcByLift[activeLift];

  return (
    <div
      ref={containerRef}
      data-slot="atlas-canvas-stage"
      className="relative h-full w-full overflow-hidden bg-background"
    >
      {/* Immediate poster fallback (frame-001 normal / frame-018 reduced-motion; zero LCP bloat) */}
      <Image
        src={posterSrc}
        alt={posterAltByLift[activeLift]}
        fill
        sizes="(min-width: 1024px) 100vw, 100vw"
        data-slot="atlas-poster-image"
        className="object-cover object-right select-none"
      />

      {/* 60fps DPR-clamped motion canvas layered directly above poster with zero black flash */}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={canvasAriaLabel}
        data-slot="atlas-motion-canvas"
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200 motion-reduce:hidden",
          hasPaintedCanvas && !prefersReducedMotion
            ? "opacity-100"
            : "opacity-0",
        )}
      />

      {/* Seamless multi-edge #090A0C vignette feathering (zero visible rectangle seams) */}
      <div
        aria-hidden="true"
        data-slot="atlas-edge-feather"
        className="pointer-events-none absolute inset-0 z-[5]"
        style={{
          backgroundImage: [
            "linear-gradient(90deg, var(--background) 0%, var(--background) 16%, color-mix(in srgb, var(--background) 86%, transparent) 28%, color-mix(in srgb, var(--background) 32%, transparent) 38%, transparent 46%)",
            "linear-gradient(270deg, var(--background) 0%, color-mix(in srgb, var(--background) 55%, transparent) 4%, transparent 10%)",
            "linear-gradient(180deg, var(--background) 0%, color-mix(in srgb, var(--background) 62%, transparent) 5%, transparent 15%)",
            "linear-gradient(0deg, var(--background) 0%, color-mix(in srgb, var(--background) 70%, transparent) 5%, transparent 14%)",
          ].join(", "),
        }}
      />
    </div>
  );
});
