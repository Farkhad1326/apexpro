"use client";

import {
  motion,
  MotionConfig,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  DEFAULT_TRAINING_DAY,
  formatCalories,
  formatMacroGrams,
  MACRO_KEYS,
  MACRO_STROKE_COLORS,
  TRAINING_DAY_IDS,
  TRAINING_DAY_PROFILES,
  type MacroKey,
  type TrainingDayId,
} from "@/features/home/sections/personal-cabinet/nutrition-math";
import { NutritionOpticalRing } from "@/features/home/sections/personal-cabinet/nutrition-optical-ring";
import { cn } from "@/lib/utils";

export type NutritionDayCopy = Readonly<{
  label: string;
  meal: string;
  bowlAlt: string;
}>;

export type NutritionMacroCopy = Readonly<{
  shortLabel: string;
  fullLabel: string;
}>;

export type NutritionStageLabels = Readonly<{
  chapterIndex: string;
  headingLine1: string;
  headingLine2: string;
  subtitle: string;
  dayTablistLabel: string;
  macroGroupLabel: string;
  ringAriaLabel: string;
  kcalUnit: string;
  waterLabel: string;
  creatineLabel: string;
  energyShareSuffix: string;
  ringHint: string;
  days: Readonly<Record<TrainingDayId, NutritionDayCopy>>;
  macros: Readonly<Record<MacroKey, NutritionMacroCopy>>;
}>;

export type NutritionStageClientProps = Readonly<{
  labels: NutritionStageLabels;
  primaryCta: ReactNode;
  defaultDay?: TrainingDayId;
}>;

type AnimatedTabularNumberProps = Readonly<{
  value: number;
  reducedMotion: boolean;
  formatter: (val: number) => string;
  className?: string;
}>;

const RULE_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 36,
  mass: 0.75,
};

/**
 * Critically damped Apple-spring counter updating its own DOM text node
 * directly with zero per-frame React re-renders and instant snap under
 * `prefers-reduced-motion: reduce`.
 */
function AnimatedTabularNumber({
  value,
  reducedMotion,
  formatter,
  className,
}: AnimatedTabularNumberProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const formatterRef = useRef(formatter);
  const spring = useSpring(value, {
    stiffness: 260,
    damping: 34,
    mass: 0.8,
  });

  useEffect(() => {
    formatterRef.current = formatter;
  }, [formatter]);

  useEffect(() => {
    if (reducedMotion) {
      spring.jump(value);
      if (spanRef.current) {
        spanRef.current.textContent = formatterRef.current(value);
      }
      return;
    }
    spring.set(value);
  }, [value, reducedMotion, spring]);

  useEffect(() => {
    if (reducedMotion) return;
    return spring.on("change", (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = formatterRef.current(latest);
      }
    });
  }, [reducedMotion, spring]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {formatter(value)}
    </span>
  );
}

/**
 * Interactive mobile-first orchestrator for Section 05 (Adaptive Nutrition —
 * Optical Macro Aperture). Coordinates the borderless 3-day mechanical
 * selector, synchronized Leica circular macro ring, interactive macro-column
 * focus (hover/keyboard/tap), and tabular calorie telemetry with `CLS = 0`.
 */
export function NutritionStageClient({
  labels,
  primaryCta,
  defaultDay = DEFAULT_TRAINING_DAY,
}: NutritionStageClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeDayId, setActiveDayId] = useState<TrainingDayId>(defaultDay);
  const [hoveredMacro, setHoveredMacro] = useState<MacroKey | null>(null);
  const [keyboardMacro, setKeyboardMacro] = useState<MacroKey | null>(null);
  const [pinnedMacro, setPinnedMacro] = useState<MacroKey | null>(null);

  const tabRefs = useRef<
    Partial<Record<TrainingDayId, HTMLButtonElement | null>>
  >({});

  const activeProfile = TRAINING_DAY_PROFILES[activeDayId];
  const focusedMacro = hoveredMacro ?? keyboardMacro ?? pinnedMacro;

  const handleSelectDay = useCallback((dayId: TrainingDayId) => {
    setActiveDayId(dayId);
  }, []);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % TRAINING_DAY_IDS.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex =
          (currentIndex - 1 + TRAINING_DAY_IDS.length) %
          TRAINING_DAY_IDS.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = TRAINING_DAY_IDS.length - 1;
      }

      if (nextIndex === null) return;
      event.preventDefault();
      const nextDayId = TRAINING_DAY_IDS[nextIndex]!;
      setActiveDayId(nextDayId);
      tabRefs.current[nextDayId]?.focus();
    },
    [],
  );

  const handleToggleMacroPin = useCallback((macroKey: MacroKey) => {
    setPinnedMacro((prev) => (prev === macroKey ? null : macroKey));
  }, []);

  const macroValues: Readonly<Record<MacroKey, number>> = {
    protein: activeProfile.proteinG,
    carbs: activeProfile.carbsG,
    fats: activeProfile.fatsG,
  };

  const mealLabels: Readonly<Record<TrainingDayId, string>> = {
    recovery: labels.days.recovery.meal,
    upper: labels.days.upper.meal,
    heavy: labels.days.heavy.meal,
  };

  const bowlAlts: Readonly<Record<TrainingDayId, string>> = {
    recovery: labels.days.recovery.bowlAlt,
    upper: labels.days.upper.bowlAlt,
    heavy: labels.days.heavy.bowlAlt,
  };

  const macroFullLabels: Readonly<Record<MacroKey, string>> = {
    protein: labels.macros.protein.fullLabel,
    carbs: labels.macros.carbs.fullLabel,
    fats: labels.macros.fats.fullLabel,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-slot="nutrition-stage"
        data-active-day={activeDayId}
        className="mx-auto w-full max-w-[1380px] px-5 py-24 sm:px-6 lg:px-10 lg:py-28"
      >
        <div className="grid grid-cols-1 gap-y-8 lg:grid-cols-[46fr_54fr] lg:items-center lg:gap-x-16 lg:gap-y-10">
          {/* Block A: Header + Full-Width Single-Row Borderless 3-Day Mechanical Selector */}
          <div className="flex flex-col items-start lg:col-start-1 lg:row-start-1">
            <span
              data-slot="personal-cabinet-chapter"
              className="font-mono text-xs font-medium tracking-[0.14em] text-muted-foreground tabular-nums"
            >
              {labels.chapterIndex}
            </span>

            <h2
              id="personal-cabinet-heading"
              className="mt-2.5 font-display text-[clamp(2.25rem,8.4vw,3.9rem)] leading-[0.94] font-bold tracking-[-0.04em] text-foreground uppercase"
            >
              <span className="block">{labels.headingLine1}</span>
              <span className="block">{labels.headingLine2}</span>
            </h2>

            <p className="mt-4 max-w-[42ch] text-sm leading-relaxed text-foreground/70 sm:text-base">
              {labels.subtitle}
            </p>

            {/* Borderless 3-Day Mechanical Selector (equal 3-column grid, min-h-11) */}
            <div
              role="tablist"
              aria-label={labels.dayTablistLabel}
              data-slot="nutrition-day-tablist"
              className="mt-7 grid w-full grid-cols-3 border-b border-foreground/12 lg:mt-9"
            >
              {TRAINING_DAY_IDS.map((dayId, index) => {
                const isActive = dayId === activeDayId;
                return (
                  <button
                    key={dayId}
                    ref={(node) => {
                      tabRefs.current[dayId] = node;
                    }}
                    type="button"
                    role="tab"
                    id={`nutrition-tab-${dayId}`}
                    aria-selected={isActive}
                    aria-controls="nutrition-telemetry-panel"
                    tabIndex={isActive ? 0 : -1}
                    data-training-day-tab={dayId}
                    onClick={() => handleSelectDay(dayId)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={cn(
                      "relative inline-flex min-h-11 w-full cursor-pointer items-center justify-center px-1 pb-2.5 font-mono text-[11px] font-medium tracking-[0.06em] whitespace-nowrap uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand active:scale-[0.98] sm:px-2 sm:text-xs sm:tracking-[0.14em]",
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground/85",
                    )}
                  >
                    <span>{labels.days[dayId].label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nutrition-active-day-rule"
                        aria-hidden="true"
                        data-slot="nutrition-day-indicator"
                        transition={
                          prefersReducedMotion ? { duration: 0 } : RULE_SPRING
                        }
                        className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] bg-brand"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Block B: Dead-Center Symmetrical Optical Bowl & Concentric Leica Macro Ring */}
          <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center">
            <NutritionOpticalRing
              activeDayId={activeDayId}
              focusedMacro={focusedMacro}
              reducedMotion={prefersReducedMotion}
              mealLabels={mealLabels}
              bowlAlts={bowlAlts}
              macroFullLabels={macroFullLabels}
              energyShareSuffix={labels.energyShareSuffix}
              ringHint={labels.ringHint}
              ringAriaLabel={labels.ringAriaLabel}
            />
          </div>

          {/* Block C: Lower Telemetry Block separated by 1px hairline + Primary CTA */}
          <div
            id="nutrition-telemetry-panel"
            role="tabpanel"
            aria-labelledby={`nutrition-tab-${activeDayId}`}
            data-slot="nutrition-telemetry-panel"
            className="flex flex-col border-t border-foreground/10 pt-7 lg:col-start-1 lg:row-start-2 lg:pt-8"
          >
            {/* Monumental Tabular Calorie Target */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <div
                data-slot="nutrition-calories-readout"
                className="flex items-baseline gap-2.5"
              >
                <AnimatedTabularNumber
                  value={activeProfile.calories}
                  reducedMotion={prefersReducedMotion}
                  formatter={formatCalories}
                  className="font-display text-[clamp(2.85rem,11.5vw,4.35rem)] leading-none font-bold tracking-[-0.04em] text-foreground"
                />
                <span className="font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase sm:text-sm">
                  {labels.kcalUnit}
                </span>
              </div>
            </div>

            {/* 3-Column 1px-Divided Interactive Macro Focus Readout */}
            <div
              role="group"
              aria-label={labels.macroGroupLabel}
              data-slot="nutrition-macro-columns"
              className="mt-6 grid w-full grid-cols-3 divide-x divide-foreground/10 border-y border-foreground/10"
            >
              {MACRO_KEYS.map((macroKey) => {
                const isPinned = pinnedMacro === macroKey;
                const isFocused = focusedMacro === macroKey;
                const isDimmed = focusedMacro !== null && !isFocused;
                const isBrandHighlighted =
                  activeProfile.highlightedMacro === macroKey ||
                  (macroKey === "carbs" && isFocused);

                return (
                  <button
                    key={macroKey}
                    type="button"
                    aria-pressed={isPinned}
                    data-macro-column={macroKey}
                    data-focused={isFocused ? "true" : "false"}
                    onMouseEnter={() => setHoveredMacro(macroKey)}
                    onMouseLeave={() => setHoveredMacro(null)}
                    onFocus={() => setKeyboardMacro(macroKey)}
                    onBlur={() => setKeyboardMacro(null)}
                    onClick={() => handleToggleMacroPin(macroKey)}
                    className={cn(
                      "group flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 px-2 py-3.5 text-center transition-[opacity,transform] duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand active:scale-[0.98] sm:px-3 lg:items-start lg:px-4 lg:first:pl-0",
                      isDimmed ? "opacity-45" : "opacity-100",
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: MACRO_STROKE_COLORS[macroKey],
                        }}
                      />
                      <span>{labels.macros[macroKey].shortLabel}</span>
                    </span>
                    <AnimatedTabularNumber
                      value={macroValues[macroKey]}
                      reducedMotion={prefersReducedMotion}
                      formatter={formatMacroGrams}
                      className={cn(
                        "font-display text-xl leading-tight font-bold tracking-[-0.03em] sm:text-2xl",
                        isBrandHighlighted ? "text-brand" : "text-foreground",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            {/* Quiet Mono Hydration & Creatine Protocol */}
            <p
              data-slot="nutrition-hydration-readout"
              className="mt-5 text-center font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase tabular-nums lg:text-left"
            >
              {`${labels.waterLabel} ${activeProfile.hydrationL} · ${labels.creatineLabel} ${activeProfile.creatineG}G`}
            </p>

            {/* Primary Verified Public Full-Document CTA */}
            <div className="mt-7 flex w-full lg:justify-start">
              {primaryCta}
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
