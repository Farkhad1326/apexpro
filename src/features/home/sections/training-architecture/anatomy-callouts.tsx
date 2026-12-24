"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, RotateCw, X } from "lucide-react";
import {
  ANATOMY_SET_LIMITS,
  ANATOMY_ZONE_ANCHORS,
  getVisibleExercisesForZone,
  MUSCLE_ZONE_IDS,
  PRIMARY_CALLOUT_ZONES,
  type ExerciseId,
  type MuscleZoneId,
  type ZoneSetsMap,
} from "@/features/home/sections/training-architecture/anatomy-zones";
import { cn } from "@/lib/utils";

export type AnatomyCalloutsCopy = Readonly<{
  muscles: Readonly<Record<MuscleZoneId, string>>;
  exercises: Readonly<Record<ExerciseId, string>>;
  setsUnit: string;
  setsPerWeek: string;
  calloutsGroupLabel: string;
  inspector: Readonly<{
    weeklyVolume: string;
    assignedLifts: string;
    cycleLift: string;
    decreaseSets: string;
    increaseSets: string;
    close: string;
    customActiveNote: string;
    zoneSelectorLabel: string;
  }>;
}>;

type LeaderGeometry = Readonly<{
  zone: (typeof PRIMARY_CALLOUT_ZONES)[number];
  dotX: number;
  dotY: number;
  elbowX: number;
  elbowY: number;
  endX: number;
  endY: number;
  align: "left" | "right";
  labelLeftPercent: number;
  labelTopPercent: number;
}>;

// Exact 300x400 plate-locked geometry (45-degree Swiss elbows locked onto tightened anchor dots)
const DESKTOP_LEADERS: readonly LeaderGeometry[] = [
  {
    zone: "chest",
    dotX: ANATOMY_ZONE_ANCHORS.chest.x * 300,
    dotY: ANATOMY_ZONE_ANCHORS.chest.y * 400,
    elbowX: ANATOMY_ZONE_ANCHORS.chest.x * 300 - 46,
    elbowY: ANATOMY_ZONE_ANCHORS.chest.y * 400 - 46,
    endX: -24,
    endY: ANATOMY_ZONE_ANCHORS.chest.y * 400 - 46,
    align: "left",
    labelLeftPercent: -8,
    labelTopPercent: ((ANATOMY_ZONE_ANCHORS.chest.y * 400 - 46) / 400) * 100,
  },
  {
    zone: "upperBack",
    dotX: ANATOMY_ZONE_ANCHORS.upperBack.x * 300,
    dotY: ANATOMY_ZONE_ANCHORS.upperBack.y * 400,
    elbowX: ANATOMY_ZONE_ANCHORS.upperBack.x * 300 + 46,
    elbowY: ANATOMY_ZONE_ANCHORS.upperBack.y * 400 - 46,
    endX: 370,
    endY: ANATOMY_ZONE_ANCHORS.upperBack.y * 400 - 46,
    align: "right",
    labelLeftPercent:
      ((ANATOMY_ZONE_ANCHORS.upperBack.x * 300 + 50) / 300) * 100,
    labelTopPercent:
      ((ANATOMY_ZONE_ANCHORS.upperBack.y * 400 - 46) / 400) * 100,
  },
  {
    zone: "quads",
    dotX: ANATOMY_ZONE_ANCHORS.quads.x * 300,
    dotY: ANATOMY_ZONE_ANCHORS.quads.y * 400,
    elbowX: ANATOMY_ZONE_ANCHORS.quads.x * 300 + 44,
    elbowY: ANATOMY_ZONE_ANCHORS.quads.y * 400 - 44,
    endX: 354,
    endY: ANATOMY_ZONE_ANCHORS.quads.y * 400 - 44,
    align: "right",
    labelLeftPercent: ((ANATOMY_ZONE_ANCHORS.quads.x * 300 + 48) / 300) * 100,
    labelTopPercent: ((ANATOMY_ZONE_ANCHORS.quads.y * 400 - 44) / 400) * 100,
  },
];

export type DesktopLeaderOverlayProps = Readonly<{
  setsByZone: ZoneSetsMap;
  hoveredZone: MuscleZoneId | null;
  selectedZone: MuscleZoneId | null;
  copy: AnatomyCalloutsCopy;
  onHoverZone: (zone: MuscleZoneId | null) => void;
  onSelectZone: (zone: MuscleZoneId) => void;
}>;

/**
 * Desktop 1px Swiss leader-line vector layer and accessible callout buttons
 * mounted in the exact 3:4 coordinate space of the anatomical sculpture.
 */
export function DesktopLeaderOverlay({
  setsByZone,
  hoveredZone,
  selectedZone,
  copy,
  onHoverZone,
  onSelectZone,
}: DesktopLeaderOverlayProps) {
  const secondaryActiveZone =
    selectedZone === "arms" || selectedZone === "core"
      ? selectedZone
      : hoveredZone === "arms" || hoveredZone === "core"
        ? hoveredZone
        : null;

  return (
    <div
      data-slot="anatomy-leader-overlay"
      role="group"
      aria-label={copy.calloutsGroupLabel}
      className="pointer-events-none absolute inset-0 hidden lg:block"
    >
      <svg
        viewBox="0 0 300 400"
        aria-hidden="true"
        className="h-full w-full overflow-visible"
      >
        {DESKTOP_LEADERS.map((leader) => {
          const isLit =
            hoveredZone === leader.zone || selectedZone === leader.zone;
          const strokeColor = isLit
            ? "var(--brand)"
            : "rgba(243, 244, 239, 0.45)";
          const polylinePoints = `${leader.endX},${leader.endY} ${leader.elbowX},${leader.elbowY} ${leader.dotX},${leader.dotY}`;
          return (
            <g
              key={leader.zone}
              data-leader-zone={leader.zone}
              data-active={isLit ? "true" : "false"}
            >
              {/* 1px Swiss hairline leader path */}
              <polyline
                points={polylinePoints}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isLit ? 1.25 : 1}
                vectorEffect="non-scaling-stroke"
                className="transition-colors duration-200 motion-reduce:transition-none"
              />
              {/* Precision 4px serif tick at far end of shelf */}
              <line
                x1={leader.endX}
                y1={leader.endY - 2.2}
                x2={leader.endX}
                y2={leader.endY + 2.2}
                stroke={strokeColor}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                className="transition-colors duration-200 motion-reduce:transition-none"
              />
              {/* Subtle outer kinetic halo around anchor dot */}
              <circle
                cx={leader.dotX}
                cy={leader.dotY}
                r={isLit ? 5.5 : 3.8}
                fill="var(--brand)"
                fillOpacity={isLit ? 0.36 : 0.2}
                className="transition-[r,fill-opacity] duration-200 motion-reduce:transition-none"
              />
              {/* Crisp 4px #C8FF00 anatomical anchor dot */}
              <circle
                cx={leader.dotX}
                cy={leader.dotY}
                r={2}
                fill="var(--brand)"
              />
            </g>
          );
        })}

        {/* Direct-click anatomical target marker for Arms or Core */}
        {secondaryActiveZone ? (
          <g data-secondary-anchor={secondaryActiveZone}>
            <circle
              cx={ANATOMY_ZONE_ANCHORS[secondaryActiveZone].x * 300}
              cy={ANATOMY_ZONE_ANCHORS[secondaryActiveZone].y * 400}
              r={6.5}
              fill="none"
              stroke="var(--brand)"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              strokeOpacity={0.85}
            />
            <circle
              cx={ANATOMY_ZONE_ANCHORS[secondaryActiveZone].x * 300}
              cy={ANATOMY_ZONE_ANCHORS[secondaryActiveZone].y * 400}
              r={2.2}
              fill="var(--brand)"
            />
          </g>
        ) : null}
      </svg>

      {/* Accessible min-h-11 interactive leader-line callout buttons */}
      {DESKTOP_LEADERS.map((leader) => {
        const sets = setsByZone[leader.zone];
        const isLit =
          hoveredZone === leader.zone || selectedZone === leader.zone;
        const isSelected = selectedZone === leader.zone;

        return (
          <button
            key={leader.zone}
            type="button"
            data-slot={`anatomy-callout-${leader.zone}`}
            data-zone={leader.zone}
            aria-pressed={isSelected}
            onMouseEnter={() => onHoverZone(leader.zone)}
            onMouseLeave={() => onHoverZone(null)}
            onFocus={() => onHoverZone(leader.zone)}
            onBlur={() => onHoverZone(null)}
            onClick={() => onSelectZone(leader.zone)}
            style={{
              left: `${leader.labelLeftPercent.toFixed(2)}%`,
              top: `${leader.labelTopPercent.toFixed(2)}%`,
            }}
            className={cn(
              "pointer-events-auto absolute -translate-y-full inline-flex min-h-11 cursor-pointer items-end pb-1.5 font-mono text-[11px] font-medium tracking-[0.14em] whitespace-nowrap uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
              isLit ? "text-brand" : "text-foreground/88 hover:text-brand",
            )}
          >
            <span>{copy.muscles[leader.zone]}</span>
            <span aria-hidden="true" className="mx-2 text-muted-foreground">
              ·
            </span>
            <span className="tabular-nums">
              {sets} {copy.setsUnit}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export type MobileZonePillsProps = Readonly<{
  setsByZone: ZoneSetsMap;
  selectedZone: MuscleZoneId | null;
  copy: AnatomyCalloutsCopy;
  onSelectZone: (zone: MuscleZoneId) => void;
}>;

/**
 * Mobile (< lg) crisp muscle-zone tap strip sitting directly beneath the
 * centered anatomical sculpture with >= 44px touch targets.
 */
export function MobileZonePills({
  setsByZone,
  selectedZone,
  copy,
  onSelectZone,
}: MobileZonePillsProps) {
  return (
    <div
      role="group"
      aria-label={copy.inspector.zoneSelectorLabel}
      data-slot="anatomy-mobile-zone-strip"
      className="flex flex-wrap items-center justify-center gap-2 lg:hidden"
    >
      {MUSCLE_ZONE_IDS.map((zone) => {
        const isSelected = selectedZone === zone;
        const sets = setsByZone[zone];
        return (
          <button
            key={zone}
            type="button"
            aria-pressed={isSelected}
            data-mobile-zone={zone}
            onClick={() => onSelectZone(zone)}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 font-mono text-[11px] font-medium tracking-[0.1em] whitespace-nowrap uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
              isSelected
                ? "border-brand bg-brand/12 text-brand"
                : "border-border bg-transparent text-foreground/82 hover:border-border-strong hover:text-foreground",
            )}
          >
            <span>{copy.muscles[zone]}</span>
            <span aria-hidden="true" className="text-muted-foreground">
              ·
            </span>
            <span className="tabular-nums">{sets}</span>
          </button>
        );
      })}
    </div>
  );
}

export type MuscleMicroInspectorProps = Readonly<{
  selectedZone: MuscleZoneId | null;
  setsByZone: ZoneSetsMap;
  exerciseOffsets: Readonly<Record<MuscleZoneId, number>>;
  isCustomMode: boolean;
  copy: AnatomyCalloutsCopy;
  onAdjustSets: (zone: MuscleZoneId, delta: number) => void;
  onCycleLift: (zone: MuscleZoneId) => void;
  onClose: () => void;
}>;

/**
 * Razor-minimal floating matte micro-inspector (#0E1014 hairline panel, zero
 * cards-inside-cards, fixed overlay footprint on desktop for 0px CLS).
 */
export function MuscleMicroInspector({
  selectedZone,
  setsByZone,
  exerciseOffsets,
  isCustomMode,
  copy,
  onAdjustSets,
  onCycleLift,
  onClose,
}: MuscleMicroInspectorProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      {selectedZone ? (
        <motion.aside
          key={selectedZone}
          role="region"
          aria-label={copy.muscles[selectedZone]}
          data-slot="anatomy-muscle-inspector"
          data-inspected-zone={selectedZone}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.24, ease: [0.32, 0.72, 0, 1] }
          }
          className="relative z-30 w-full border border-border bg-[#0E1014] p-3.5 lg:absolute lg:bottom-6 lg:left-12 lg:w-[308px]"
        >
          {(() => {
            const currentSets = setsByZone[selectedZone];
            const offset = exerciseOffsets[selectedZone];
            const visibleExercises = getVisibleExercisesForZone(
              selectedZone,
              offset,
            );
            const atMin = currentSets <= ANATOMY_SET_LIMITS.min;
            const atMax = currentSets >= ANATOMY_SET_LIMITS.max;

            return (
              <div className="flex flex-col gap-2.5">
                {/* Top Header: Zone title + live weekly volume + close */}
                <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-brand"
                      />
                      <h3 className="truncate font-mono text-xs font-semibold tracking-[0.14em] text-foreground uppercase">
                        {copy.muscles[selectedZone]}
                      </h3>
                    </div>
                    <p className="mt-1 font-mono text-[11px] tracking-[0.1em] text-muted-foreground tabular-nums uppercase">
                      <span className="text-brand">{currentSets}</span>{" "}
                      {copy.setsPerWeek}
                      {isCustomMode ? (
                        <span className="ml-2 text-foreground/65">
                          · {copy.inspector.customActiveNote}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={copy.inspector.close}
                    data-slot="inspector-close"
                    className="-mt-1.5 -mr-1.5 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand active:scale-[0.96]"
                  >
                    <X
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Assigned 2 Real Strength Exercises */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
                    {copy.inspector.assignedLifts}
                  </span>
                  <ul className="flex flex-col gap-1">
                    {visibleExercises.map((exercise) => (
                      <li
                        key={exercise.id}
                        className="flex items-baseline justify-between gap-3 text-[13px] leading-snug"
                      >
                        <span className="truncate font-medium text-foreground">
                          {copy.exercises[exercise.id]}
                        </span>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                          {exercise.scheme}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tactile Sculpt Controls: − / + sets (0..24 step 2) & Cycle Lift */}
                <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      disabled={atMin}
                      aria-label={copy.inspector.decreaseSets}
                      data-slot="inspector-sets-minus"
                      onClick={() =>
                        onAdjustSets(selectedZone, -ANATOMY_SET_LIMITS.step)
                      }
                      className="inline-flex size-11 cursor-pointer items-center justify-center border border-border text-foreground transition-colors duration-150 hover:border-border-strong hover:text-brand focus-visible:outline-2 focus-visible:outline-brand active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Minus
                        className="size-3.5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </button>

                    <span
                      data-slot="inspector-sets-value"
                      className="min-w-9 text-center font-mono text-xs font-semibold text-foreground tabular-nums"
                    >
                      {currentSets}
                    </span>

                    <button
                      type="button"
                      disabled={atMax}
                      aria-label={copy.inspector.increaseSets}
                      data-slot="inspector-sets-plus"
                      onClick={() =>
                        onAdjustSets(selectedZone, ANATOMY_SET_LIMITS.step)
                      }
                      className="inline-flex size-11 cursor-pointer items-center justify-center border border-border text-foreground transition-colors duration-150 hover:border-border-strong hover:text-brand focus-visible:outline-2 focus-visible:outline-brand active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Plus
                        className="size-3.5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    data-slot="inspector-cycle-lift"
                    onClick={() => onCycleLift(selectedZone)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-border px-3 font-mono text-[11px] font-medium tracking-[0.1em] whitespace-nowrap text-foreground uppercase transition-colors duration-150 hover:border-brand/70 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand active:scale-[0.97]"
                  >
                    <span>{copy.inspector.cycleLift}</span>
                    <RotateCw
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            );
          })()}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
