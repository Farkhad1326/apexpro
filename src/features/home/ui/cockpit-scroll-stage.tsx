"use client";

import {
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check, Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import {
  calculateSessionTelemetry,
  calculateSetTelemetry,
  formatTelemetryNumber,
  TELEMETRY_LIMITS,
  type CockpitSetEntry,
} from "@/features/home/ui/cockpit-telemetry";
import { cn } from "@/lib/utils";

export {
  calculateSessionTelemetry,
  calculateSetTelemetry,
  TELEMETRY_LIMITS,
  type CockpitSetEntry,
};

export type CockpitExerciseId = "bench" | "pullup" | "rdl";

export type CockpitExerciseConfig = Readonly<{
  id: CockpitExerciseId;
  name: string;
  muscle: string;
  target: string;
  initialSets: readonly CockpitSetEntry[];
}>;

export type CockpitStageLabels = Readonly<{
  heading: string;
  subtitle: string;
  ephemeralTag: string;
  exerciseTabsLabel: string;
  setColumnLabel: string;
  loadColumnLabel: string;
  repsColumnLabel: string;
  statusColumnLabel: string;
  unitKg: string;
  unitReps: string;
  decreaseLoad: string;
  increaseLoad: string;
  decreaseReps: string;
  increaseReps: string;
  logSetAction: string;
  loggedAction: string;
  sessionVolumeLabel: string;
  peakOneRmLabel: string;
  setsCompletedLabel: string;
  epleyFormulaNote: string;
  statusLogged: string;
  statusReady: string;
  exercises: readonly CockpitExerciseConfig[];
}>;

function buildInitialExerciseState(
  exercises: readonly CockpitExerciseConfig[],
): Record<CockpitExerciseId, CockpitSetEntry[]> {
  const result = {} as Record<CockpitExerciseId, CockpitSetEntry[]>;
  for (const exercise of exercises) {
    result[exercise.id] = exercise.initialSets.map((set) => ({ ...set }));
  }
  return result;
}

export function CockpitScrollStage({ labels }: { labels: CockpitStageLabels }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [activeExerciseId, setActiveExerciseId] =
    useState<CockpitExerciseId>("bench");
  const [setsByExercise, setSetsByExercise] = useState<
    Record<CockpitExerciseId, CockpitSetEntry[]>
  >(() => buildInitialExerciseState(labels.exercises));

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "center center"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 28,
    mass: 0.7,
  });

  const rotateX = useTransform(smoothProgress, [0, 1], [16, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [0.92, 1]);
  const opacity = useTransform(smoothProgress, [0, 1], [0.75, 1]);

  const activeExercise =
    labels.exercises.find((item) => item.id === activeExerciseId) ??
    labels.exercises[0]!;
  const activeSets = setsByExercise[activeExercise.id] ?? [];
  const summary = calculateSessionTelemetry(activeSets);

  const updateSet = (
    setId: string,
    updater: (entry: CockpitSetEntry) => CockpitSetEntry,
  ) => {
    setSetsByExercise((prev) => ({
      ...prev,
      [activeExercise.id]: (prev[activeExercise.id] ?? []).map((entry) =>
        entry.id === setId ? updater(entry) : entry,
      ),
    }));
  };

  const stepLoad = (setId: string, delta: number) => {
    updateSet(setId, (entry) => {
      const next = Math.min(
        TELEMETRY_LIMITS.maxLoadKg,
        Math.max(
          TELEMETRY_LIMITS.minLoadKg,
          Math.round((entry.loadKg + delta) * 2) / 2,
        ),
      );
      return { ...entry, loadKg: next };
    });
  };

  const stepReps = (setId: string, delta: number) => {
    updateSet(setId, (entry) => {
      const next = Math.min(
        TELEMETRY_LIMITS.maxReps,
        Math.max(TELEMETRY_LIMITS.minReps, entry.reps + delta),
      );
      return { ...entry, reps: next };
    });
  };

  const toggleLogged = (setId: string) => {
    updateSet(setId, (entry) => ({ ...entry, logged: !entry.logged }));
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="cockpit-stage"
        aria-labelledby="cockpit-stage-heading"
        data-slot="cockpit-scroll-stage"
        className="relative scroll-mt-24 border-t border-border bg-background py-24 sm:py-28 md:py-32"
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          {/* Vertical editorial section header (clean single focus) */}
          <div className="mb-12 max-w-2xl space-y-4 md:mb-16">
            <h2
              id="cockpit-stage-heading"
              className="font-display text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-bold tracking-[-0.035em] text-foreground text-balance"
            >
              {labels.heading}
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {labels.subtitle}
            </p>
          </div>

          {/* Scroll-driven 3D perspective stage (tall sticky band on desktop, stacked cleanly on mobile) */}
          <div
            ref={stageRef}
            className="md:min-h-[120vh]"
            style={{ perspective: "1200px" }}
          >
            <div className="md:sticky md:top-24">
              <motion.div
                data-slot="cockpit-3d-frame"
                {...(prefersReducedMotion
                  ? {}
                  : {
                      style: {
                        rotateX,
                        scale,
                        opacity,
                        transformOrigin: "50% 10%",
                      },
                    })}
                className="mx-auto w-full max-w-5xl will-change-transform motion-reduce:transform-none"
              >
                {/* Double-bezel matte obsidian hardware shell (zero glassmorphism) */}
                <div className="rounded-[1.75rem] border border-border bg-[#0D0F13] p-1.5 shadow-[0_32px_90px_rgba(0,0,0,0.72)] sm:p-2">
                  <div
                    data-slot="cockpit-instrument"
                    className="overflow-hidden rounded-[1.35rem] border border-border bg-surface"
                  >
                    {/* Live 3px Kinetic Lime top progress hairline */}
                    <div
                      aria-hidden="true"
                      className="h-[3px] w-full bg-surface-raised"
                    >
                      <motion.div
                        data-slot="cockpit-progress-bar"
                        className="h-full w-full origin-left bg-primary"
                        initial={false}
                        animate={{ scaleX: summary.progressRatio }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 260, damping: 28 }
                        }
                      />
                    </div>

                    {/* Top Cockpit Header + Exercise Switcher Pills */}
                    <div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
                      <div
                        role="tablist"
                        aria-label={labels.exerciseTabsLabel}
                        className="flex flex-wrap items-center gap-2"
                      >
                        {labels.exercises.map((exercise) => {
                          const isSelected = exercise.id === activeExercise.id;
                          return (
                            <button
                              key={exercise.id}
                              type="button"
                              role="tab"
                              aria-selected={isSelected}
                              onClick={() => setActiveExerciseId(exercise.id)}
                              className={cn(
                                "relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-semibold whitespace-nowrap transition-colors duration-(--motion-fast) sm:text-sm",
                                isSelected
                                  ? "border-primary/50 bg-surface-raised text-foreground"
                                  : "border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground",
                              )}
                            >
                              {isSelected && (
                                <span
                                  aria-hidden="true"
                                  className="size-1.5 shrink-0 rounded-full bg-primary"
                                />
                              )}
                              <span>{exercise.name}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-xs text-muted-foreground">
                          {activeExercise.muscle} · {activeExercise.target}
                        </span>
                        <span className="inline-flex items-center rounded-md border border-border-strong bg-surface-raised px-2.5 py-1 font-mono text-[11px] font-medium tracking-[0.08em] text-foreground uppercase">
                          {labels.ephemeralTag}
                        </span>
                      </div>
                    </div>

                    {/* Interactive Set Rows */}
                    <div className="divide-y divide-border px-4 sm:px-7">
                      {/* Desktop Column Labels */}
                      <div className="hidden grid-cols-12 items-center gap-4 py-3 font-mono text-[11px] font-medium tracking-[0.1em] text-muted-foreground uppercase md:grid">
                        <span className="col-span-2">
                          {labels.setColumnLabel}
                        </span>
                        <span className="col-span-4">
                          {labels.loadColumnLabel}
                        </span>
                        <span className="col-span-3">
                          {labels.repsColumnLabel}
                        </span>
                        <span className="col-span-3 text-right">
                          {labels.statusColumnLabel}
                        </span>
                      </div>

                      {activeSets.map((set, index) => {
                        const setMetrics = calculateSetTelemetry(
                          set.loadKg,
                          set.reps,
                        );
                        return (
                          <div
                            key={set.id}
                            data-cockpit-set={index + 1}
                            data-logged={set.logged ? "true" : "false"}
                            className={cn(
                              "grid grid-cols-1 items-center gap-4 py-4 transition-colors duration-(--motion-fast) md:grid-cols-12",
                              set.logged &&
                                "bg-surface-raised/35 -mx-4 px-4 sm:-mx-7 sm:px-7",
                            )}
                          >
                            {/* Set Number + Per-Set Volume */}
                            <div className="flex items-center justify-between md:col-span-2 md:block">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={cn(
                                    "inline-flex size-8 items-center justify-center rounded-md border font-mono text-xs font-semibold tabular-nums",
                                    set.logged
                                      ? "border-primary/60 bg-primary/15 text-primary"
                                      : "border-border bg-background text-muted-foreground",
                                  )}
                                >
                                  0{index + 1}
                                </span>
                                <span className="font-mono text-xs text-muted-foreground tabular-nums md:hidden">
                                  {formatTelemetryNumber(setMetrics.volumeKg)}{" "}
                                  {labels.unitKg}
                                </span>
                              </div>
                              <span className="hidden font-mono text-[11px] text-muted-foreground tabular-nums md:mt-1 md:block">
                                {formatTelemetryNumber(setMetrics.volumeKg)}{" "}
                                {labels.unitKg}
                              </span>
                            </div>

                            {/* Load Stepper (±2.5 kg) */}
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-1.5 md:col-span-4">
                              <button
                                type="button"
                                aria-label={`${labels.decreaseLoad} (0${index + 1})`}
                                disabled={
                                  setMetrics.loadKg <=
                                  TELEMETRY_LIMITS.minLoadKg
                                }
                                onClick={() =>
                                  stepLoad(set.id, -TELEMETRY_LIMITS.loadStepKg)
                                }
                                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-foreground transition-colors duration-(--motion-fast) hover:bg-surface-raised active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Minus
                                  className="size-4"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              </button>

                              <div className="min-w-0 flex-1 text-center">
                                <span className="font-mono text-lg font-semibold tracking-[-0.02em] text-foreground tabular-nums sm:text-xl">
                                  {formatTelemetryNumber(setMetrics.loadKg)}
                                </span>
                                <span className="ml-1 font-mono text-xs text-muted-foreground">
                                  {labels.unitKg}
                                </span>
                              </div>

                              <button
                                type="button"
                                aria-label={`${labels.increaseLoad} (0${index + 1})`}
                                disabled={
                                  setMetrics.loadKg >=
                                  TELEMETRY_LIMITS.maxLoadKg
                                }
                                onClick={() =>
                                  stepLoad(set.id, TELEMETRY_LIMITS.loadStepKg)
                                }
                                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-foreground transition-colors duration-(--motion-fast) hover:bg-surface-raised active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Plus
                                  className="size-4"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>

                            {/* Reps Stepper (±1) */}
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background p-1.5 md:col-span-3">
                              <button
                                type="button"
                                aria-label={`${labels.decreaseReps} (0${index + 1})`}
                                disabled={
                                  setMetrics.reps <= TELEMETRY_LIMITS.minReps
                                }
                                onClick={() => stepReps(set.id, -1)}
                                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-foreground transition-colors duration-(--motion-fast) hover:bg-surface-raised active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Minus
                                  className="size-4"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              </button>

                              <div className="min-w-0 flex-1 text-center">
                                <span className="font-mono text-lg font-semibold tracking-[-0.02em] text-foreground tabular-nums sm:text-xl">
                                  {setMetrics.reps}
                                </span>
                                <span className="ml-1 font-mono text-xs text-muted-foreground">
                                  {labels.unitReps}
                                </span>
                              </div>

                              <button
                                type="button"
                                aria-label={`${labels.increaseReps} (0${index + 1})`}
                                disabled={
                                  setMetrics.reps >= TELEMETRY_LIMITS.maxReps
                                }
                                onClick={() => stepReps(set.id, 1)}
                                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-surface text-foreground transition-colors duration-(--motion-fast) hover:bg-surface-raised active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Plus
                                  className="size-4"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>

                            {/* Log Set Toggle */}
                            <div className="flex justify-end md:col-span-3">
                              <button
                                type="button"
                                aria-pressed={set.logged}
                                onClick={() => toggleLogged(set.id)}
                                className={cn(
                                  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-xs font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-(--motion-fast) active:scale-[0.98] sm:text-sm md:w-auto",
                                  set.logged
                                    ? "border-primary/50 bg-primary text-primary-foreground hover:bg-primary/90"
                                    : "border-border-strong bg-surface-raised text-foreground hover:border-primary/60 hover:text-primary",
                                )}
                              >
                                {set.logged && (
                                  <Check
                                    className="size-4"
                                    strokeWidth={2.25}
                                    aria-hidden="true"
                                  />
                                )}
                                <span>
                                  {set.logged
                                    ? labels.loggedAction
                                    : labels.logSetAction}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Live Telemetry Readout Bar */}
                    <div className="grid gap-5 border-t border-border bg-[#0D0F13] px-5 py-5 sm:px-7 md:grid-cols-12 md:items-center">
                      <div className="grid grid-cols-3 gap-4 md:col-span-7">
                        <div>
                          <span className="block font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
                            {labels.sessionVolumeLabel}
                          </span>
                          <p className="mt-1 font-mono text-xl font-semibold tracking-[-0.02em] text-foreground tabular-nums sm:text-2xl">
                            <span data-telemetry-volume>
                              {formatTelemetryNumber(summary.sessionVolumeKg)}
                            </span>
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                              {labels.unitKg}
                            </span>
                          </p>
                        </div>

                        <div>
                          <span className="block font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
                            {labels.peakOneRmLabel}
                          </span>
                          <p className="mt-1 font-mono text-xl font-semibold tracking-[-0.02em] text-primary tabular-nums sm:text-2xl">
                            <span data-telemetry-onerm>
                              {formatTelemetryNumber(summary.peakOneRmKg)}
                            </span>
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                              {labels.unitKg}
                            </span>
                          </p>
                        </div>

                        <div>
                          <span className="block font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
                            {labels.setsCompletedLabel}
                          </span>
                          <p className="mt-1 font-mono text-xl font-semibold tracking-[-0.02em] text-foreground tabular-nums sm:text-2xl">
                            {summary.loggedSetsCount}
                            <span className="text-muted-foreground">
                              /{summary.totalSetsCount}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1 border-t border-border pt-4 md:col-span-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                        <p className="font-mono text-xs text-muted-foreground">
                          {labels.epleyFormulaNote}
                        </p>
                        <p
                          role="status"
                          aria-live="polite"
                          className={cn(
                            "text-xs font-medium",
                            summary.loggedSetsCount > 0
                              ? "text-success"
                              : "text-muted-foreground",
                          )}
                        >
                          {summary.loggedSetsCount > 0
                            ? labels.statusLogged
                            : labels.statusReady}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
