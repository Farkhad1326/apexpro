import { z } from "zod";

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
] as const;
export type WorkoutReason = (typeof workoutReasons)[number];
