"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import {
  computeBowlLensRotation,
  computeOpticalRingCalibration,
  NUTRITION_BOWL_SIZE,
  OPTICAL_DIAL_TICKS,
  OPTICAL_RING_CENTER,
  OPTICAL_RING_CIRCUMFERENCE,
  OPTICAL_RING_RADIUS,
  OPTICAL_RING_VIEWBOX_SIZE,
  TRAINING_DAY_IDS,
  TRAINING_DAY_PROFILES,
  type MacroKey,
  type TrainingDayId,
} from "@/features/home/sections/personal-cabinet/nutrition-math";
import { cn } from "@/lib/utils";

export type NutritionOpticalRingProps = Readonly<{
  activeDayId: TrainingDayId;
  focusedMacro: MacroKey | null;
  reducedMotion: boolean;
  mealLabels: Readonly<Record<TrainingDayId, string>>;
  bowlAlts: Readonly<Record<TrainingDayId, string>>;
  macroFullLabels: Readonly<Record<MacroKey, string>>;
  energyShareSuffix: string;
  ringHint: string;
  ringAriaLabel: string;
}>;

const SPRING_LENS = {
  type: "spring" as const,
  stiffness: 250,
  damping: 32,
  mass: 0.9,
};

const SPRING_ARC = {
  type: "spring" as const,
  stiffness: 280,
  damping: 34,
  mass: 0.85,
};

const INSTANT_TRANSITION = { duration: 0 };

const CIRCUMFERENCE_DASH_ARRAY = `${OPTICAL_RING_CIRCUMFERENCE.toFixed(2)} ${OPTICAL_RING_CIRCUMFERENCE.toFixed(2)}`;

/**
 * Circular optical bowl stage with a concentric 72-tick Leica degree dial and
 * 3 spring-animated proportional macro SVG arcs. Uses a circular aperture mask
 * plus a soft radial `#090A0C` edge vignette so bowl imagery melts invisibly
 * into pure matte Obsidian Carbon with zero rectangular edge artifacts.
 */
export function NutritionOpticalRing({
  activeDayId,
  focusedMacro,
  reducedMotion,
  mealLabels,
  bowlAlts,
  macroFullLabels,
  energyShareSuffix,
  ringHint,
  ringAriaLabel,
}: NutritionOpticalRingProps) {
  const calibration = computeOpticalRingCalibration(activeDayId);
  const focusedSegment = focusedMacro
    ? (calibration.segments.find((seg) => seg.key === focusedMacro) ?? null)
    : null;

  const lensTransition = reducedMotion ? INSTANT_TRANSITION : SPRING_LENS;
  const arcTransition = reducedMotion ? INSTANT_TRANSITION : SPRING_ARC;

  return (
    <div
      data-slot="nutrition-optical-ring"
      data-active-day={activeDayId}
      data-focused-macro={focusedMacro ?? "none"}
      className="flex flex-col items-center"
    >
      {/* Square concentric bowl + Leica optical calibration ring */}
      <div className="relative mx-auto aspect-square w-[min(82vw,310px)] sm:w-[340px] lg:w-[min(100%,472px)]">
        {/* Inner circular aperture: all 3 studio bowls pre-mounted for zero-flash,
            interruptible +/- 8 deg Leica optical lens-detent crossfading */}
        <div
          data-slot="nutrition-bowl-aperture"
          className="absolute inset-[11%] overflow-hidden rounded-full bg-background"
        >
          {TRAINING_DAY_IDS.map((dayId) => {
            const isActive = dayId === activeDayId;
            const profile = TRAINING_DAY_PROFILES[dayId];
            const targetRotate = reducedMotion
              ? 0
              : computeBowlLensRotation(dayId, activeDayId);
            const targetScale = reducedMotion ? 1.12 : isActive ? 1.12 : 1.06;

            return (
              <motion.div
                key={dayId}
                data-slot={`nutrition-bowl-${dayId}`}
                data-active={isActive ? "true" : "false"}
                aria-hidden={!isActive}
                initial={false}
                animate={{
                  opacity: isActive ? 1 : 0,
                  rotate: targetRotate,
                  scale: targetScale,
                }}
                transition={lensTransition}
                className={cn(
                  "pointer-events-none absolute inset-0 will-change-transform",
                  isActive ? "z-10" : "z-0",
                )}
              >
                <Image
                  src={profile.imageSrc}
                  alt={isActive ? bowlAlts[dayId] : ""}
                  width={NUTRITION_BOWL_SIZE}
                  height={NUTRITION_BOWL_SIZE}
                  sizes="(max-width: 639px) 310px, (max-width: 1023px) 340px, 472px"
                  quality={90}
                  className="h-full w-full object-cover select-none"
                />
              </motion.div>
            );
          })}

          {/* Soft radial #090A0C edge vignette guaranteeing invisible void merge */}
          <div
            aria-hidden="true"
            data-slot="nutrition-bowl-vignette"
            className="pointer-events-none absolute inset-0 z-20 rounded-full"
            style={{
              background:
                "radial-gradient(circle, transparent 60%, rgba(9,10,12,0.48) 82%, #090A0C 99%)",
            }}
          />
        </div>

        {/* Concentric Leica 72-tick degree dial + 3 proportional macro arcs */}
        <svg
          viewBox={`0 0 ${OPTICAL_RING_VIEWBOX_SIZE} ${OPTICAL_RING_VIEWBOX_SIZE}`}
          role="img"
          aria-label={ringAriaLabel}
          data-slot="nutrition-leica-svg"
          className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
        >
          {/* 72-tick Leica optical degree dial + 4 crisp cardinal crosshairs */}
          <g data-slot="nutrition-leica-ticks" aria-hidden="true">
            {OPTICAL_DIAL_TICKS.map((tick) => (
              <line
                key={tick.index}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                data-tick-kind={tick.isCardinal ? "cardinal" : "minor"}
                stroke={
                  tick.isCardinal
                    ? "rgba(243,244,239,0.34)"
                    : "rgba(243,244,239,0.12)"
                }
                strokeWidth={tick.isCardinal ? 1.25 : 0.9}
              />
            ))}
          </g>

          {/* Subtle continuous calibration rail under the 3 proportional arcs */}
          <circle
            cx={OPTICAL_RING_CENTER}
            cy={OPTICAL_RING_CENTER}
            r={OPTICAL_RING_RADIUS}
            fill="none"
            stroke="rgba(243,244,239,0.06)"
            strokeWidth={1}
          />

          {/* 3 mathematically proportional spring-animated macro arcs */}
          {calibration.segments.map((segment) => {
            const isFocused = focusedMacro === segment.key;
            const isDimmed = focusedMacro !== null && !isFocused;

            return (
              <motion.g
                key={segment.key}
                initial={false}
                animate={{ rotate: segment.startDeg }}
                transition={arcTransition}
                style={{
                  transformOrigin: `${OPTICAL_RING_CENTER}px ${OPTICAL_RING_CENTER}px`,
                }}
              >
                <motion.circle
                  cx={OPTICAL_RING_CENTER}
                  cy={OPTICAL_RING_CENTER}
                  r={OPTICAL_RING_RADIUS}
                  fill="none"
                  stroke={segment.stroke}
                  strokeLinecap="butt"
                  strokeDasharray={CIRCUMFERENCE_DASH_ARRAY}
                  data-slot={`nutrition-arc-${segment.key}`}
                  data-macro-percentage={segment.percentage}
                  initial={false}
                  animate={{
                    strokeDashoffset: segment.dashOffset,
                    strokeWidth: isFocused ? 4 : 2.5,
                    opacity: isDimmed ? 0.25 : 1,
                  }}
                  transition={arcTransition}
                />
              </motion.g>
            );
          })}
        </svg>
      </div>

      {/* Centered 1-line meal composition + whisper-clean macro focus readout */}
      <div className="mt-5 flex w-full flex-col items-center gap-1.5 text-center sm:mt-6">
        <p
          data-slot="nutrition-meal-label"
          className="font-mono text-[11px] font-medium tracking-[0.14em] text-foreground/85 uppercase sm:text-xs"
        >
          {mealLabels[activeDayId]}
        </p>
        <p
          data-slot="nutrition-macro-share-readout"
          aria-live="polite"
          className={cn(
            "min-h-4 font-mono text-[11px] tracking-[0.14em] uppercase tabular-nums transition-colors duration-(--motion-fast)",
            focusedSegment
              ? focusedSegment.key === "carbs"
                ? "text-brand"
                : "text-foreground"
              : "text-muted-foreground",
          )}
        >
          {focusedSegment
            ? `${macroFullLabels[focusedSegment.key]} · ${focusedSegment.percentage}% ${energyShareSuffix}`
            : ringHint}
        </p>
      </div>
    </div>
  );
}
