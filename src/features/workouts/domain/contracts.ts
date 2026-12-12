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

export const WORKOUT_HISTORY_PAGE_SIZE = 20;
export const workoutHistoryCursorPattern = /^[A-Za-z0-9_-]{16,256}$/;
export const workoutHistoryInput = z.strictObject({
  context,
  cursor: z.string().regex(workoutHistoryCursorPattern).optional(),
});

const microsecondUtcIsoPattern =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})\.(\d{6})Z$/;

function isValidMicrosecondUtcIso(value: string): boolean {
  const match = microsecondUtcIsoPattern.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  )
    return false;
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second
  );
}

const workoutHistoryCursorPayloadSchema = z.strictObject({
  s: z.string().refine(isValidMicrosecondUtcIso),
  i: z.uuid().toLowerCase(),
});

export type WorkoutHistoryCursor = Readonly<{
  startedAtUs: string;
  id: string;
}>;

export function encodeWorkoutHistoryCursor(
  cursor: WorkoutHistoryCursor,
): string {
  const parsed = workoutHistoryCursorPayloadSchema.parse({
    s: cursor.startedAtUs,
    i: cursor.id,
  });
  return Buffer.from(JSON.stringify(parsed), "utf8").toString("base64url");
}

export function decodeWorkoutHistoryCursor(
  raw: string,
): WorkoutHistoryCursor | null {
  if (!workoutHistoryCursorPattern.test(raw)) return null;
  try {
    const decoded = Buffer.from(raw, "base64url").toString("utf8");
    const json: unknown = JSON.parse(decoded);
    const parsed = workoutHistoryCursorPayloadSchema.safeParse(json);
    if (!parsed.success) return null;
    const canonical = Buffer.from(JSON.stringify(parsed.data), "utf8").toString(
      "base64url",
    );
    if (canonical !== raw) return null;
    return { startedAtUs: parsed.data.s, id: parsed.data.i };
  } catch {
    return null;
  }
}

export type ActiveWorkoutSummary = Readonly<{
  id: string;
  version: number;
  state: "IN_PROGRESS";
  startedAt: string;
  programTitle: string;
  dayName: string;
  dayNameAz: string;
  completedSetsCount: number;
  skippedSetsCount: number;
  pendingSetsCount: number;
  totalSetsCount: number;
}>;

export type WorkoutHistoryItem = Readonly<{
  id: string;
  state: "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  startedAt: string;
  endedAt: string | null;
  programTitle: string;
  dayName: string;
  dayNameAz: string;
  completedSetsCount: number;
  skippedSetsCount: number;
  pendingSetsCount: number;
  totalSetsCount: number;
}>;

export type WorkoutHistoryPage = Readonly<{
  items: ReadonlyArray<WorkoutHistoryItem>;
  nextCursor: string | null;
  activeWorkout: ActiveWorkoutSummary | null;
}>;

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
