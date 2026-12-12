import "server-only";
import { randomUUID } from "node:crypto";
import type { Database, IdentityTransaction } from "@/db/client";
import type { Actor } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { matchesRenderContext } from "@/server/auth/render-context";
import { lockIdentity } from "@/server/identity/repository";
import { logSecurity } from "@/server/logging/security";
import {
  workoutFailure,
  type WorkoutOperation,
} from "@/features/workouts/server/diagnostics";
import {
  WORKOUT_HISTORY_PAGE_SIZE,
  decodeWorkoutHistoryCursor,
  resumeInput,
  startTicketInput,
  startWorkoutInput,
  type StartTicketResult,
  type StartWorkoutResult,
  type WorkoutTarget,
  type WorkoutReason,
  workoutReadInput,
  workoutHistoryInput,
  saveTicketInput,
  saveWorkoutInput,
  type WorkoutDetail,
  type WorkoutHistoryPage,
  type WorkoutView,
  type SaveWorkoutResult,
  completeTicketInput,
  confirmedTicketInput,
  completeWorkoutInput,
  confirmedWorkoutInput,
  type TerminalWorkoutResult,
  type DeleteWorkoutResult,
} from "@/features/workouts/domain/contracts";
import {
  maximumTicketMs,
  signStartTicket,
  startRequestDigest,
  ticketBindings,
  verifyStartTicket,
  type StartClaims,
  signSaveTicket,
  verifySaveTicket,
  saveRequestDigest,
  type SaveClaims,
  type LifecycleClaims,
  type LifecycleOperation,
  signLifecycleTicket,
  verifyLifecycleTicket,
  lifecycleRequestDigest,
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
  workoutDetail,
  workoutView,
  exerciseObservations,
  replaceExerciseObservations,
  insertSaveReceipt,
  completionReadiness,
  terminalTransition,
  insertLifecycleReceipt,
  deleteWorkoutAggregate,
  workoutHistory,
  activeWorkoutSummary,
} from "@/features/workouts/server/repository";
import {
  canonicalObservation,
  validObservation,
} from "@/features/workouts/domain/observations";

function conflict(reason: WorkoutReason) {
  return failure("CONFLICT", { fieldErrors: { [reason]: ["conflict"] } });
}
class AbortWorkout extends Error {
  constructor(readonly result: Result<never>) {
    super("Workout transaction rejected");
  }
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
  operation: WorkoutOperation,
  work: (
    tx: IdentityTransaction,
    current: Actor,
    trace: { requestId: string },
  ) => Promise<Result<T>>,
): Promise<Result<T>> {
  if (!reference) return failure("UNAUTHENTICATED");
  const trace = { requestId: randomUUID() };
  try {
    return await db.transaction(async (tx) => {
      await lockIdentity(tx, reference.userId);
      const current = await currentAtDatabaseTime(tx, reference);
      if (!current) throw new AbortWorkout(failure("UNAUTHENTICATED"));
      if (!matchesRenderContext(context, current))
        throw new AbortWorkout(conflict("staleContext"));
      const result = await work(tx, current, trace);
      if (!result.ok) throw new AbortWorkout(result);
      return result;
    });
  } catch (error) {
    if (error instanceof AbortWorkout) return error.result;
    return workoutFailure(error, operation, trace.requestId);
  }
}
async function admit(
  tx: IdentityTransaction,
  actor: Actor,
  claims?: StartClaims | SaveClaims | LifecycleClaims,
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
    "workouts.start.issue",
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
    "workouts.start",
    async (tx, actor, trace) => {
      const claims = verifyStartTicket(input.data.ticket, actor);
      if (!claims)
        return failure("VALIDATION_FAILED", {
          fieldErrors: { invalidTicket: ["invalid"] },
        });
      trace.requestId = claims.requestId;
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
  return owned(
    db,
    reference,
    input.data.context,
    "workouts.resume",
    async (tx, actor) => {
      const session = await unfinishedWorkout(tx, actor.userId);
      const admission = await admit(tx, actor);
      return admission.ok ? success(session) : admission;
    },
  );
}

/** Uncached, identity-serialized read; parent lock keeps multi-query projections consistent. */
export async function readWorkout(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<WorkoutDetail>> {
  const input = workoutReadInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned(
    db,
    reference,
    input.data.context,
    "workouts.read",
    async (tx, actor) => {
      const session = await ownedWorkout(
        tx,
        actor.userId,
        input.data.sessionId,
      );
      if (!session) return failure("NOT_FOUND");
      if (session.state !== "IN_PROGRESS") return conflict("terminalSession");
      const detail = await workoutDetail(tx, actor.userId, session.id);
      const admission = await admit(tx, actor);
      if (!admission.ok) return admission;
      return detail ? success(detail) : failure("NOT_FOUND");
    },
  );
}

/** Owner-scoped all-state session read for active editor and terminal read-only views. */
export async function readWorkoutView(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<WorkoutView>> {
  const input = workoutReadInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned(
    db,
    reference,
    input.data.context,
    "workouts.read",
    async (tx, actor) => {
      const session = await ownedWorkout(
        tx,
        actor.userId,
        input.data.sessionId,
      );
      if (!session) return failure("NOT_FOUND");
      const view = await workoutView(tx, actor.userId, session.id);
      const admission = await admit(tx, actor);
      if (!admission.ok) return admission;
      return view ? success(view) : failure("NOT_FOUND");
    },
  );
}
export async function activeWorkout(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<WorkoutDetail | null>> {
  const input = resumeInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned(
    db,
    reference,
    input.data.context,
    "workouts.active",
    async (tx, actor) => {
      const session = await unfinishedWorkout(tx, actor.userId);
      const detail = session
        ? await workoutDetail(tx, actor.userId, session.id)
        : null;
      if (session && !detail) return failure("DEPENDENCY_UNAVAILABLE");
      const admission = await admit(tx, actor);
      return admission.ok ? success(detail) : admission;
    },
  );
}

/** Owner-scoped chronological workout history with microsecond keyset pagination. */
export async function readWorkoutHistory(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<WorkoutHistoryPage>> {
  const input = workoutHistoryInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  const cursor =
    input.data.cursor !== undefined
      ? decodeWorkoutHistoryCursor(input.data.cursor)
      : null;
  if (input.data.cursor !== undefined && cursor === null)
    return failure("VALIDATION_FAILED");
  return owned<WorkoutHistoryPage>(
    db,
    reference,
    input.data.context,
    "workouts.history",
    async (tx, actor, trace) => {
      const page = await workoutHistory(
        tx,
        actor.userId,
        cursor,
        WORKOUT_HISTORY_PAGE_SIZE,
      );
      const active = await activeWorkoutSummary(tx, actor.userId);
      const admission = await admit(tx, actor);
      if (!admission.ok) return admission;
      logSecurity({
        requestId: trace.requestId,
        operation: "workouts.history",
        status: "ok",
      });
      return success({
        items: page.items,
        nextCursor: page.nextCursor,
        activeWorkout: active,
      });
    },
  );
}
export async function issueWorkoutSave(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<{ ticket: string }>> {
  const input = saveTicketInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned(
    db,
    reference,
    input.data.context,
    "workouts.save.issue",
    async (tx, actor) => {
      const session = await ownedWorkout(
        tx,
        actor.userId,
        input.data.sessionId,
      );
      if (!session) return failure("NOT_FOUND");
      if (session.state !== "IN_PROGRESS") return conflict("terminalSession");
      if (session.version !== input.data.sessionVersion)
        return conflict("staleVersion");
      const slots = await exerciseObservations(
        tx,
        actor.userId,
        session.id,
        input.data.plannedEntryId,
      );
      if (!slots.length) return failure("NOT_FOUND");
      const admission = await admit(tx, actor);
      if (!admission.ok) return admission;
      const issuedAt = admission.data.getTime();
      return success({
        ticket: signSaveTicket({
          protocol: 1,
          key: "auth-v1",
          operation: "SAVE",
          requestId: randomUUID(),
          sessionId: session.id,
          ...ticketBindings(actor),
          plannedEntryId: input.data.plannedEntryId,
          sessionVersion: session.version,
          issuedAt,
          expiresAt: issuedAt + maximumTicketMs,
        }),
      });
    },
  );
}

export async function saveWorkoutExercise(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<SaveWorkoutResult>> {
  const input = saveWorkoutInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned<SaveWorkoutResult>(
    db,
    reference,
    input.data.context,
    "workouts.save",
    async (tx, actor, trace) => {
      const claims = verifySaveTicket(input.data.ticket, actor);
      if (!claims)
        return failure("VALIDATION_FAILED", {
          fieldErrors: { invalidTicket: ["invalid"] },
        });
      trace.requestId = claims.requestId;
      const session = await ownedWorkout(tx, actor.userId, claims.sessionId);
      if (!session) return failure("NOT_FOUND");
      const admission = await admit(tx, actor, claims);
      if (!admission.ok) return admission;
      const digest = saveRequestDigest(claims, input.data.sets);
      const receipt = await startReceipt(tx, actor.userId, claims.requestId);
      if (receipt) {
        if (
          receipt.requestDigest !== digest ||
          receipt.operation !== "SAVE" ||
          receipt.outcome !== "APPLIED" ||
          receipt.targetSessionId !== claims.sessionId ||
          receipt.liveSessionId !== claims.sessionId
        )
          return conflict("requestKeyReused");
        if (receipt.resultVersion === null)
          return failure("DEPENDENCY_UNAVAILABLE");
        const finalAdmission = await admit(tx, actor, claims);
        return finalAdmission.ok
          ? success({
              session,
              resultVersion: receipt.resultVersion,
              replayed: true,
            })
          : finalAdmission;
      }
      if (session.state !== "IN_PROGRESS") return conflict("terminalSession");
      if (session.version !== claims.sessionVersion)
        return conflict("staleVersion");
      const slots = await exerciseObservations(
        tx,
        actor.userId,
        session.id,
        claims.plannedEntryId,
      );
      const sets = input.data.sets;
      if (!slots.length) return failure("NOT_FOUND");
      if (
        sets.length !== slots.length ||
        sets.some(
          (set, i) =>
            set.setOrdinal !== slots[i]!.setOrdinal ||
            !validObservation(set, slots[i]!.tracking),
        )
      )
        return failure("VALIDATION_FAILED");
      const changed = sets.some(
        (set, i) =>
          JSON.stringify(canonicalObservation(set)) !==
          JSON.stringify(canonicalObservation(slots[i]!)),
      );
      if (changed && session.version === 2147483647)
        return conflict("versionExhausted");
      const beforeWrite = await admit(tx, actor, claims);
      if (!beforeWrite.ok) return beforeWrite;
      if (
        changed &&
        (await replaceExerciseObservations(tx, actor.userId, claims, sets)) !==
          sets.length
      )
        return failure("DEPENDENCY_UNAVAILABLE");
      const finalAdmission = await admit(tx, actor, claims);
      if (!finalAdmission.ok) return finalAdmission;
      const current = await ownedWorkout(tx, actor.userId, session.id);
      if (!current || current.version !== session.version + (changed ? 1 : 0))
        return failure("DEPENDENCY_UNAVAILABLE");
      await insertSaveReceipt(
        tx,
        actor.userId,
        claims,
        digest,
        current.version,
      );
      return success({
        session: current,
        resultVersion: current.version,
        replayed: false,
      });
    },
  );
}

function lifecycleOperation(
  operation: LifecycleOperation,
  issuing = false,
): WorkoutOperation {
  switch (operation) {
    case "COMPLETE":
      return issuing ? "workouts.complete.issue" : "workouts.complete";
    case "CANCEL":
      return issuing ? "workouts.cancel.issue" : "workouts.cancel";
    case "DELETE":
      return issuing ? "workouts.delete.issue" : "workouts.delete";
  }
}
async function readyToComplete(
  tx: IdentityTransaction,
  owner: string,
  id: string,
  acknowledged: boolean,
) {
  const readiness = await completionReadiness(tx, owner, id);
  if (readiness.pending) return conflict("unresolvedSets");
  if (!readiness.completed) return conflict("noCompletedSets");
  if (readiness.skipped && !acknowledged)
    return conflict("skippedAcknowledgementRequired");
  return success(null);
}

/** Only fixed trusted wrappers choose operations. Confirmation binds issuance and execution. */
async function issueLifecycle(
  db: Database,
  reference: Actor | null,
  raw: unknown,
  operation: LifecycleOperation,
): Promise<Result<{ ticket: string }>> {
  const input = (
    operation === "COMPLETE" ? completeTicketInput : confirmedTicketInput
  ).safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned(
    db,
    reference,
    input.data.context,
    lifecycleOperation(operation, true),
    async (tx, actor) => {
      // Delete follows identity -> owner state -> parent, including at issuance.
      const generation =
        operation === "DELETE"
          ? await ownerGeneration(tx, actor.userId)
          : undefined;
      const session = await ownedWorkout(
        tx,
        actor.userId,
        input.data.sessionId,
      );
      if (!session) return failure("NOT_FOUND");
      if (session.version !== input.data.sessionVersion)
        return conflict("staleVersion");
      if (operation === "DELETE") {
        if (session.state === "IN_PROGRESS") return conflict("activeSession");
        if (generation === "9223372036854775807")
          return conflict("generationExhausted");
      } else {
        if (session.state !== "IN_PROGRESS") return conflict("terminalSession");
        if (session.version === 2147483647) return conflict("versionExhausted");
      }
      const acknowledged =
        "skippedSetsAcknowledged" in input.data &&
        input.data.skippedSetsAcknowledged;
      if (operation === "COMPLETE") {
        const ready = await readyToComplete(
          tx,
          actor.userId,
          session.id,
          acknowledged,
        );
        if (!ready.ok) return ready;
      }
      const admission = await admit(tx, actor);
      if (!admission.ok) return admission;
      const issuedAt = admission.data.getTime();
      const common = {
        protocol: 1 as const,
        key: "auth-v1" as const,
        requestId: randomUUID(),
        sessionId: session.id,
        ...ticketBindings(actor),
        sessionVersion: session.version,
        issuedAt,
        expiresAt: issuedAt + maximumTicketMs,
      };
      const claims: LifecycleClaims =
        operation === "COMPLETE"
          ? { ...common, operation, skippedSetsAcknowledged: acknowledged }
          : { ...common, operation, confirmed: true };
      return success({ ticket: signLifecycleTicket(claims) });
    },
  );
}
export async function issueWorkoutComplete(
  db: Database,
  actor: Actor | null,
  raw: unknown,
) {
  return issueLifecycle(db, actor, raw, "COMPLETE");
}
export async function issueWorkoutCancel(
  db: Database,
  actor: Actor | null,
  raw: unknown,
) {
  return issueLifecycle(db, actor, raw, "CANCEL");
}
export async function issueWorkoutDelete(
  db: Database,
  actor: Actor | null,
  raw: unknown,
) {
  return issueLifecycle(db, actor, raw, "DELETE");
}

async function transitionWorkout(
  db: Database,
  reference: Actor | null,
  raw: unknown,
  operation: "COMPLETE" | "CANCEL",
): Promise<Result<TerminalWorkoutResult>> {
  const input = (
    operation === "COMPLETE" ? completeWorkoutInput : confirmedWorkoutInput
  ).safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned<TerminalWorkoutResult>(
    db,
    reference,
    input.data.context,
    lifecycleOperation(operation),
    async (tx, actor, trace) => {
      const claims = verifyLifecycleTicket(input.data.ticket, actor, operation);
      if (!claims || claims.operation === "DELETE")
        return failure("VALIDATION_FAILED", {
          fieldErrors: { invalidTicket: ["invalid"] },
        });
      trace.requestId = claims.requestId;
      const session = await ownedWorkout(tx, actor.userId, claims.sessionId);
      if (!session) return failure("NOT_FOUND");
      const admission = await admit(tx, actor, claims);
      if (!admission.ok) return admission;
      const evidence =
        "skippedSetsAcknowledged" in input.data
          ? input.data.skippedSetsAcknowledged
          : input.data.confirmed;
      const digest = lifecycleRequestDigest(claims, evidence);
      const receipt = await startReceipt(tx, actor.userId, claims.requestId);
      if (receipt) {
        if (
          receipt.requestDigest !== digest ||
          receipt.operation !== operation ||
          receipt.outcome !== "APPLIED" ||
          receipt.targetSessionId !== claims.sessionId ||
          receipt.liveSessionId !== claims.sessionId
        )
          return conflict("requestKeyReused");
        if (receipt.resultVersion === null)
          return failure("DEPENDENCY_UNAVAILABLE");
        const finalAdmission = await admit(tx, actor, claims);
        return finalAdmission.ok
          ? success({
              session,
              resultVersion: receipt.resultVersion,
              replayed: true,
            })
          : finalAdmission;
      }
      if (
        claims.operation === "COMPLETE" &&
        evidence !== claims.skippedSetsAcknowledged
      )
        return conflict("confirmationMismatch");
      if (session.state !== "IN_PROGRESS") return conflict("terminalSession");
      if (session.version !== claims.sessionVersion)
        return conflict("staleVersion");
      if (session.version === 2147483647) return conflict("versionExhausted");
      if (claims.operation === "COMPLETE") {
        const ready = await readyToComplete(
          tx,
          actor.userId,
          session.id,
          claims.skippedSetsAcknowledged,
        );
        if (!ready.ok) return ready;
      }
      const beforeWrite = await admit(tx, actor, claims);
      if (!beforeWrite.ok) return beforeWrite;
      const changed = await terminalTransition(tx, actor.userId, claims);
      if (changed.length !== 1 || changed[0]!.version !== session.version + 1)
        return failure("DEPENDENCY_UNAVAILABLE");
      const finalAdmission = await admit(tx, actor, claims);
      if (!finalAdmission.ok) return finalAdmission;
      await insertLifecycleReceipt(tx, actor.userId, claims, digest);
      const afterReceipt = await admit(tx, actor, claims);
      return afterReceipt.ok
        ? success({
            session: changed[0]!,
            resultVersion: changed[0]!.version,
            replayed: false,
          })
        : afterReceipt;
    },
  );
}
export async function completeWorkout(
  db: Database,
  actor: Actor | null,
  raw: unknown,
) {
  return transitionWorkout(db, actor, raw, "COMPLETE");
}
export async function cancelWorkout(
  db: Database,
  actor: Actor | null,
  raw: unknown,
) {
  return transitionWorkout(db, actor, raw, "CANCEL");
}

export async function deleteWorkout(
  db: Database,
  reference: Actor | null,
  raw: unknown,
): Promise<Result<DeleteWorkoutResult>> {
  const input = confirmedWorkoutInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  return owned<DeleteWorkoutResult>(
    db,
    reference,
    input.data.context,
    "workouts.delete",
    async (tx, actor, trace) => {
      const claims = verifyLifecycleTicket(input.data.ticket, actor, "DELETE");
      if (!claims || claims.operation !== "DELETE")
        return failure("VALIDATION_FAILED", {
          fieldErrors: { invalidTicket: ["invalid"] },
        });
      trace.requestId = claims.requestId;
      const generation = await ownerGeneration(tx, actor.userId);
      const session = await ownedWorkout(tx, actor.userId, claims.sessionId);
      const admission = await admit(tx, actor, claims);
      if (!admission.ok) return admission;
      const digest = lifecycleRequestDigest(claims, input.data.confirmed);
      const receipt = await startReceipt(tx, actor.userId, claims.requestId);
      if (receipt) {
        if (
          receipt.requestDigest !== digest ||
          receipt.operation !== "DELETE" ||
          receipt.outcome !== "DELETED" ||
          receipt.targetSessionId !== claims.sessionId ||
          receipt.liveSessionId !== null
        )
          return conflict("requestKeyReused");
        if (session) return failure("DEPENDENCY_UNAVAILABLE");
        const finalAdmission = await admit(tx, actor, claims);
        return finalAdmission.ok
          ? success({ deleted: true, replayed: true })
          : finalAdmission;
      }
      if (!session) return failure("NOT_FOUND");
      if (session.state === "IN_PROGRESS") return conflict("activeSession");
      if (session.version !== claims.sessionVersion)
        return conflict("staleVersion");
      if (generation === "9223372036854775807")
        return conflict("generationExhausted");
      const beforeWrite = await admit(tx, actor, claims);
      if (!beforeWrite.ok) return beforeWrite;
      await insertLifecycleReceipt(
        tx,
        actor.userId,
        claims,
        digest,
        generation,
      );
      if ((await deleteWorkoutAggregate(tx, actor.userId, claims)).length !== 1)
        return failure("DEPENDENCY_UNAVAILABLE");
      if (
        BigInt(await ownerGeneration(tx, actor.userId)) !==
        BigInt(generation) + 1n
      )
        return failure("DEPENDENCY_UNAVAILABLE");
      const finalAdmission = await admit(tx, actor, claims);
      return finalAdmission.ok
        ? success({ deleted: true, replayed: false })
        : finalAdmission;
    },
  );
}
