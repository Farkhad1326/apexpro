import type { Locale } from "@/i18n/locales";
import type { Tracking } from "@/features/programs/domain/contracts";
import type { WorkoutView } from "@/features/workouts/domain/contracts";
import type { ExerciseSet } from "@/features/workouts/domain/observations";
import type { WorkoutExercise } from "@/features/workouts/ui/editor-controller";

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
  exercise: Pick<WorkoutExercise, "names">,
  locale: Locale,
): string {
  return exercise.names[locale] || exercise.names.en || exercise.names.az;
}

export function exerciseProgress(exercise: WorkoutExercise): {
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
