"use client";

import { useState, type RefObject } from "react";
import type { KineticMode } from "@/features/home/ui/kinetic-field-math";
import { cn } from "@/lib/utils";

export const VERNIER_TICK_COUNT = 25;
export const VERNIER_INTERVALS = 24;
export const VERNIER_MIN_POINTER_RATIO = 0.04;
export const VERNIER_MAX_POINTER_RATIO = 0.96;

export const VERNIER_MODE_DETENT_TICKS: Readonly<Record<KineticMode, number>> =
  {
    strength: 4,
    hypertrophy: 12,
    performance: 20,
  };

export const VERNIER_MODE_DETENT_RATIOS: Readonly<Record<KineticMode, number>> =
  {
    strength: VERNIER_MODE_DETENT_TICKS.strength / VERNIER_INTERVALS,
    hypertrophy: VERNIER_MODE_DETENT_TICKS.hypertrophy / VERNIER_INTERVALS,
    performance: VERNIER_MODE_DETENT_TICKS.performance / VERNIER_INTERVALS,
  };

type VernierTickKind = "major" | "medium" | "minor";

type VernierTickSpec = Readonly<{
  index: number;
  x: number;
  y1: number;
  kind: VernierTickKind;
  detentMode?: KineticMode;
}>;

const VIEWBOX_WIDTH = 240;
const VIEWBOX_HEIGHT = 20;

const DETENT_BY_TICK_INDEX: Readonly<Record<number, KineticMode>> = {
  [VERNIER_MODE_DETENT_TICKS.strength]: "strength",
  [VERNIER_MODE_DETENT_TICKS.hypertrophy]: "hypertrophy",
  [VERNIER_MODE_DETENT_TICKS.performance]: "performance",
};

const VERNIER_TICKS: readonly VernierTickSpec[] = Array.from(
  { length: VERNIER_TICK_COUNT },
  (_, index) => {
    const detentMode = DETENT_BY_TICK_INDEX[index];
    if (detentMode) {
      return {
        index,
        x: index * 10,
        y1: VIEWBOX_HEIGHT - 12,
        kind: "major",
        detentMode,
      };
    }
    if (index % 8 === 0) {
      return {
        index,
        x: index * 10,
        y1: VIEWBOX_HEIGHT - 8,
        kind: "medium",
      };
    }
    return {
      index,
      x: index * 10,
      y1: VIEWBOX_HEIGHT - 5,
      kind: "minor",
    };
  },
);

const TICK_STROKE_BY_KIND: Readonly<Record<VernierTickKind, string>> = {
  minor: "rgba(243,244,239,0.20)",
  medium: "rgba(243,244,239,0.34)",
  major: "rgba(243,244,239,0.52)",
};

/**
 * Compute the normalized [0, 1] horizontal position of the Vernier needle.
 *
 * - Under active fine-pointer tracking, clamps `pointerRatioX` strictly to
 *   [0.04, 0.96] (falling back to the active mode detent on non-finite input).
 * - When inactive (initial load, pointer leave, touch pointers, or reduced
 *   motion), locks precisely onto the active mode detent tick:
 *   strength -> 4/24, hypertrophy -> 12/24, performance -> 20/24.
 */
export function computeVernierNeedleRatio(
  mode: KineticMode,
  pointerRatioX: number,
  isPointerActive: boolean,
): number {
  const detentRatio = VERNIER_MODE_DETENT_RATIOS[mode];
  if (!isPointerActive) return detentRatio;
  if (!Number.isFinite(pointerRatioX)) return detentRatio;
  return Math.min(
    VERNIER_MAX_POINTER_RATIO,
    Math.max(VERNIER_MIN_POINTER_RATIO, pointerRatioX),
  );
}

export type VernierScaleProps = Readonly<{
  activeMode: KineticMode;
  needleRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}>;

/**
 * Precision Porsche Design / Leica M optical Vernier calibration scale.
 * Purely decorative (`aria-hidden="true"`): renders a 25-tick graduated hairline
 * ruler anchored to whole-pixel breakpoint pitches (120 / 168 / 192 / 216 px)
 * with a GPU-composited Kinetic Lime needle driven externally via DOM ref.
 */
export function VernierScale({
  activeMode,
  needleRef,
  className,
}: VernierScaleProps) {
  // Capture initial detent ratio once so SSR is exact while subsequent mode
  // switches never overwrite live rAF-driven needle transforms mid-glide.
  const [initialRatio] = useState(() =>
    computeVernierNeedleRatio(activeMode, 0, false),
  );

  return (
    <div
      aria-hidden="true"
      data-slot="vernier-scale"
      data-vernier-mode={activeMode}
      className={cn(
        "relative h-5 w-[120px] shrink-0 select-none sm:w-[168px] md:w-[192px] lg:w-[216px]",
        className,
      )}
    >
      <svg
        data-slot="vernier-ruler"
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        preserveAspectRatio="none"
        fill="none"
        focusable="false"
        className="block h-full w-full overflow-visible"
      >
        <line
          x1={0}
          y1={VIEWBOX_HEIGHT - 0.5}
          x2={VIEWBOX_WIDTH}
          y2={VIEWBOX_HEIGHT - 0.5}
          stroke="rgba(243,244,239,0.12)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
        {VERNIER_TICKS.map((tick) => {
          const isActiveDetent = tick.detentMode === activeMode;
          return (
            <line
              key={tick.index}
              x1={tick.x}
              y1={tick.y1}
              x2={tick.x}
              y2={VIEWBOX_HEIGHT}
              data-vernier-tick={tick.kind}
              data-vernier-detent={tick.detentMode}
              data-active={
                tick.detentMode
                  ? isActiveDetent
                    ? "true"
                    : "false"
                  : undefined
              }
              stroke={
                isActiveDetent ? "var(--brand)" : TICK_STROKE_BY_KIND[tick.kind]
              }
              strokeOpacity={isActiveDetent ? 0.85 : 1}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              className={
                tick.detentMode
                  ? "transition-[stroke,stroke-opacity] duration-(--motion-standard)"
                  : undefined
              }
            />
          );
        })}
      </svg>

      <div
        ref={needleRef}
        data-slot="vernier-needle"
        style={{
          transform: `translate3d(${(initialRatio * 100).toFixed(3)}%, 0, 0)`,
        }}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <svg
          width="8"
          height="20"
          viewBox="0 0 8 20"
          fill="none"
          focusable="false"
          className="absolute bottom-0 left-0 -translate-x-1/2 overflow-visible"
        >
          <polygon points="2,0.5 6,0.5 4,4" fill="var(--brand)" />
          <rect x="3.25" y="4" width="1.5" height="16" fill="var(--brand)" />
        </svg>
      </div>
    </div>
  );
}
