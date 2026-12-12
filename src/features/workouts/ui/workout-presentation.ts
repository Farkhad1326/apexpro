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
