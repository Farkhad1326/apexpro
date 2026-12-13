import type { Locale } from "@/i18n/locales";
import { authEpoch } from "@/lib/auth-transition";
import type { Tracking } from "@/features/programs/domain/contracts";
import type { WorkoutView } from "@/features/workouts/domain/contracts";
import type { ExerciseSet } from "@/features/workouts/domain/observations";

type ExerciseWithNames = Readonly<{
  names: { az: string; en: string };
}>;

type ExerciseWithSets = Readonly<{
  sets: ReadonlyArray<ExerciseSet>;
}>;

export type RecordedMetricFormat = Readonly<{
  unit: (unit: "kg" | "lb") => string;
  reps: (count: number) => string;
  distanceMeters: (meters: string) => string;
  durationSeconds: (seconds: number) => string;
}>;

export function formatRecordedSetMetrics(
  set: ExerciseSet,
  tracking: Tracking,
  format: RecordedMetricFormat,
): ReadonlyArray<string> {
  if (set.status !== "COMPLETED") return [];
  const parts: string[] = [];
  if (
    (tracking === "load_reps" || tracking === "assisted_reps") &&
    set.loadUnit
  ) {
    const value = tracking === "load_reps" ? set.load : set.assistance;
    if (value !== null) parts.push(`${value} ${format.unit(set.loadUnit)}`);
  }
  if (set.reps !== null) parts.push(format.reps(set.reps));
  if (set.distanceMeters !== null)
    parts.push(format.distanceMeters(set.distanceMeters));
  if (set.durationSeconds !== null)
    parts.push(format.durationSeconds(set.durationSeconds));
  return parts;
}

export function localizedDayName(
  workout: Pick<WorkoutView, "dayName" | "dayNameAz">,
  locale: Locale,
): string {
  return locale === "az" && workout.dayNameAz
    ? workout.dayNameAz
    : workout.dayName;
}

export function localizedExerciseName(
  exercise: ExerciseWithNames,
  locale: Locale,
): string {
  return exercise.names[locale] || exercise.names.en || exercise.names.az;
}

export function exerciseProgress(exercise: ExerciseWithSets): {
  done: number;
  total: number;
} {
  let done = 0;
  for (const set of exercise.sets) {
    if (set.status !== "PENDING") done++;
  }
  return { done, total: exercise.sets.length };
}

export function workoutProgress(workout: WorkoutView): {
  done: number;
  total: number;
} {
  let done = 0;
  let total = 0;
  for (const exercise of workout.exercises) {
    for (const set of exercise.sets) {
      total++;
      if (set.status !== "PENDING") done++;
    }
  }
  return { done, total };
}

export type WorkoutCompletionReadiness = Readonly<{
  completedCount: number;
  skippedCount: number;
  pendingCount: number;
  totalCount: number;
}>;

/**
 * Computes completion readiness strictly from persisted WorkoutView sets.
 * Explicit zero metrics on COMPLETED sets remain valid completed observations.
 */
export function workoutCompletionReadiness(
  workout: Pick<WorkoutView, "exercises">,
): WorkoutCompletionReadiness {
  let completedCount = 0;
  let skippedCount = 0;
  let pendingCount = 0;
  for (const exercise of workout.exercises) {
    for (const set of exercise.sets) {
      if (set.status === "COMPLETED") completedCount++;
      else if (set.status === "SKIPPED") skippedCount++;
      else pendingCount++;
    }
  }
  return {
    completedCount,
    skippedCount,
    pendingCount,
    totalCount: completedCount + skippedCount + pendingCount,
  };
}

const MICRO_SCALE = 1_000_000n;

function parseMicroDecimal(raw: string): bigint | null {
  const trimmed = raw.trim();
  if (!/^[0-9]+(?:[.,][0-9]{1,6})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.replace(",", ".").split(".");
  return BigInt(whole!) * MICRO_SCALE + BigInt(fraction.padEnd(6, "0"));
}

function formatMicroDecimal(micros: bigint): string {
  const negative = micros < 0n;
  const abs = negative ? -micros : micros;
  const whole = abs / MICRO_SCALE;
  const frac = String(abs % MICRO_SCALE)
    .padStart(6, "0")
    .replace(/0+$/, "");
  const prefix = negative ? "-" : "";
  return frac ? `${prefix}${whole}.${frac}` : `${prefix}${whole}`;
}

export type CockpitProgress = Readonly<{
  done: number;
  total: number;
  completedCount: number;
  skippedCount: number;
  pendingCount: number;
  percent: number;
}>;

/**
 * Computes cockpit progress percentage strictly from persisted WorkoutView sets.
 */
export function computeCockpitProgress(
  workout: Pick<WorkoutView, "exercises">,
): CockpitProgress {
  const readiness = workoutCompletionReadiness(workout);
  const done = readiness.completedCount + readiness.skippedCount;
  const total = readiness.totalCount;
  const percent =
    total === 0
      ? 0
      : Math.min(100, Math.max(0, Math.round((done / total) * 100)));
  return {
    done,
    total,
    completedCount: readiness.completedCount,
    skippedCount: readiness.skippedCount,
    pendingCount: readiness.pendingCount,
    percent,
  };
}

export type WorkoutVolume = Readonly<{
  kg: number;
  lb: number;
  hasKg: boolean;
  hasLb: boolean;
  hasVolume: boolean;
}>;

/**
 * Sums real persisted COMPLETED load × reps volume strictly for `load_reps`
 * exercises, separated by unit to avoid synthetic unit conversions.
 */
export function computeWorkoutVolume(
  workout: Pick<WorkoutView, "exercises">,
): WorkoutVolume {
  let kgMicros = 0n;
  let lbMicros = 0n;
  let hasKg = false;
  let hasLb = false;
  for (const exercise of workout.exercises) {
    if (exercise.tracking !== "load_reps") continue;
    for (const set of exercise.sets) {
      if (
        set.status !== "COMPLETED" ||
        set.load === null ||
        set.reps === null ||
        set.loadUnit === null
      )
        continue;
      const loadMicros = parseMicroDecimal(set.load);
      if (loadMicros === null || set.reps < 0) continue;
      const setVolume = loadMicros * BigInt(set.reps);
      if (set.loadUnit === "kg") {
        kgMicros += setVolume;
        hasKg = true;
      } else {
        lbMicros += setVolume;
        hasLb = true;
      }
    }
  }
  const toRounded = (micros: bigint) =>
    Math.round((Number(micros) / Number(MICRO_SCALE)) * 10) / 10;
  return {
    kg: toRounded(kgMicros),
    lb: toRounded(lbMicros),
    hasKg,
    hasLb,
    hasVolume: hasKg || hasLb,
  };
}

/**
 * ICU-independent tabular number formatter for deterministic SSR & hydration.
 */
export function formatVolumeValue(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value * 10) / 10;
  const fixed = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1);
  const [whole, fraction] = fixed.split(".");
  const grouped = (whole ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
}

export type StepNumericOptions = Readonly<{
  min: number;
  max: number;
  integer?: boolean;
}>;

/**
 * Pure exact stepper for workout set inputs using scaled micro-integer math.
 * Supports `.` or `,` decimal separators, clamps to `[min, max]`, and leaves
 * invalid non-empty user text untouched so field validation stays transparent.
 */
export function stepNumericInputValue(
  raw: string,
  delta: number,
  options: StepNumericOptions,
): string {
  if (!Number.isFinite(delta)) return raw;
  const trimmed = raw.trim();
  const minMicros = BigInt(Math.round(options.min * 1_000_000));
  const maxMicros = BigInt(Math.round(options.max * 1_000_000));
  const deltaMicros = BigInt(Math.round(delta * 1_000_000));

  let baseMicros: bigint;
  if (trimmed === "") {
    baseMicros = 0n;
  } else if (options.integer) {
    if (!/^[0-9]+$/.test(trimmed)) return raw;
    baseMicros = BigInt(trimmed) * MICRO_SCALE;
  } else {
    const parsed = parseMicroDecimal(trimmed);
    if (parsed === null) return raw;
    baseMicros = parsed;
  }

  let nextMicros = baseMicros + deltaMicros;
  if (nextMicros < minMicros) nextMicros = minMicros;
  if (nextMicros > maxMicros) nextMicros = maxMicros;

  if (options.integer) {
    return String(nextMicros / MICRO_SCALE);
  }
  return formatMicroDecimal(nextMicros);
}

export function formatOrdinalIndex(index: number): string {
  return String(Math.max(0, Math.trunc(index))).padStart(2, "0");
}

/** Shared AC 39 PrivateBoundary DOM liveness and auth-epoch helpers. */
export function privateBoundaryElement(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.querySelector<HTMLElement>("[data-private-content]");
}

export function isPrivateBoundaryInvalidated(): boolean {
  return privateBoundaryElement()?.dataset.privateInvalidated === "true";
}

export function privateBoundaryLivenessKey(): string | null {
  const boundary = privateBoundaryElement();
  return boundary &&
    !boundary.hidden &&
    !boundary.inert &&
    boundary.dataset.privateInvalidated !== "true" &&
    document.visibilityState !== "hidden"
    ? authEpoch()
    : null;
}

export function privateBoundaryAuthKey(): string | null {
  if (isPrivateBoundaryInvalidated()) return null;
  return authEpoch();
}

export function privateBoundaryCanReveal(): boolean {
  return (
    !isPrivateBoundaryInvalidated() &&
    typeof document !== "undefined" &&
    document.visibilityState !== "hidden"
  );
}

/**
 * Attaches identical AC 39 liveness listeners (pageshow, focus, resume,
 * visibilitychange, and 250ms authEpoch watcher) across private workout views.
 */
export function subscribePrivateLiveness(onRevalidate: () => void): () => void {
  let lastEpoch = authEpoch();
  const check = () => {
    if (document.visibilityState === "hidden") return;
    onRevalidate();
  };
  const onVisibility = () => {
    if (document.visibilityState !== "hidden") check();
  };
  window.addEventListener("pageshow", check);
  window.addEventListener("focus", check);
  document.addEventListener("resume", check);
  document.addEventListener("visibilitychange", onVisibility);
  const interval = window.setInterval(() => {
    const currentEpoch = authEpoch();
    if (currentEpoch !== lastEpoch) {
      lastEpoch = currentEpoch;
      onRevalidate();
    }
  }, 250);
  return () => {
    window.removeEventListener("pageshow", check);
    window.removeEventListener("focus", check);
    document.removeEventListener("resume", check);
    document.removeEventListener("visibilitychange", onVisibility);
    clearInterval(interval);
  };
}
