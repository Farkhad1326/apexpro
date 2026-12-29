"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useState, type ReactNode } from "react";
import {
  clampStopIndex,
  DEFAULT_FAQ_STOP_INDEX,
  FAQ_SPECS,
  FAQ_STOP_COUNT,
  formatStopCounter,
  type FaqSpecId,
} from "@/features/home/sections/faq/faq-data";
import {
  BaseHorizonProof,
  CancelSwitchProof,
  CoachSyncProof,
  ExperienceCurveProof,
  GymSpeedLogProof,
  NutritionCurveProof,
  type BaseHorizonLabels,
  type CancelSwitchLabels,
  type CoachSyncLabels,
  type ExperienceCurveLabels,
  type GymSpeedLabels,
  type NutritionCurveLabels,
} from "@/features/home/sections/faq/faq-instruments";
import { FaqVernierRail } from "@/features/home/sections/faq/faq-vernier-rail";

export type FaqStopStatementCopy = Readonly<{
  railLabel: string;
  categoryTag: string;
  headline: string;
  explanation: string;
  specLeft: string;
  specRight: string;
}>;

export type FaqBenchLabels = Readonly<{
  chapterIndex: string;
  heading: string;
  keyboardHint: string;
  railAriaLabel: string;
  railHint: string;
  benchAriaLabel: string;
  stops: Readonly<Record<FaqSpecId, FaqStopStatementCopy>>;
  instruments: Readonly<{
    baseFree: BaseHorizonLabels;
    cancelAnytime: CancelSwitchLabels;
    nutritionAdaptive: NutritionCurveLabels;
    experienceLevel: ExperienceCurveLabels;
    gymSpeed: GymSpeedLabels;
    coachLab: CoachSyncLabels;
  }>;
}>;

export type FaqBenchClientProps = Readonly<{
  labels: FaqBenchLabels;
  coachPublicActionSlot?: ReactNode;
  defaultStopIndex?: number;
}>;

const STAGE_EASE: readonly [number, number, number, number] = [
  0.32, 0.72, 0, 1,
];

/**
 * Interactive Open-Void Verification Bench + Leica Optical Vernier Calibration
 * Rail orchestrator for Section 08 ("Specifications").
 *
 * - Default active stop: 03 / 06 (Nutrition Adaptation circadian curve).
 * - Locked desktop stage proportion ensures CLS = 0 across all 6 stop changes.
 * - Pure native SVG + CSS + Framer Motion (zero canvas, zero accordions, zero cards).
 */
export function FaqBenchClient({
  labels,
  coachPublicActionSlot,
  defaultStopIndex = DEFAULT_FAQ_STOP_INDEX,
}: FaqBenchClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    clampStopIndex(defaultStopIndex),
  );

  const handleSelectIndex = useCallback((nextIndex: number) => {
    setActiveIndex(clampStopIndex(nextIndex));
  }, []);

  const activeSpec =
    FAQ_SPECS[activeIndex] ?? FAQ_SPECS[DEFAULT_FAQ_STOP_INDEX];
  if (!activeSpec) return null;

  const activeCopy = labels.stops[activeSpec.id];
  const stopLabels: Record<FaqSpecId, string> = {
    baseFree: labels.stops.baseFree.railLabel,
    cancelAnytime: labels.stops.cancelAnytime.railLabel,
    nutritionAdaptive: labels.stops.nutritionAdaptive.railLabel,
    experienceLevel: labels.stops.experienceLevel.railLabel,
    gymSpeed: labels.stops.gymSpeed.railLabel,
    coachLab: labels.stops.coachLab.railLabel,
  };

  const renderActiveInstrument = (specId: FaqSpecId): ReactNode => {
    switch (specId) {
      case "baseFree":
        return <BaseHorizonProof labels={labels.instruments.baseFree} />;
      case "cancelAnytime":
        return <CancelSwitchProof labels={labels.instruments.cancelAnytime} />;
      case "nutritionAdaptive":
        return (
          <NutritionCurveProof labels={labels.instruments.nutritionAdaptive} />
        );
      case "experienceLevel":
        return (
          <ExperienceCurveProof labels={labels.instruments.experienceLevel} />
        );
      case "gymSpeed":
        return <GymSpeedLogProof labels={labels.instruments.gymSpeed} />;
      case "coachLab":
        return (
          <CoachSyncProof
            labels={labels.instruments.coachLab}
            {...(coachPublicActionSlot !== undefined
              ? { publicActionSlot: coachPublicActionSlot }
              : {})}
          />
        );
    }
  };

  return (
    <div
      data-slot="faq-bench-stage"
      data-active-spec={activeSpec.id}
      data-active-index={activeSpec.indexCode}
      className="relative mx-auto flex w-full max-w-[1380px] flex-col justify-between gap-8 px-6 pt-14 pb-10 lg:min-h-[clamp(680px,92svh,860px)] lg:gap-0 lg:px-10 lg:pt-14 lg:pb-8"
    >
      {/* 1. Top Open Header separated by 1px hairline */}
      <div className="flex items-end justify-between gap-6 border-b border-foreground/10 pb-5">
        <div className="flex flex-col items-start gap-2.5">
          <span
            data-slot="faq-chapter"
            className="font-mono text-xs font-medium tracking-[0.14em] text-muted-foreground tabular-nums"
          >
            {labels.chapterIndex}
          </span>
          <h2
            id="faq-heading"
            className="font-display text-[clamp(2.3rem,4.1vw,3.8rem)] leading-[0.95] font-bold tracking-[-0.04em] text-foreground uppercase"
          >
            {labels.heading}
          </h2>
        </div>

        <div className="flex items-baseline gap-4 font-mono tabular-nums">
          <span className="hidden text-[11px] tracking-[0.16em] text-muted-foreground sm:inline-block">
            {labels.keyboardHint}
          </span>
          <span
            data-slot="faq-counter"
            className="text-sm tracking-[0.14em] sm:text-base"
          >
            <span className="font-semibold text-brand">
              {formatStopCounter(activeIndex)}
            </span>
            <span className="text-muted-foreground">
              {" / "}
              {String(FAQ_STOP_COUNT).padStart(2, "0")}
            </span>
          </span>
        </div>
      </div>

      {/* 2. Center Open-Void Stage: 46% Statement / 54% Live Micro-Instrument */}
      <div className="grid grid-cols-1 items-center gap-10 py-6 lg:min-h-[412px] lg:grid-cols-[46fr_54fr] lg:gap-12 lg:py-8">
        {/* Left 46%: Direct Specification Statement */}
        <div
          id={`faq-panel-${activeSpec.id}`}
          role="tabpanel"
          aria-labelledby={`faq-tab-${activeSpec.id}`}
          data-slot="faq-statement-panel"
          className="flex min-h-[252px] flex-col justify-between gap-6 lg:min-h-[300px]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSpec.id}
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.22, ease: STAGE_EASE }
              }
              className="flex flex-1 flex-col justify-between gap-6"
            >
              <div className="flex flex-col items-start gap-4">
                <p
                  data-slot="faq-category-tag"
                  className="font-mono text-xs font-medium tracking-[0.16em] text-brand uppercase tabular-nums"
                >
                  {activeCopy.categoryTag}
                </p>

                <h3
                  data-slot="faq-answer-headline"
                  className="font-display text-[clamp(1.75rem,2.8vw,2.55rem)] leading-[1.08] font-bold tracking-[-0.03em] text-foreground text-balance"
                >
                  {activeCopy.headline}
                </h3>

                <p className="max-w-[44ch] text-base leading-relaxed text-foreground/70">
                  {activeCopy.explanation}
                </p>
              </div>

              <div
                data-slot="faq-spec-footer"
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-foreground/10 pt-4 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase tabular-nums"
              >
                <span className="text-foreground/85">
                  {activeCopy.specLeft}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-px bg-foreground/20"
                />
                <span>{activeCopy.specRight}</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right 54%: Open-Void Interactive Calibration Bench */}
        <div
          aria-label={labels.benchAriaLabel}
          data-slot="faq-instrument-bench"
          className="w-full"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSpec.id}
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.22, ease: STAGE_EASE }
              }
              className="w-full"
            >
              {renderActiveInstrument(activeSpec.id)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* 3. Bottom Full-Width Leica Optical Vernier Calibration Rail */}
      <FaqVernierRail
        activeIndex={activeIndex}
        onSelectIndex={handleSelectIndex}
        stopLabels={stopLabels}
        railAriaLabel={labels.railAriaLabel}
        railHint={labels.railHint}
      />
    </div>
  );
}
