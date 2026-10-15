import "server-only";
import { randomUUID } from "node:crypto";
import type { Database, IdentityTransaction } from "@/db/client";
import type { Actor } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { matchesRenderContext } from "@/server/auth/render-context";
import { lockIdentity } from "@/server/identity/repository";
import {
  resumeInput,
  startTicketInput,
  startWorkoutInput,
  type StartTicketResult,
  type StartWorkoutResult,
  type WorkoutTarget,
  type WorkoutReason,
} from "@/features/workouts/domain/contracts";
import {
  maximumTicketMs,
  signStartTicket,
  startRequestDigest,
  ticketBindings,
  verifyStartTicket,
  type StartClaims,
} from "@/features/workouts/server/tickets";
import {
  databaseNow,
  ownerGeneration,
  unfinishedWorkout,
  ownedWorkout,
  startReceipt,
  lockStartSource,
  insertWorkout,
  insertStartReceipt,
} from "@/features/workouts/server/repository";

function conflict(reason: WorkoutReason) {
  return failure("CONFLICT", { fieldErrors: { [reason]: ["conflict"] } });
}
class AbortWorkout extends Error {
  constructor(readonly result: Result<never>) {
    super("Workout transaction rejected");
  }
}
function pgCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("code" in error && typeof error.code === "string") return error.code;
  return "cause" in error ? pgCode(error.cause) : undefined;
}
async function currentAtDatabaseTime(
  tx: IdentityTransaction,
  reference: Actor,
) {
  return resolveActor(tx, async () => reference, await databaseNow(tx));
}

/** Failure results also abort: no future caller can accidentally commit partial effects. */
async function owned<T>(
  db: Database,
  reference: Actor | null,
  context: string,
  work: (tx: IdentityTransaction, current: Actor) => Promise<Result<T>>,
): Promise<Result<T>> {
  if (!reference) return failure("UNAUTHENTICATED");
  try {
    return await db.transaction(async (tx) => {
      await lockIdentity(tx, reference.userId);
      const current = await currentAtDatabaseTime(tx, reference);
      if (!current) throw new AbortWorkout(failure("UNAUTHENTICATED"));
      if (!matchesRenderContext(context, current))
        throw new AbortWorkout(conflict("staleContext"));
      const result = await work(tx, current);
      if (!result.ok) throw new AbortWorkout(result);
      return result;
    });
  } catch (error) {
    if (error instanceof AbortWorkout) return error.result;
    return ["23505", "23503", "23514", "40001", "40P01", "55P03"].includes(
      pgCode(error) ?? "",
    )
      ? conflict("sourceUnavailable")
      : failure("DEPENDENCY_UNAVAILABLE");
  }
}
async function admit(
  tx: IdentityTransaction,
  actor: Actor,
  claims?: StartClaims,
) {
  const now = await databaseNow(tx);
  if (!(await resolveActor(tx, async () => actor, now)))
    return failure("UNAUTHENTICATED");
  if (
    claims &&
    (claims.issuedAt > now.getTime() || claims.expiresAt <= now.getTime())
  )
    return conflict("ticketExpired");
  return success(now);
}

export async function issueWorkoutStart(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<StartTicketResult>> {
  const input = startTicketInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned<StartTicketResult>(
    db,
    reference,
    input.data.context,
    async (tx, actor) => {
      const generation = await ownerGeneration(tx, actor.userId);
      const unfinished = await unfinishedWorkout(tx, actor.userId);
      if (unfinished) {
        const admission = await admit(tx, actor);
        return admission.ok
          ? success({ kind: "resume", session: unfinished })
          : admission;
      }
      if (BigInt(generation) === 9223372036854775807n)
        return conflict("generationExhausted");
      const source = await lockStartSource(tx, actor.userId, input.data);
      if (!source.ok) return source;
      const admission = await admit(tx, actor);
      if (!admission.ok) return admission;
      const issuedAt = admission.data.getTime();
      const ticket = signStartTicket({
        protocol: 1,
        key: "auth-v1",
        operation: "START",
        requestId: randomUUID(),
        sessionId: randomUUID(),
        ...ticketBindings(actor),
        ...source.data,
        programVersion: input.data.programVersion,
        generation,
        issuedAt,
        expiresAt: issuedAt + maximumTicketMs,
      });
      return success({ kind: "ticket", ticket });
    },
  );
}

export async function startWorkout(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<StartWorkoutResult>> {
  const input = startWorkoutInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned<StartWorkoutResult>(
    db,
    reference,
    input.data.context,
    async (tx, actor) => {
      const claims = verifyStartTicket(input.data.ticket, actor);
      if (!claims)
        return failure("VALIDATION_FAILED", {
          fieldErrors: { invalidTicket: ["invalid"] },
        });
      // Acquire state before parent/source, but reconcile receipts before comparing G.
      const generation = await ownerGeneration(tx, actor.userId);
      const initialAdmission = await admit(tx, actor, claims);
      if (!initialAdmission.ok) return initialAdmission;
      const digest = startRequestDigest(claims);
      const receipt = await startReceipt(tx, actor.userId, claims.requestId);
      if (receipt) {
        if (
          receipt.requestDigest !== digest ||
          receipt.operation !== "START" ||
          receipt.outcome !== "APPLIED" ||
          receipt.targetSessionId !== claims.sessionId ||
          receipt.liveSessionId !== claims.sessionId
        )
          return conflict("requestKeyReused");
        const session = await ownedWorkout(tx, actor.userId, claims.sessionId);
        const admission = await admit(tx, actor, claims);
        if (!admission.ok) return admission;
        // Reconcile current persistence; never overwrite a later state with receipt version 1.
        return session
          ? success({ kind: "started", session, replayed: true })
          : failure("NOT_FOUND");
      }
      const unfinished = await unfinishedWorkout(tx, actor.userId);
      if (unfinished) {
        const admission = await admit(tx, actor, claims);
        return admission.ok
          ? success({ kind: "resume", session: unfinished })
          : admission;
      }
      if (BigInt(generation) === 9223372036854775807n)
        return conflict("generationExhausted");
      if (generation !== claims.generation) return conflict("staleGeneration");
      const source = await lockStartSource(tx, actor.userId, claims);
      if (!source.ok) return source;
      if (source.data.revisionId !== claims.revisionId)
        return conflict("staleProgram");
      const admission = await admit(tx, actor, claims);
      if (!admission.ok) return admission;
      await insertWorkout(tx, actor.userId, claims);
      const finalAdmission = await admit(tx, actor, claims);
      if (!finalAdmission.ok) return finalAdmission;
      await insertStartReceipt(tx, actor.userId, claims, digest);
      const session = await ownedWorkout(tx, actor.userId, claims.sessionId);
      if (!session) return failure("DEPENDENCY_UNAVAILABLE");
      return success({ kind: "started", session, replayed: false });
    },
  );
}

export async function workoutResume(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<WorkoutTarget | null>> {
  const input = resumeInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned(db, reference, input.data.context, async (tx, actor) => {
    const session = await unfinishedWorkout(tx, actor.userId);
    const admission = await admit(tx, actor);
    return admission.ok ? success(session) : admission;
  });
}
