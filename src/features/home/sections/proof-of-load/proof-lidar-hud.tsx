"use client";

import {
  useCallback,
  useImperativeHandle,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import {
  clampReconstructionProgress,
  formatWeekNumber,
} from "@/features/home/sections/proof-of-load/proof-data";
import { cn } from "@/lib/utils";

export type ProofLidarHudHandle = Readonly<{
  /** Updates ruler handle & fill transforms at 60fps with zero React re-renders. */
  syncProgressVisuals: (progress: number) => void;
}>;

export type ProofLidarHudCopy = Readonly<{
  sliderLabel: string;
  reconstructionLabel: string;
  weekShortPrefix: string;
  weekPrefix: string;
  reducedModeGroupLabel: string;
}>;

export type ProofLidarHudProps = Readonly<{
  progress: number;
  percent: number;
  totalWeeks: number;
  prefersReducedMotion: boolean;
  copy: ProofLidarHudCopy;
  onProgressChange: (nextProgress: number, immediate?: boolean) => void;
  ref?: Ref<ProofLidarHudHandle>;
}>;

const VERTICAL_TICK_COUNT = 25;
const HORIZONTAL_TICK_COUNT = 21;
const STEP_SMALL = 0.05;
const STEP_LARGE = 0.15;

function clamp01(value: number): number {
  return clampReconstructionProgress(value);
}

/**
 * Far-right Leica vertical optical vernier gauge (desktop lg+), ergonomic
 * horizontal reconstruction slider directly below the 1:1 mobile stage (< lg),
 * and instant Week 01 / Week 12-16 switch under `prefers-reduced-motion`.
 */
export function ProofLidarHud({
  progress,
  percent,
  totalWeeks,
  prefersReducedMotion,
  copy,
  onProgressChange,
  ref,
}: ProofLidarHudProps) {
  const verticalTrackRef = useRef<HTMLDivElement | null>(null);
  const verticalFillRef = useRef<HTMLSpanElement | null>(null);
  const verticalHandleWrapRef = useRef<HTMLDivElement | null>(null);

  const horizontalTrackRef = useRef<HTMLDivElement | null>(null);
  const horizontalFillRef = useRef<HTMLSpanElement | null>(null);
  const horizontalHandleWrapRef = useRef<HTMLDivElement | null>(null);

  const draggingVerticalRef = useRef(false);
  const draggingHorizontalRef = useRef(false);

  const applyVisualTransforms = useCallback((nextProgress: number) => {
    const p = clamp01(nextProgress);
    const pct = `${(p * 100).toFixed(3)}%`;

    if (verticalFillRef.current) {
      verticalFillRef.current.style.transform = `scaleY(${p.toFixed(4)})`;
    }
    if (verticalHandleWrapRef.current) {
      verticalHandleWrapRef.current.style.top = pct;
    }

    if (horizontalFillRef.current) {
      horizontalFillRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
    }
    if (horizontalHandleWrapRef.current) {
      horizontalHandleWrapRef.current.style.left = pct;
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      syncProgressVisuals: applyVisualTransforms,
    }),
    [applyVisualTransforms],
  );

  const handleSliderKeyDown = useCallback(
    (
      event: KeyboardEvent<HTMLDivElement>,
      orientation: "vertical" | "horizontal",
    ) => {
      let next: number | null = null;
      if (orientation === "vertical") {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          next = clamp01(progress + STEP_SMALL);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          next = clamp01(progress - STEP_SMALL);
        } else if (event.key === "PageDown") {
          next = clamp01(progress + STEP_LARGE);
        } else if (event.key === "PageUp") {
          next = clamp01(progress - STEP_LARGE);
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = 1;
        }
      } else {
        if (event.key === "ArrowRight" || event.key === "ArrowUp") {
          next = clamp01(progress + STEP_SMALL);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
          next = clamp01(progress - STEP_SMALL);
        } else if (event.key === "PageUp") {
          next = clamp01(progress + STEP_LARGE);
        } else if (event.key === "PageDown") {
          next = clamp01(progress - STEP_LARGE);
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = 1;
        }
      }

      if (next !== null) {
        event.preventDefault();
        applyVisualTransforms(next);
        onProgressChange(next, prefersReducedMotion);
      }
    },
    [applyVisualTransforms, onProgressChange, prefersReducedMotion, progress],
  );

  const updateFromVerticalPointer = useCallback(
    (clientY: number) => {
      const track = verticalTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = clamp01((clientY - rect.top) / rect.height);
      applyVisualTransforms(ratio);
      onProgressChange(ratio, prefersReducedMotion);
    },
    [applyVisualTransforms, onProgressChange, prefersReducedMotion],
  );

  const handleVerticalPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      draggingVerticalRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      updateFromVerticalPointer(event.clientY);
    },
    [updateFromVerticalPointer],
  );

  const handleVerticalPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!draggingVerticalRef.current) return;
      updateFromVerticalPointer(event.clientY);
    },
    [updateFromVerticalPointer],
  );

  const handleVerticalPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!draggingVerticalRef.current) return;
      draggingVerticalRef.current = false;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    },
    [],
  );

  const updateFromHorizontalPointer = useCallback(
    (clientX: number) => {
      const track = horizontalTrackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clamp01((clientX - rect.left) / rect.width);
      applyVisualTransforms(ratio);
      onProgressChange(ratio, prefersReducedMotion);
    },
    [applyVisualTransforms, onProgressChange, prefersReducedMotion],
  );

  const handleHorizontalPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      draggingHorizontalRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      updateFromHorizontalPointer(event.clientX);
    },
    [updateFromHorizontalPointer],
  );

  const handleHorizontalPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!draggingHorizontalRef.current) return;
      updateFromHorizontalPointer(event.clientX);
    },
    [updateFromHorizontalPointer],
  );

  const handleHorizontalPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!draggingHorizontalRef.current) return;
      draggingHorizontalRef.current = false;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    },
    [],
  );

  const finalWeekCode = `${copy.weekShortPrefix}${formatWeekNumber(totalWeeks)}`;
  const startWeekCode = `${copy.weekShortPrefix}01`;
  const baselineToggleLabel = `${copy.weekPrefix} 01`;
  const reconstructedToggleLabel = `${copy.weekPrefix} ${formatWeekNumber(totalWeeks)}`;
  const initialPct = `${(clamp01(progress) * 100).toFixed(3)}%`;
  const valueText = `${copy.reconstructionLabel} ${percent}%`;
  const axisCoordinate = clamp01(progress).toFixed(2);

  return (
    <>
      {/* Desktop Far-Right Hairline Leica Vertical Vernier Gauge */}
      <aside
        data-slot="proof-lidar-vernier-desktop"
        className="pointer-events-auto absolute top-1/2 right-8 z-20 hidden -translate-y-1/2 flex-col items-end gap-4 select-none lg:flex xl:right-12"
      >
        {/* Top Domain Cap (Week 12/16 Reconstructed Reality above laser) */}
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-brand tabular-nums">
            {finalWeekCode}
          </span>
          <span className="font-mono text-[9.5px] tracking-[0.16em] text-muted-foreground/75 tabular-nums">
            Z · {axisCoordinate}
          </span>
        </div>

        {/* Interactive 1px Vertical Optical Ruler + Draggable Handle */}
        <div
          ref={verticalTrackRef}
          onPointerDown={handleVerticalPointerDown}
          onPointerMove={handleVerticalPointerMove}
          onPointerUp={handleVerticalPointerUp}
          onPointerCancel={handleVerticalPointerUp}
          className="relative flex h-[clamp(300px,46svh,420px)] w-11 cursor-ns-resize touch-none items-center justify-end"
        >
          {/* Precision Swiss Vernier Ticks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-2 flex flex-col justify-between"
          >
            {Array.from({ length: VERTICAL_TICK_COUNT }, (_, idx) => {
              const isMajor = idx % 6 === 0;
              const isMedium = !isMajor && idx % 3 === 0;
              return (
                <span
                  key={idx}
                  className={cn(
                    "ml-auto block h-px",
                    isMajor
                      ? "w-4 bg-foreground/34"
                      : isMedium
                        ? "w-2.5 bg-foreground/20"
                        : "w-1.5 bg-foreground/10",
                  )}
                />
              );
            })}
          </div>

          {/* Base 1px Vertical Hairline Axis */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-2 w-px bg-foreground/16"
          />

          {/* Illuminated #C8FF00 Reconstructed Zone Fill (Top -> Laser Plane) */}
          <span
            ref={verticalFillRef}
            aria-hidden="true"
            style={{ transform: `scaleY(${clamp01(progress).toFixed(4)})` }}
            className="pointer-events-none absolute inset-y-0 right-2 w-px origin-top bg-brand shadow-[0_0_8px_color-mix(in_srgb,var(--brand)_65%,transparent)]"
          />

          {/* Accessible Draggable & Keyboard Vertical Slider Handle */}
          <div
            ref={verticalHandleWrapRef}
            style={{ top: initialPct }}
            className="absolute right-0 -translate-y-1/2"
          >
            <div
              role="slider"
              id="proof-lidar-slider-desktop"
              tabIndex={0}
              aria-label={copy.sliderLabel}
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={valueText}
              data-slot="proof-lidar-slider"
              onKeyDown={(event) => handleSliderKeyDown(event, "vertical")}
              className="group flex min-h-11 min-w-11 cursor-grab items-center justify-end pr-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:cursor-grabbing"
            >
              {/* Optical horizontal laser wing connecting ruler to chamber */}
              <span
                aria-hidden="true"
                className="h-px w-6 bg-brand/85 transition-[width,background-color] duration-(--motion-fast) group-hover:w-8 group-hover:bg-brand motion-reduce:transition-none"
              />
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full border border-brand bg-background shadow-[0_0_12px_color-mix(in_srgb,var(--brand)_80%,transparent)] transition-transform duration-(--motion-fast) group-hover:scale-125 group-active:scale-95 motion-reduce:transition-none"
              />
            </div>
          </div>
        </div>

        {/* Bottom Domain Cap (Week 01 Raw Lidar below laser) */}
        <span className="font-mono text-[11px] font-medium tracking-[0.18em] text-muted-foreground tabular-nums">
          {startWeekCode}
        </span>

        {/* Live Compact Mono Reconstruction Readout */}
        <div
          data-slot="proof-lidar-readout-desktop"
          className="mt-1 flex flex-col items-end gap-2 text-right"
        >
          <p className="font-mono text-[11px] font-medium tracking-[0.16em] whitespace-nowrap text-foreground/86 uppercase tabular-nums">
            {copy.reconstructionLabel} ·{" "}
            <span className="font-semibold text-brand">{percent}%</span>
          </p>

          {prefersReducedMotion ? (
            <div
              role="group"
              aria-label={copy.reducedModeGroupLabel}
              className="flex items-center gap-3 pt-1"
            >
              <button
                type="button"
                aria-pressed={percent <= 5}
                onClick={() => onProgressChange(0, true)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center font-mono text-[11px] tracking-[0.14em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
                  percent <= 5
                    ? "font-semibold text-brand"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {baselineToggleLabel}
              </button>
              <span aria-hidden="true" className="text-foreground/25">
                /
              </span>
              <button
                type="button"
                aria-pressed={percent >= 95}
                onClick={() => onProgressChange(1, true)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center font-mono text-[11px] tracking-[0.14em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
                  percent >= 95
                    ? "font-semibold text-brand"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {reconstructedToggleLabel}
              </button>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Mobile / Tablet Ergonomic Horizontal Reconstruction Vernier (< lg) */}
      <div
        data-slot="proof-lidar-vernier-mobile"
        className="flex w-full flex-col gap-2.5 lg:hidden"
      >
        <div className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.16em] uppercase tabular-nums">
          <span className="text-muted-foreground">{startWeekCode}</span>
          <span className="text-foreground/88">
            {copy.reconstructionLabel} ·{" "}
            <span className="font-semibold text-brand">{percent}%</span>
          </span>
          <span className="font-semibold text-brand">{finalWeekCode}</span>
        </div>

        <div
          ref={horizontalTrackRef}
          onPointerDown={handleHorizontalPointerDown}
          onPointerMove={handleHorizontalPointerMove}
          onPointerUp={handleHorizontalPointerUp}
          onPointerCancel={handleHorizontalPointerUp}
          className="relative flex h-11 w-full cursor-ew-resize touch-none items-center select-none"
        >
          {/* Fine Horizontal Leica Ticks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-between"
          >
            {Array.from({ length: HORIZONTAL_TICK_COUNT }, (_, idx) => {
              const isMajor = idx % 5 === 0;
              return (
                <span
                  key={idx}
                  className={cn(
                    "block w-px",
                    isMajor ? "h-3 bg-foreground/28" : "h-1.5 bg-foreground/12",
                  )}
                />
              );
            })}
          </div>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-foreground/18"
          />

          <span
            ref={horizontalFillRef}
            aria-hidden="true"
            style={{ transform: `scaleX(${clamp01(progress).toFixed(4)})` }}
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px origin-left -translate-y-1/2 bg-brand shadow-[0_0_8px_color-mix(in_srgb,var(--brand)_65%,transparent)]"
          />

          <div
            ref={horizontalHandleWrapRef}
            style={{ left: initialPct }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div
              role="slider"
              id="proof-lidar-slider-mobile"
              tabIndex={0}
              aria-label={copy.sliderLabel}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-valuetext={valueText}
              data-slot="proof-lidar-slider-mobile"
              onKeyDown={(event) => handleSliderKeyDown(event, "horizontal")}
              className="flex min-h-11 min-w-11 cursor-grab items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:cursor-grabbing"
            >
              <span
                aria-hidden="true"
                className="size-3.5 rounded-full border-2 border-brand bg-background shadow-[0_0_12px_color-mix(in_srgb,var(--brand)_80%,transparent)]"
              />
            </div>
          </div>
        </div>

        {prefersReducedMotion ? (
          <div
            role="group"
            aria-label={copy.reducedModeGroupLabel}
            className="flex items-center justify-center gap-5"
          >
            <button
              type="button"
              aria-pressed={percent <= 5}
              onClick={() => onProgressChange(0, true)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center font-mono text-xs tracking-[0.14em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
                percent <= 5
                  ? "font-semibold text-brand"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {baselineToggleLabel}
            </button>
            <span aria-hidden="true" className="text-foreground/25">
              /
            </span>
            <button
              type="button"
              aria-pressed={percent >= 95}
              onClick={() => onProgressChange(1, true)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center font-mono text-xs tracking-[0.14em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand",
                percent >= 95
                  ? "font-semibold text-brand"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {reconstructedToggleLabel}
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}
