"use server";
import { headers } from "next/headers";
import type { z } from "zod";
import { database, type Database } from "@/db/client";
import type { Actor } from "@/lib/identity";
import { currentActor } from "@/server/auth/runtime";
import { matchesRenderContext } from "@/server/auth/render-context";
import { failure, type Result } from "@/lib/result";
import {
  resumeInput,
  startTicketInput,
  startWorkoutInput,
  workoutReadInput,
  workoutHistoryInput,
  saveTicketInput,
  saveWorkoutInput,
  completeTicketInput,
  confirmedTicketInput,
  completeWorkoutInput,
  confirmedWorkoutInput,
} from "@/features/workouts/domain/contracts";
import {
  issueWorkoutStart,
  startWorkout,
  workoutResume,
  readWorkout,
  readWorkoutView,
  readWorkoutHistory,
  activeWorkout,
  issueWorkoutSave,
  saveWorkoutExercise,
  issueWorkoutComplete,
  issueWorkoutCancel,
  issueWorkoutDelete,
  completeWorkout,
  cancelWorkout,
  deleteWorkout,
} from "@/features/workouts/server/service";

async function execute<T>(
  raw: unknown,
  schema: z.ZodType<{ context: string }>,
  work: (db: Database, actor: Actor, input: unknown) => Promise<Result<T>>,
) {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return failure("VALIDATION_FAILED");
  try {
    const actor = await currentActor(await headers());
    if (!actor) return failure("UNAUTHENTICATED");
    if (!matchesRenderContext(parsed.data.context, actor))
      return { ok: false as const, error: { code: "STALE_SESSION" as const } };
    const result = await work(database(), actor, parsed.data);
    if (
      !result.ok &&
      Object.hasOwn(result.error.fieldErrors ?? {}, "staleContext")
    )
      return { ok: false as const, error: { code: "STALE_SESSION" as const } };
    return result;
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}

/** Fixed action endpoints; no browser-supplied Actor, owner or operation dispatch. */
export async function issueWorkoutStartTicket(raw: unknown) {
  return execute(raw, startTicketInput, issueWorkoutStart);
}
export async function startPersonalWorkout(raw: unknown) {
  return execute(raw, startWorkoutInput, startWorkout);
}
export async function getWorkoutResume(raw: unknown) {
  return execute(raw, resumeInput, workoutResume);
}
export async function getActiveWorkout(raw: unknown) {
  return execute(raw, resumeInput, activeWorkout);
}
export async function getPersonalWorkout(raw: unknown) {
  return execute(raw, workoutReadInput, readWorkout);
}
export async function getWorkoutView(raw: unknown) {
  return execute(raw, workoutReadInput, readWorkoutView);
}
export async function getWorkoutHistory(raw: unknown) {
  return execute(raw, workoutHistoryInput, readWorkoutHistory);
}
export async function issueWorkoutSaveTicket(raw: unknown) {
  return execute(raw, saveTicketInput, issueWorkoutSave);
}
export async function savePersonalWorkoutExercise(raw: unknown) {
  return execute(raw, saveWorkoutInput, saveWorkoutExercise);
}
export async function issueWorkoutCompleteTicket(raw: unknown) {
  return execute(raw, completeTicketInput, issueWorkoutComplete);
}
export async function issueWorkoutCancelTicket(raw: unknown) {
  return execute(raw, confirmedTicketInput, issueWorkoutCancel);
}
export async function issueWorkoutDeleteTicket(raw: unknown) {
  return execute(raw, confirmedTicketInput, issueWorkoutDelete);
}
export async function completePersonalWorkout(raw: unknown) {
  return execute(raw, completeWorkoutInput, completeWorkout);
}
export async function cancelPersonalWorkout(raw: unknown) {
  return execute(raw, confirmedWorkoutInput, cancelWorkout);
}
export async function deletePersonalWorkout(raw: unknown) {
  return execute(raw, confirmedWorkoutInput, deleteWorkout);
}
