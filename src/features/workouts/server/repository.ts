import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { IdentityTransaction } from "@/db/client";
import {
  trainingProgram,
  programRevision,
  programDay,
  plannedExercise,
} from "@/db/schema/programs";
import { exercise } from "@/db/schema/exercises";
import { workoutMutationReceipt, workoutSession } from "@/db/schema/workouts";
import { complete } from "@/features/programs/domain/contracts";
import { failure, success } from "@/lib/result";
import type { StartClaims } from "@/features/workouts/server/tickets";

export async function databaseNow(tx: IdentityTransaction): Promise<Date> {
  // Raw execute has no timestamp column decoder; use an explicit epoch transport.
  const result = await tx.execute<{ milliseconds: string }>(
    sql`SELECT floor(extract(epoch FROM clock_timestamp()) * 1000)::text AS milliseconds`,
  );
  return new Date(Number(result.rows[0]!.milliseconds));
}
export async function ownerGeneration(tx: IdentityTransaction, owner: string) {
  const result = await tx.execute<{ generation: string }>(
    sql`SELECT public.workout_initialize_owner(${owner}::uuid)::text AS generation`,
  );
  return result.rows[0]!.generation;
}
export async function unfinishedWorkout(
  tx: IdentityTransaction,
  owner: string,
) {
  const [row] = await tx
    .select({
      id: workoutSession.id,
      version: workoutSession.version,
      state: workoutSession.state,
    })
    .from(workoutSession)
    .where(
      and(
        eq(workoutSession.ownerId, owner),
        eq(workoutSession.state, "IN_PROGRESS"),
      ),
    )
    .for("update");
  return row ?? null;
}
export async function ownedWorkout(
  tx: IdentityTransaction,
  owner: string,
  id: string,
) {
  const [row] = await tx
    .select({
      id: workoutSession.id,
      version: workoutSession.version,
      state: workoutSession.state,
    })
    .from(workoutSession)
    .where(and(eq(workoutSession.ownerId, owner), eq(workoutSession.id, id)))
    .for("update");
  return row ?? null;
}
export async function startReceipt(
  tx: IdentityTransaction,
  owner: string,
  request: string,
) {
  const [row] = await tx
    .select()
    .from(workoutMutationReceipt)
    .where(
      and(
        eq(workoutMutationReceipt.ownerId, owner),
        eq(workoutMutationReceipt.requestId, request),
      ),
    );
  return row ?? null;
}

/** Identity/state are already locked. Mutable catalog rows lock in stable UUID order. */
export async function lockStartSource(
  tx: IdentityTransaction,
  owner: string,
  target: { programId: string; programVersion: number; dayId: string },
) {
  const [program] = await tx
    .select()
    .from(trainingProgram)
    .where(
      and(
        eq(trainingProgram.id, target.programId),
        eq(trainingProgram.ownerId, owner),
        eq(trainingProgram.kind, "personal"),
      ),
    )
    .for("update");
  if (!program) return failure("NOT_FOUND");
  if (program.version !== target.programVersion)
    return failure("CONFLICT", { fieldErrors: { staleProgram: ["conflict"] } });
  if (program.status !== "active")
    return failure("CONFLICT", {
      fieldErrors: { ineligibleProgram: ["conflict"] },
    });
  const [revision] = await tx
    .select({ id: programRevision.id })
    .from(programRevision)
    .where(
      and(
        eq(programRevision.programId, program.id),
        eq(programRevision.version, program.version),
        eq(programRevision.sealed, true),
      ),
    );
  if (!revision) return failure("NOT_FOUND");
  const [day] = await tx
    .select({ id: programDay.id })
    .from(programDay)
    .where(
      and(
        eq(programDay.revisionId, revision.id),
        eq(programDay.id, target.dayId),
      ),
    );
  if (!day) return failure("NOT_FOUND");
  const entries = await tx
    .select()
    .from(plannedExercise)
    .where(
      and(
        eq(plannedExercise.revisionId, revision.id),
        eq(plannedExercise.dayId, day.id),
      ),
    );
  if (
    !entries.length ||
    entries.length > 50 ||
    entries.some((entry) => !complete(entry, entry.tracking))
  )
    return failure("CONFLICT", {
      fieldErrors: { incompleteDay: ["conflict"] },
    });
  const exerciseIds = [...new Set(entries.map((entry) => entry.exerciseId))];
  const catalog = await tx
    .select({ id: exercise.id, status: exercise.status })
    .from(exercise)
    .where(inArray(exercise.id, exerciseIds))
    .orderBy(asc(exercise.id))
    .for("share");
  if (
    catalog.length !== exerciseIds.length ||
    catalog.some((entry) => entry.status !== "published")
  )
    return failure("CONFLICT", {
      fieldErrors: { sourceUnavailable: ["conflict"] },
    });
  return success({
    programId: program.id,
    revisionId: revision.id,
    dayId: day.id,
  });
}

export async function insertWorkout(
  tx: IdentityTransaction,
  owner: string,
  c: StartClaims,
) {
  await tx.insert(workoutSession).values({
    id: c.sessionId,
    ownerId: owner,
    programId: c.programId,
    revisionId: c.revisionId,
    dayId: c.dayId,
    startGeneration: BigInt(c.generation),
  });
  // Bounded by the sealed 50-entry/50-set source, independent of browser data.
  await tx.execute(sql`
    INSERT INTO public.workout_session_set
      (owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count)
    SELECT ${owner}::uuid,${c.sessionId}::uuid,pe.revision_id,pe.day_id,pe.id,n,pe.tracking,pe.sets
    FROM public.planned_exercise pe CROSS JOIN LATERAL generate_series(1,pe.sets) n
    WHERE pe.revision_id=${c.revisionId}::uuid AND pe.day_id=${c.dayId}::uuid
  `);
  await tx
    .update(workoutSession)
    .set({ setsInitialized: true })
    .where(
      and(
        eq(workoutSession.ownerId, owner),
        eq(workoutSession.id, c.sessionId),
      ),
    );
}
export async function insertStartReceipt(
  tx: IdentityTransaction,
  owner: string,
  c: StartClaims,
  digest: string,
) {
  await tx.insert(workoutMutationReceipt).values({
    ownerId: owner,
    requestId: c.requestId,
    operation: "START",
    targetSessionId: c.sessionId,
    liveSessionId: c.sessionId,
    requestDigest: digest,
    outcome: "APPLIED",
    resultVersion: 1,
    resultState: "IN_PROGRESS",
    generationAfter: BigInt(c.generation) + 1n,
    ticketIssuedAt: new Date(c.issuedAt),
    ticketExpiresAt: new Date(c.expiresAt),
    retainUntil: new Date(c.expiresAt),
  });
}
