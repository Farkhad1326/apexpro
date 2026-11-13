import {
  complete,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
import type { WorkoutTarget } from "@/features/workouts/domain/contracts";

/** Private workout destination is enabled in Stage S6-F3. */
export const workoutDestinationReady = true;

export type SavedWorkoutProgram = Readonly<{
  id: string;
  version: number;
  active: boolean;
  days: ReadonlyArray<
    Readonly<{
      id: string;
      name: string;
      exerciseCount: number;
      eligible: boolean;
    }>
  >;
}>;

/** Presentation eligibility only. Start always rechecks the saved source on the server. */
export function savedWorkoutProgram(
  id: string,
  version: number,
  status: string,
  plan: StoredPlan,
): SavedWorkoutProgram {
  return {
    id,
    version,
    active: status === "active",
    days: plan.days.map((day) => ({
      id: day.id,
      // Personal day names are user-authored, not interface translations.
      name: day.name,
      exerciseCount: day.exercises.length,
      eligible:
        day.exercises.length > 0 &&
        day.exercises.every((entry) => {
          const snapshot = plan.snapshots[entry.id];
          return Boolean(
            snapshot &&
            plan.availability[entry.id] &&
            complete(entry.prescription, snapshot.tracking),
          );
        }),
    })),
  };
}

export function workoutDocumentHref(
  locale: "az" | "en",
  target: WorkoutTarget,
) {
  return `/${locale}/my-workouts/${encodeURIComponent(target.id)}`;
}
