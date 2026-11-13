import { z } from "zod";
import type {
  Prescription,
  Tracking,
} from "@/features/programs/domain/contracts";
import {
  exerciseSetsSchema,
  type ExerciseSet,
} from "@/features/workouts/domain/observations";

const context = z.string().regex(/^[a-f0-9]{64}$/);
export const startTicketInput = z.strictObject({
  context,
  programId: z.uuid().toLowerCase(),
  dayId: z.uuid().toLowerCase(),
  programVersion: z.number().int().min(1).max(2147483647),
});
export const startWorkoutInput = z.strictObject({
  context,
  ticket: z.string().min(1).max(2048),
});
export const resumeInput = z.strictObject({ context });
export const workoutReadInput = z.strictObject({
  context,
  sessionId: z.uuid().toLowerCase(),
});
export const saveTicketInput = workoutReadInput.extend({
  plannedEntryId: z.uuid().toLowerCase(),
  sessionVersion: z.number().int().min(1).max(2147483647),
});
export const saveWorkoutInput = z.strictObject({
  context,
  ticket: z.string().min(1).max(2048),
  sets: exerciseSetsSchema,
});
export const lifecycleTicketInput = workoutReadInput.extend({
  sessionVersion: z.number().int().min(1).max(2147483647),
});
export const completeTicketInput = lifecycleTicketInput.extend({
  skippedSetsAcknowledged: z.boolean(),
});
export const confirmedTicketInput = lifecycleTicketInput.extend({
  confirmed: z.literal(true),
});
export const completeWorkoutInput = startWorkoutInput.extend({
  skippedSetsAcknowledged: z.boolean(),
});
export const confirmedWorkoutInput = startWorkoutInput.extend({
  confirmed: z.literal(true),
});
export type TerminalWorkoutResult = Readonly<{
  session: WorkoutTarget;
  resultVersion: number;
  replayed: boolean;
}>;
/** Deliberately carries no former session state, version or private context. */
export type DeleteWorkoutResult = Readonly<{
  deleted: true;
  replayed: boolean;
}>;

export type WorkoutDetail = WorkoutTarget &
  Readonly<{
    programId: string;
    revisionId: string;
    dayId: string;
    title: string;
    dayName: string;
    dayNameAz: string;
    startedAt: string;
    updatedAt: string;
    exercises: ReadonlyArray<
      Readonly<{
        plannedEntryId: string;
        position: number;
        exerciseId: string;
        exerciseVersion: number;
        names: { az: string; en: string };
        tracking: Tracking;
        planned: Prescription;
        sets: ReadonlyArray<ExerciseSet & { updatedAt: string }>;
      }>
    >;
  }>;
export type WorkoutView = WorkoutDetail &
  Readonly<{
    endedAt: string | null;
    skippedSetsAcknowledged: boolean;
  }>;
export type SaveWorkoutResult = Readonly<{
  session: WorkoutTarget;
  /** Original committed logical outcome, separate from the current session version. */
  resultVersion: number;
  replayed: boolean;
}>;

/** Only persisted, owner-authorized navigation facts cross this boundary. */
export type WorkoutTarget = Readonly<{
  id: string;
  version: number;
  state: "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
}>;
export type ResumeWorkout = Readonly<{
  kind: "resume";
  session: WorkoutTarget;
}>;
export type StartTicketResult =
  Readonly<{ kind: "ticket"; ticket: string }> | ResumeWorkout;
export type StartWorkoutResult =
  | Readonly<{
      kind: "started";
      session: WorkoutTarget;
      replayed: boolean;
    }>
  | ResumeWorkout;

export const workoutReasons = [
  "invalidTicket",
  "ticketExpired",
  "requestKeyReused",
  "staleProgram",
  "staleGeneration",
  "generationExhausted",
  "ineligibleProgram",
  "incompleteDay",
  "sourceUnavailable",
  "staleContext",
  "staleVersion",
  "terminalSession",
  "versionExhausted",
  "unresolvedSets",
  "noCompletedSets",
  "skippedAcknowledgementRequired",
  "confirmationMismatch",
  "activeSession",
] as const;
export type WorkoutReason = (typeof workoutReasons)[number];
