"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState, type ReactNode } from "react";
import {
  advanceGymSetCount,
  BASE_HORIZON_MAX_YEAR,
  BASE_HORIZON_MIN_YEAR,
  buildCircadianCurvePath,
  buildCoachFanOutNodes,
  buildProgressionCurvePath,
  calculateGymSpeedTelemetry,
  calculateMacroDelta,
  COACH_ROSTER_CHANNEL_COUNT,
  COACH_ROSTER_MODES,
  DEFAULT_COACH_ROSTER_MODE,
  DEFAULT_EXPERIENCE_LEVEL,
  DEFAULT_GYM_SETS_LOGGED,
  DEFAULT_NUTRITION_DAY_MODE,
  EXPERIENCE_LEVELS,
  GYM_LOG_LATENCY_TEXT,
  GYM_MAX_SETS,
  NUTRITION_DAY_MODES,
  resolveBaseHorizonState,
  resolveCancelSwitchState,
  type CoachRosterMode,
  type ExperienceLevel,
  type NutritionDayMode,
} from "@/features/home/sections/faq/faq-data";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Shared Open-Void Leica Corner Reticle Frame (Zero Cards, Zero Shadows)     */
/* -------------------------------------------------------------------------- */

function LeicaCornerReticles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute top-0 left-0 h-3.5 w-3.5 border-t border-l border-foreground/20" />
      <span className="absolute top-0 right-0 h-3.5 w-3.5 border-t border-r border-foreground/20" />
      <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-foreground/20" />
      <span className="absolute right-0 bottom-0 h-3.5 w-3.5 border-r border-b border-foreground/20" />
    </div>
  );
}

function InstrumentBenchFrame({
  slot,
  children,
}: Readonly<{
  slot: string;
  children: ReactNode;
}>) {
  return (
    <div
      data-slot={slot}
      className="relative flex min-h-[300px] w-full flex-col justify-between px-5 py-6 sm:px-7 sm:py-7 lg:min-h-[336px]"
    >
      <LeicaCornerReticles />
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 01 — BaseHorizonProof: Interactive 2026 -> 2036 $0.00 Horizon Slider       */
/* -------------------------------------------------------------------------- */

export type BaseHorizonLabels = Readonly<{
  sliderLabel: string;
  horizonPrefix: string;
  monthlyRateLabel: string;
  perMonthSuffix: string;
  atlasLabel: string;
  baseLogLabel: string;
  alwaysActiveLabel: string;
}>;

export function BaseHorizonProof({
  labels,
}: Readonly<{ labels: BaseHorizonLabels }>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [selectedYear, setSelectedYear] = useState<number>(2031);

  const horizon = resolveBaseHorizonState(selectedYear);
  const activeEndX = 16 + horizon.progressRatio * 388;
  const yearTicks = [2026, 2028, 2030, 2032, 2034, 2036] as const;

  return (
    <InstrumentBenchFrame slot="faq-instrument-base">
      {/* Top Year & Rate Readout */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-foreground/10 pb-4">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.horizonPrefix}
          </span>
          <span
            data-slot="faq-base-year"
            className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums"
          >
            {BASE_HORIZON_MIN_YEAR} → {horizon.year}
          </span>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.monthlyRateLabel}
          </span>
          <span
            data-slot="faq-base-rate"
            className="font-mono text-2xl font-semibold tracking-[-0.02em] text-brand tabular-nums"
          >
            {horizon.formattedMonthlyCost} {labels.perMonthSuffix}
          </span>
        </div>
      </div>

      {/* Flat $0.00 Baseline Plot + Interactive 2026 -> 2036 Slider */}
      <div className="my-5 flex flex-col gap-3">
        <svg
          viewBox="0 0 420 96"
          className="block h-24 w-full overflow-visible"
          role="img"
          aria-label={`${labels.horizonPrefix} ${BASE_HORIZON_MIN_YEAR} - ${horizon.year}: ${horizon.formattedMonthlyCost} ${labels.perMonthSuffix}`}
        >
          {/* Faint cost scale references */}
          <line
            x1={16}
            y1={20}
            x2={404}
            y2={20}
            stroke="rgba(243,244,239,0.08)"
            strokeWidth={1}
            strokeDasharray="2 4"
          />
          <line
            x1={16}
            y1={46}
            x2={404}
            y2={46}
            stroke="rgba(243,244,239,0.08)"
            strokeWidth={1}
            strokeDasharray="2 4"
          />
          {/* Full-span muted decade baseline */}
          <line
            x1={16}
            y1={72}
            x2={404}
            y2={72}
            stroke="rgba(243,244,239,0.22)"
            strokeWidth={1}
          />
          {/* Locked $0.00 Kinetic Lime trajectory up to selected year */}
          <motion.line
            x1={16}
            y1={72}
            y2={72}
            initial={false}
            animate={{ x2: activeEndX }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.22 }
            }
            stroke="var(--brand)"
            strokeWidth={1.5}
          />
          {/* Vertical optical drop line at selected year */}
          <motion.line
            y1={20}
            y2={72}
            initial={false}
            animate={{ x1: activeEndX, x2: activeEndX }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.22 }
            }
            stroke="var(--brand)"
            strokeOpacity={0.35}
            strokeWidth={1}
          />
          <motion.circle
            cy={72}
            r={3.5}
            initial={false}
            animate={{ cx: activeEndX }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.22 }
            }
            fill="var(--brand)"
          />
          <text
            x={16}
            y={14}
            fill="rgba(138,144,155,0.7)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            $19
          </text>
          <text
            x={16}
            y={65}
            fill="var(--brand)"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            $0.00
          </text>
        </svg>

        {/* Accessible 44px-height Horizontal Year Horizon Scrubber */}
        <div className="relative flex min-h-11 items-center">
          <input
            type="range"
            min={BASE_HORIZON_MIN_YEAR}
            max={BASE_HORIZON_MAX_YEAR}
            step={1}
            value={horizon.year}
            aria-label={labels.sliderLabel}
            data-slot="faq-base-slider"
            onChange={(event) => setSelectedYear(Number(event.target.value))}
            className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none relative flex h-6 w-full items-center peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brand"
          >
            <span className="relative block h-px w-full bg-foreground/20">
              <span
                style={{
                  width: `${(horizon.progressRatio * 100).toFixed(2)}%`,
                }}
                className="absolute top-0 left-0 h-px bg-brand"
              />
              <span
                style={{
                  left: `${(horizon.progressRatio * 100).toFixed(2)}%`,
                }}
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 border border-brand bg-background"
              />
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.12em] text-muted-foreground tabular-nums">
          {yearTicks.map((yr) => (
            <span
              key={yr}
              className={cn(
                yr === horizon.year ? "font-semibold text-brand" : undefined,
              )}
            >
              {yr}
            </span>
          ))}
        </div>
      </div>

      {/* Permanently Active Modules Footer */}
      <div className="grid grid-cols-2 divide-x divide-foreground/10 border-t border-foreground/10 pt-4">
        <div className="pr-4">
          <p className="font-mono text-[11px] tracking-[0.12em] text-foreground uppercase">
            {labels.atlasLabel}
          </p>
          <p className="mt-1 font-mono text-[11px] tracking-[0.14em] text-brand uppercase">
            {labels.alwaysActiveLabel}
          </p>
        </div>
        <div className="pl-4">
          <p className="font-mono text-[11px] tracking-[0.12em] text-foreground uppercase">
            {labels.baseLogLabel}
          </p>
          <p className="mt-1 font-mono text-[11px] tracking-[0.14em] text-brand uppercase">
            {labels.alwaysActiveLabel}
          </p>
        </div>
      </div>
    </InstrumentBenchFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 02 — CancelSwitchProof: Mechanical 2-State Subscription Toggle             */
/* -------------------------------------------------------------------------- */

export type CancelSwitchLabels = Readonly<{
  switchAriaLabel: string;
  activeOption: string;
  cancelledOption: string;
  penaltyLabel: string;
  accessLabel: string;
  accessActiveValue: string;
  accessCancelledValue: string;
  dataLabel: string;
  dataRetainedValue: string;
  cycleStartLabel: string;
  cycleEndLabel: string;
}>;

export function CancelSwitchProof({
  labels,
}: Readonly<{ labels: CancelSwitchLabels }>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isCancelled, setIsCancelled] = useState(false);

  const state = resolveCancelSwitchState(isCancelled);

  return (
    <InstrumentBenchFrame slot="faq-instrument-cancel">
      {/* Mechanical 2-State Radiogroup Toggle */}
      <div
        role="radiogroup"
        aria-label={labels.switchAriaLabel}
        data-slot="faq-cancel-toggle"
        className="flex flex-wrap items-center gap-6 border-b border-foreground/10 pb-3"
      >
        {(
          [
            { cancelled: false, text: labels.activeOption },
            { cancelled: true, text: labels.cancelledOption },
          ] as const
        ).map((option) => {
          const selected = state.isCancelled === option.cancelled;
          return (
            <button
              key={option.text}
              type="button"
              role="radio"
              aria-checked={selected}
              data-cancel-state={option.cancelled ? "cancelled" : "active"}
              onClick={() => setIsCancelled(option.cancelled)}
              className={cn(
                "relative inline-flex min-h-11 cursor-pointer items-center font-mono text-xs tracking-[0.14em] uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98]",
                selected
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground/85",
              )}
            >
              <span>{option.text}</span>
              {selected ? (
                <motion.span
                  layoutId="faq-cancel-indicator"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", bounce: 0, duration: 0.28 }
                  }
                  className="absolute right-0 -bottom-3 left-0 h-0.5 bg-brand"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Hairline Billing Cycle Continuity Schematic */}
      <div className="my-6 flex flex-col gap-3">
        <svg
          viewBox="0 0 420 78"
          className="block h-20 w-full overflow-visible"
          role="img"
          aria-label={`${labels.penaltyLabel}: ${state.formattedPenalty}, ${labels.dataLabel}: ${labels.dataRetainedValue}`}
        >
          {/* Full billing cycle axis */}
          <line
            x1={16}
            y1={40}
            x2={404}
            y2={40}
            stroke="rgba(243,244,239,0.16)"
            strokeWidth={1}
          />
          {/* Uninterrupted access beam right through cycle end */}
          <line
            x1={16}
            y1={40}
            x2={404}
            y2={40}
            stroke="var(--brand)"
            strokeWidth={1.5}
          />
          {/* Cycle start tick */}
          <line
            x1={16}
            y1={30}
            x2={16}
            y2={50}
            stroke="rgba(243,244,239,0.45)"
            strokeWidth={1}
          />
          {/* Trigger / Cancel point at midpoint */}
          <motion.circle
            cx={210}
            cy={40}
            r={4.5}
            initial={false}
            animate={{
              fill: state.isCancelled ? "var(--brand)" : "var(--background)",
              stroke: "var(--brand)",
            }}
            transition={
              prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }
            }
            strokeWidth={1.5}
          />
          {/* Cycle end tick */}
          <line
            x1={404}
            y1={30}
            x2={404}
            y2={50}
            stroke="var(--brand)"
            strokeWidth={1.5}
          />
          <text
            x={16}
            y={68}
            fill="rgba(138,144,155,0.85)"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {labels.cycleStartLabel}
          </text>
          <text
            x={404}
            y={68}
            textAnchor="end"
            fill="var(--brand)"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {labels.cycleEndLabel}
          </text>
          <text
            x={210}
            y={22}
            textAnchor="middle"
            fill={state.isCancelled ? "var(--brand)" : "rgba(243,244,239,0.75)"}
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {state.isCancelled ? labels.cancelledOption : labels.activeOption}
          </text>
        </svg>
      </div>

      {/* 3 Borderless 1px-Divided Telemetry Readouts */}
      <div className="grid grid-cols-1 gap-4 border-t border-foreground/10 pt-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-foreground/10">
        <div className="sm:pr-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.penaltyLabel}
          </p>
          <p
            data-slot="faq-cancel-penalty"
            className="mt-1 font-mono text-base font-semibold text-brand tabular-nums"
          >
            {state.formattedPenalty}
          </p>
        </div>

        <div className="sm:px-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.accessLabel}
          </p>
          <p
            data-slot="faq-cancel-access"
            className="mt-1 font-mono text-xs font-semibold tracking-[0.06em] text-foreground uppercase"
          >
            {state.isCancelled
              ? labels.accessCancelledValue
              : labels.accessActiveValue}
          </p>
        </div>

        <div className="sm:pl-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.dataLabel}
          </p>
          <p
            data-slot="faq-cancel-data"
            className="mt-1 font-mono text-xs font-semibold tracking-[0.06em] text-brand uppercase"
          >
            {labels.dataRetainedValue}
          </p>
        </div>
      </div>
    </InstrumentBenchFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 03 — NutritionCurveProof: Circadian SVG Waveform + Adaptive Macro Readouts */
/* -------------------------------------------------------------------------- */

export type NutritionCurveLabels = Readonly<{
  toggleAriaLabel: string;
  restDay: string;
  heavyDay: string;
  proteinLabel: string;
  carbsLabel: string;
  fatsLabel: string;
  baseTag: string;
  steadyTag: string;
}>;

export function NutritionCurveProof({
  labels,
}: Readonly<{ labels: NutritionCurveLabels }>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [dayMode, setDayMode] = useState<NutritionDayMode>(
    DEFAULT_NUTRITION_DAY_MODE,
  );

  const macros = calculateMacroDelta(dayMode);
  const curve = buildCircadianCurvePath(dayMode, 420, 140);

  return (
    <InstrumentBenchFrame slot="faq-instrument-nutrition">
      {/* Clean Mechanical Switch: Rest Day <-> Heavy Training Day */}
      <div
        role="radiogroup"
        aria-label={labels.toggleAriaLabel}
        data-slot="faq-nutrition-toggle"
        className="flex flex-wrap items-center gap-6 border-b border-foreground/10 pb-3"
      >
        {NUTRITION_DAY_MODES.map((mode) => {
          const selected = dayMode === mode;
          const text = mode === "rest" ? labels.restDay : labels.heavyDay;
          return (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={selected}
              data-nutrition-mode={mode}
              onClick={() => setDayMode(mode)}
              className={cn(
                "relative inline-flex min-h-11 cursor-pointer items-center font-mono text-xs tracking-[0.14em] uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98]",
                selected
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground/85",
              )}
            >
              <span>{text}</span>
              {selected ? (
                <motion.span
                  layoutId="faq-nutrition-indicator"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", bounce: 0, duration: 0.28 }
                  }
                  className="absolute right-0 -bottom-3 left-0 h-0.5 bg-brand"
                />
              ) : null}
            </button>
          );
        })}

        <span className="ml-auto font-mono text-[11px] tracking-[0.14em] text-muted-foreground tabular-nums">
          {macros.calories} KCAL
        </span>
      </div>

      {/* Razor-Thin 1px #C8FF00 SVG Circadian Energy Curve */}
      <div className="my-4">
        <svg
          viewBox="0 0 420 140"
          className="block h-[136px] w-full overflow-visible"
          role="img"
          aria-label={`${dayMode === "heavy" ? labels.heavyDay : labels.restDay}: ${macros.proteinG}g / ${macros.carbsG}g / ${macros.fatsG}g`}
        >
          <defs>
            <linearGradient id="faq-nutrition-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal graticule hairlines */}
          {[28, 66, 104, 118].map((y) => (
            <line
              key={y}
              x1={16}
              y1={y}
              x2={404}
              y2={y}
              stroke="rgba(243,244,239,0.08)"
              strokeWidth={1}
            />
          ))}

          {/* Vertical circadian time hairlines */}
          {[16, 210, 404].map((x) => (
            <line
              key={x}
              x1={x}
              y1={18}
              x2={x}
              y2={118}
              stroke="rgba(243,244,239,0.09)"
              strokeWidth={1}
              strokeDasharray="2 4"
            />
          ))}

          {/* Faint area glow beneath curve */}
          <motion.path
            initial={false}
            animate={{ d: curve.areaPath }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.42 }
            }
            fill="url(#faq-nutrition-area)"
          />

          {/* Primary 1px #C8FF00 Bezier curve */}
          <motion.path
            data-slot="faq-nutrition-curve-path"
            initial={false}
            animate={{ d: curve.linePath }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.42 }
            }
            fill="none"
            stroke="var(--brand)"
            strokeWidth={1.5}
          />

          {/* Circadian peak optical reticle dot */}
          <motion.circle
            r={3.5}
            initial={false}
            animate={{ cx: curve.peakPoint.x, cy: curve.peakPoint.y }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.42 }
            }
            fill="var(--brand)"
          />

          {/* Time axis ticks: 06:00 · 14:00 · 22:00 */}
          <text
            x={16}
            y={134}
            fill="rgba(138,144,155,0.9)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            06:00
          </text>
          <text
            x={210}
            y={134}
            textAnchor="middle"
            fill="rgba(243,244,239,0.82)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            14:00
          </text>
          <text
            x={404}
            y={134}
            textAnchor="end"
            fill="rgba(138,144,155,0.9)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            22:00
          </text>
        </svg>
      </div>

      {/* 3 Borderless 1px-Divided Tabular Macro Readouts */}
      <div className="grid grid-cols-3 divide-x divide-foreground/10 border-t border-foreground/10 pt-4">
        <div className="pr-3">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {labels.proteinLabel}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-1.5 font-mono tabular-nums">
            <span
              data-slot="faq-macro-protein"
              className="text-lg font-semibold text-foreground sm:text-xl"
            >
              {macros.proteinG}g
            </span>
            <span className="text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
              {labels.steadyTag}
            </span>
          </div>
        </div>

        <div className="px-3">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {labels.carbsLabel}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-1.5 font-mono tabular-nums">
            <span
              data-slot="faq-macro-carbs"
              className="text-lg font-semibold text-foreground sm:text-xl"
            >
              {macros.carbsG}g
            </span>
            {macros.carbsDeltaFromRestG > 0 ? (
              <span
                data-slot="faq-macro-carbs-delta"
                className="text-[11px] font-semibold text-brand"
              >
                +{macros.carbsDeltaFromRestG}g
              </span>
            ) : (
              <span className="text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
                {labels.baseTag}
              </span>
            )}
          </div>
        </div>

        <div className="pl-3">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {labels.fatsLabel}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-1.5 font-mono tabular-nums">
            <span
              data-slot="faq-macro-fats"
              className="text-lg font-semibold text-foreground sm:text-xl"
            >
              {macros.fatsG}g
            </span>
            {macros.fatsDeltaFromHeavyG > 0 ? (
              <span
                data-slot="faq-macro-fats-delta"
                className="text-[11px] font-semibold text-brand"
              >
                +{macros.fatsDeltaFromHeavyG}g
              </span>
            ) : (
              <span className="text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
                {labels.baseTag}
              </span>
            )}
          </div>
        </div>
      </div>
    </InstrumentBenchFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 04 — ExperienceCurveProof: 3-Detent Load-Progression Calibration Curve     */
/* -------------------------------------------------------------------------- */

export type ExperienceLevelSpecCopy = Readonly<{
  label: string;
  cycle: string;
  progression: string;
  volume: string;
}>;

export type ExperienceCurveLabels = Readonly<{
  selectorAriaLabel: string;
  cycleHeader: string;
  progressionHeader: string;
  volumeHeader: string;
  levels: Readonly<Record<ExperienceLevel, ExperienceLevelSpecCopy>>;
}>;

export function ExperienceCurveProof({
  labels,
}: Readonly<{ labels: ExperienceCurveLabels }>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [level, setLevel] = useState<ExperienceLevel>(DEFAULT_EXPERIENCE_LEVEL);

  const curve = buildProgressionCurvePath(level, 420, 140);
  const spec = labels.levels[level];

  return (
    <InstrumentBenchFrame slot="faq-instrument-experience">
      {/* 3-Detent Calibration Selector */}
      <div
        role="radiogroup"
        aria-label={labels.selectorAriaLabel}
        data-slot="faq-experience-selector"
        className="flex flex-wrap items-center gap-5 border-b border-foreground/10 pb-3 sm:gap-7"
      >
        {EXPERIENCE_LEVELS.map((option) => {
          const selected = level === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              data-experience-level={option}
              onClick={() => setLevel(option)}
              className={cn(
                "relative inline-flex min-h-11 cursor-pointer items-center font-mono text-xs tracking-[0.14em] uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98]",
                selected
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground hover:text-foreground/85",
              )}
            >
              <span>{labels.levels[option].label}</span>
              {selected ? (
                <motion.span
                  layoutId="faq-experience-indicator"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", bounce: 0, duration: 0.28 }
                  }
                  className="absolute right-0 -bottom-3 left-0 h-0.5 bg-brand"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Morphing Load-Progression SVG Curve */}
      <div className="my-4">
        <svg
          viewBox="0 0 420 140"
          className="block h-[136px] w-full overflow-visible"
          role="img"
          aria-label={`${spec.label}: ${spec.progression}`}
        >
          {[28, 66, 104, 118].map((y) => (
            <line
              key={y}
              x1={16}
              y1={y}
              x2={404}
              y2={y}
              stroke="rgba(243,244,239,0.08)"
              strokeWidth={1}
            />
          ))}

          <motion.path
            data-slot="faq-experience-curve-path"
            initial={false}
            animate={{ d: curve.linePath }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: "spring", bounce: 0, duration: 0.42 }
            }
            fill="none"
            stroke="var(--brand)"
            strokeWidth={1.5}
          />

          {curve.points.map((pt, idx) => (
            <motion.circle
              key={idx}
              r={idx === curve.points.length - 1 ? 3.5 : 2}
              initial={false}
              animate={{ cx: pt.x, cy: pt.y }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", bounce: 0, duration: 0.42 }
              }
              fill={
                idx === curve.points.length - 1
                  ? "var(--brand)"
                  : "rgba(243,244,239,0.55)"
              }
            />
          ))}

          <text
            x={16}
            y={134}
            fill="rgba(138,144,155,0.9)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            W01
          </text>
          <text
            x={210}
            y={134}
            textAnchor="middle"
            fill="rgba(138,144,155,0.9)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            W06
          </text>
          <text
            x={404}
            y={134}
            textAnchor="end"
            fill="var(--brand)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            W12
          </text>
        </svg>
      </div>

      {/* Mono Readouts: Cycle / Progression / Volume */}
      <div className="grid grid-cols-1 gap-4 border-t border-foreground/10 pt-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-foreground/10">
        <div className="sm:pr-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.cycleHeader}
          </p>
          <p className="mt-1 font-mono text-xs font-semibold tracking-[0.06em] text-foreground tabular-nums">
            {spec.cycle}
          </p>
        </div>
        <div className="sm:px-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.progressionHeader}
          </p>
          <p className="mt-1 font-mono text-xs font-semibold tracking-[0.06em] text-brand">
            {spec.progression}
          </p>
        </div>
        <div className="sm:pl-4">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.volumeHeader}
          </p>
          <p className="mt-1 font-mono text-xs font-semibold tracking-[0.06em] text-foreground tabular-nums">
            {spec.volume}
          </p>
        </div>
      </div>
    </InstrumentBenchFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 05 — GymSpeedLogProof: Live 1-Tap +1 SET (100 KG x 5) Epley 1RM Bench      */
/* -------------------------------------------------------------------------- */

export type GymSpeedLabels = Readonly<{
  addSetButton: string;
  resetSetButton: string;
  setsHeader: string;
  tonnageHeader: string;
  oneRmHeader: string;
  latencyHeader: string;
  kgUnit: string;
}>;

export function GymSpeedLogProof({
  labels,
}: Readonly<{ labels: GymSpeedLabels }>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [setsLogged, setSetsLogged] = useState<number>(DEFAULT_GYM_SETS_LOGGED);

  const telemetry = calculateGymSpeedTelemetry(setsLogged);

  return (
    <InstrumentBenchFrame slot="faq-instrument-speed">
      {/* Top 1-Tap Mechanical Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-foreground/10 pb-4">
        <button
          type="button"
          data-slot="faq-speed-tap-button"
          onClick={() => setSetsLogged((prev) => advanceGymSetCount(prev))}
          className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-full border border-brand bg-brand px-5 font-mono text-xs font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-[background-color,transform] duration-(--motion-fast) hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.97]"
        >
          <span>
            {telemetry.isAtCap ? labels.resetSetButton : labels.addSetButton}
          </span>
        </button>

        <span className="font-mono text-xs tracking-[0.14em] text-muted-foreground tabular-nums">
          <span className="font-semibold text-brand">
            {String(telemetry.setsLogged).padStart(2, "0")}
          </span>
          {" / "}
          {String(GYM_MAX_SETS).padStart(2, "0")}
        </span>
      </div>

      {/* 5-Set Hairline Telemetry Bar */}
      <div className="my-7 flex flex-col gap-3">
        <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
          <span>{labels.setsHeader}</span>
          <span className="text-brand tabular-nums">
            +{telemetry.tonnageKg} {labels.kgUnit}
          </span>
        </div>

        <div
          data-slot="faq-speed-set-bars"
          className="grid grid-cols-5 gap-2.5"
        >
          {Array.from({ length: GYM_MAX_SETS }, (_, idx) => {
            const setNum = idx + 1;
            const isLogged = setNum <= telemetry.setsLogged;
            return (
              <div key={setNum} className="flex flex-col gap-2">
                <div className="relative h-2 w-full overflow-hidden bg-foreground/12">
                  <motion.span
                    initial={false}
                    animate={{
                      scaleX: isLogged ? 1 : 0,
                      opacity: isLogged ? 1 : 0,
                    }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", bounce: 0, duration: 0.24 }
                    }
                    style={{ transformOrigin: "left center" }}
                    className="absolute inset-0 bg-brand"
                  />
                </div>
                <span
                  className={cn(
                    "font-mono text-[10px] tracking-[0.14em] tabular-nums",
                    isLogged ? "text-foreground" : "text-muted-foreground/65",
                  )}
                >
                  0{setNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabular Tonnage, Epley 1RM, and Log Latency Readouts */}
      <div className="grid grid-cols-3 divide-x divide-foreground/10 border-t border-foreground/10 pt-4">
        <div className="pr-3">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {labels.tonnageHeader}
          </p>
          <p
            data-slot="faq-speed-tonnage"
            className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums sm:text-lg"
          >
            {telemetry.tonnageKg} {labels.kgUnit}
          </p>
        </div>

        <div className="px-3">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {labels.oneRmHeader}
          </p>
          <p
            data-slot="faq-speed-onerm"
            className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums sm:text-lg"
          >
            {telemetry.estimatedOneRmKg > 0
              ? `${telemetry.estimatedOneRmKg.toFixed(1)} ${labels.kgUnit}`
              : `0.0 ${labels.kgUnit}`}
          </p>
        </div>

        <div className="pl-3">
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {labels.latencyHeader}
          </p>
          <p
            data-slot="faq-speed-latency"
            className="mt-1 font-mono text-base font-semibold text-brand tabular-nums sm:text-lg"
          >
            {GYM_LOG_LATENCY_TEXT}
          </p>
        </div>
      </div>
    </InstrumentBenchFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* 06 — CoachSyncProof: Architectural 1 -> 12 Athlete Fan-Out Schematic       */
/* -------------------------------------------------------------------------- */

export type CoachSyncLabels = Readonly<{
  switchLabel: string;
  singleOption: string;
  rosterOption: string;
  coachNodeLabel: string;
  channelsHeader: string;
}>;

export function CoachSyncProof({
  labels,
  publicActionSlot,
}: Readonly<{
  labels: CoachSyncLabels;
  publicActionSlot?: ReactNode;
}>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [rosterMode, setRosterMode] = useState<CoachRosterMode>(
    DEFAULT_COACH_ROSTER_MODE,
  );

  const topology = buildCoachFanOutNodes(rosterMode, 420, 156);

  return (
    <InstrumentBenchFrame slot="faq-instrument-coach">
      {/* Roster Sync Switch: 1 Athlete <-> 12 Athletes */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-foreground/10 pb-3">
        <span className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
          {labels.switchLabel}
        </span>

        <div
          role="radiogroup"
          aria-label={labels.switchLabel}
          data-slot="faq-coach-toggle"
          className="inline-flex items-center gap-6"
        >
          {COACH_ROSTER_MODES.map((mode) => {
            const selected = rosterMode === mode;
            const text =
              mode === "single" ? labels.singleOption : labels.rosterOption;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={selected}
                data-coach-mode={mode}
                onClick={() => setRosterMode(mode)}
                className={cn(
                  "relative inline-flex min-h-11 cursor-pointer items-center font-mono text-xs tracking-[0.14em] uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98]",
                  selected
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground/85",
                )}
              >
                <span>{text}</span>
                {selected ? (
                  <motion.span
                    layoutId="faq-coach-indicator"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", bounce: 0, duration: 0.28 }
                    }
                    className="absolute right-0 -bottom-3 left-0 h-0.5 bg-brand"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1px Architectural Fan-Out SVG Schematic */}
      <div className="my-3">
        <svg
          viewBox="0 0 420 156"
          className="block h-[148px] w-full overflow-visible"
          role="img"
          aria-label={`${labels.coachNodeLabel} -> ${topology.activeCount} / ${COACH_ROSTER_CHANNEL_COUNT}`}
        >
          {topology.channels.map((channel) => (
            <g key={channel.code}>
              <motion.path
                d={channel.path}
                initial={false}
                animate={{
                  opacity: channel.active ? 0.9 : 0.12,
                  stroke: channel.active
                    ? "var(--brand)"
                    : "rgba(243,244,239,0.35)",
                }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.26,
                        delay: channel.active ? channel.index * 0.015 : 0,
                      }
                }
                fill="none"
                strokeWidth={channel.active ? 1.15 : 0.75}
              />
              <motion.circle
                cx={channel.endX}
                cy={channel.endY}
                r={channel.active ? 2.6 : 1.5}
                initial={false}
                animate={{
                  opacity: channel.active ? 1 : 0.2,
                  fill: channel.active
                    ? "var(--brand)"
                    : "rgba(243,244,239,0.4)",
                }}
                transition={
                  prefersReducedMotion ? { duration: 0 } : { duration: 0.22 }
                }
              />
              {channel.active ? (
                <text
                  x={channel.endX + 10}
                  y={channel.endY + 3}
                  fill="rgba(243,244,239,0.72)"
                  fontSize="8.5"
                  fontFamily="var(--font-mono)"
                >
                  {channel.code}
                </text>
              ) : null}
            </g>
          ))}

          {/* Coach Origin Node */}
          <circle
            cx={topology.coachNode.x}
            cy={topology.coachNode.y}
            r={6}
            fill="var(--background)"
            stroke="var(--brand)"
            strokeWidth={1.5}
          />
          <circle
            cx={topology.coachNode.x}
            cy={topology.coachNode.y}
            r={2.2}
            fill="var(--brand)"
          />
          <text
            x={topology.coachNode.x}
            y={topology.coachNode.y + 22}
            textAnchor="middle"
            fill="rgba(243,244,239,0.86)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            {labels.coachNodeLabel}
          </text>
        </svg>
      </div>

      {/* Footer: Active Channel Telemetry + Quiet Public Action Link */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/10 pt-4">
        <div className="flex items-baseline gap-2.5 font-mono tabular-nums">
          <span className="text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
            {labels.channelsHeader}
          </span>
          <span
            data-slot="faq-coach-channel-count"
            className="text-sm font-semibold text-brand"
          >
            {String(topology.activeCount).padStart(2, "0")} /{" "}
            {COACH_ROSTER_CHANNEL_COUNT}
          </span>
        </div>

        {publicActionSlot ?? null}
      </div>
    </InstrumentBenchFrame>
  );
}
