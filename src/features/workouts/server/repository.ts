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
import {
  workoutMutationReceipt,
  workoutSession,
  workoutSessionSet,
} from "@/db/schema/workouts";
import { complete } from "@/features/programs/domain/contracts";
import { failure, success } from "@/lib/result";
import type {
  StartClaims,
  SaveClaims,
  LifecycleClaims,
} from "@/features/workouts/server/tickets";
import type {
  WorkoutDetail,
  WorkoutView,
} from "@/features/workouts/domain/contracts";
import {
  observationSchema,
  type ExerciseSet,
} from "@/features/workouts/domain/observations";

const observationColumns = {
  setOrdinal: workoutSessionSet.setOrdinal,
  status: workoutSessionSet.status,
  reps: workoutSessionSet.reps,
  load: workoutSessionSet.load,
  assistance: workoutSessionSet.assistance,
  loadUnit: workoutSessionSet.loadUnit,
  durationSeconds: workoutSessionSet.durationSeconds,
  distanceMeters: workoutSessionSet.distanceMeters,
};
const prescriptionColumns = {
  sets: plannedExercise.sets,
  repsMin: plannedExercise.repsMin,
  repsMax: plannedExercise.repsMax,
  durationSeconds: plannedExercise.durationSeconds,
  distanceMeters: plannedExercise.distanceMeters,
  load: plannedExercise.load,
  assistance: plannedExercise.assistance,
  loadUnit: plannedExercise.loadUnit,
  restSeconds: plannedExercise.restSeconds,
  targetRir: plannedExercise.targetRir,
};

/** Caller holds the owner-scoped parent lock; no private result is cached across requests. */
async function readSessionProjection(
  tx: IdentityTransaction,
  owner: string,
  id: string,
): Promise<WorkoutView | null> {
  const [header] = await tx
    .select({
      id: workoutSession.id,
      version: workoutSession.version,
      state: workoutSession.state,
      programId: workoutSession.programId,
      revisionId: workoutSession.revisionId,
      dayId: workoutSession.dayId,
      title: programRevision.title,
      dayName: programDay.name,
      dayNameAz: programDay.nameAz,
      startedAt: workoutSession.startedAt,
      updatedAt: workoutSession.updatedAt,
      endedAt: workoutSession.endedAt,
      skippedSetsAcknowledged: workoutSession.skippedSetsAcknowledged,
    })
    .from(workoutSession)
    .innerJoin(
      programRevision,
      and(
        eq(programRevision.id, workoutSession.revisionId),
        eq(programRevision.programId, workoutSession.programId),
      ),
    )
    .innerJoin(
      programDay,
      and(
        eq(programDay.revisionId, workoutSession.revisionId),
        eq(programDay.id, workoutSession.dayId),
      ),
    )
    .where(
      and(
        eq(workoutSession.ownerId, owner),
        eq(workoutSession.id, id),
        eq(workoutSession.setsInitialized, true),
      ),
    );
  if (!header) return null;
  const entries = await tx
    .select({
      plannedEntryId: plannedExercise.id,
      position: plannedExercise.position,
      exerciseId: plannedExercise.exerciseId,
      exerciseVersion: plannedExercise.exerciseVersion,
      names: plannedExercise.names,
      tracking: plannedExercise.tracking,
      planned: prescriptionColumns,
    })
    .from(plannedExercise)
    .innerJoin(
      workoutSession,
      and(
        eq(workoutSession.revisionId, plannedExercise.revisionId),
        eq(workoutSession.dayId, plannedExercise.dayId),
      ),
    )
    .where(and(eq(workoutSession.ownerId, owner), eq(workoutSession.id, id)))
    .orderBy(asc(plannedExercise.position))
    .limit(50);
  const slots = await tx
    .select({
      ...observationColumns,
      plannedEntryId: workoutSessionSet.plannedEntryId,
      updatedAt: workoutSessionSet.updatedAt,
    })
    .from(workoutSessionSet)
    .where(
      and(
        eq(workoutSessionSet.ownerId, owner),
        eq(workoutSessionSet.sessionId, id),
      ),
    )
    .orderBy(
      asc(workoutSessionSet.plannedEntryId),
      asc(workoutSessionSet.setOrdinal),
    )
    .limit(2500);
  const grouped = new Map<string, (ExerciseSet & { updatedAt: string })[]>();
  for (const {
    plannedEntryId,
    updatedAt,
    setOrdinal,
    ...observation
  } of slots) {
    const values = grouped.get(plannedEntryId) ?? [];
    values.push({
      setOrdinal,
      ...observationSchema.parse(observation),
      updatedAt: updatedAt.toISOString(),
    });
    grouped.set(plannedEntryId, values);
  }
  return {
    ...header,
    startedAt: header.startedAt.toISOString(),
    updatedAt: header.updatedAt.toISOString(),
    endedAt: header.endedAt ? header.endedAt.toISOString() : null,
    exercises: entries.map((entry) => ({
      ...entry,
      sets: grouped.get(entry.plannedEntryId) ?? [],
    })),
  };
}

export async function workoutDetail(
  tx: IdentityTransaction,
  owner: string,
  id: string,
): Promise<WorkoutDetail | null> {
  const view = await readSessionProjection(tx, owner, id);
  if (!view) return null;
  const { endedAt: _endedAt, skippedSetsAcknowledged: _ack, ...detail } = view;
  void _endedAt;
  void _ack;
  return detail;
}

export async function workoutView(
  tx: IdentityTransaction,
  owner: string,
  id: string,
): Promise<WorkoutView | null> {
  return readSessionProjection(tx, owner, id);
}

export async function exerciseObservations(
  tx: IdentityTransaction,
  owner: string,
  id: string,
  entry: string,
) {
  const rows = await tx
    .select({ ...observationColumns, tracking: workoutSessionSet.tracking })
    .from(workoutSessionSet)
    .where(
      and(
        eq(workoutSessionSet.ownerId, owner),
        eq(workoutSessionSet.sessionId, id),
        eq(workoutSessionSet.plannedEntryId, entry),
      ),
    )
    .orderBy(asc(workoutSessionSet.setOrdinal))
    .for("update");
  return rows.map(({ setOrdinal, tracking, ...observation }) => ({
    setOrdinal,
    tracking,
    ...observationSchema.parse(observation),
  }));
}

/** One bounded UPDATE statement => one trigger-owned parent version increment. */
export async function replaceExerciseObservations(
  tx: IdentityTransaction,
  owner: string,
  c: SaveClaims,
  sets: readonly ExerciseSet[],
) {
  const values = sql.join(
    sets.map(
      (s) =>
        sql`(${s.setOrdinal}::integer,${s.status}::text,${s.reps}::integer,${s.load}::numeric,${s.assistance}::numeric,${s.loadUnit}::text,${s.durationSeconds}::integer,${s.distanceMeters}::numeric)`,
    ),
    sql`, `,
  );
  const result = await tx.execute(sql`
    UPDATE public.workout_session_set AS s SET status=v.status,reps=v.reps,load=v.load,assistance=v.assistance,load_unit=v.load_unit,duration_seconds=v.duration_seconds,distance_meters=v.distance_meters
    FROM (VALUES ${values}) AS v(ordinal,status,reps,load,assistance,load_unit,duration_seconds,distance_meters)
    WHERE s.owner_id=${owner}::uuid AND s.session_id=${c.sessionId}::uuid AND s.planned_entry_id=${c.plannedEntryId}::uuid AND s.set_ordinal=v.ordinal
    RETURNING s.set_ordinal
  `);
  return result.rows.length;
}
export async function insertSaveReceipt(
  tx: IdentityTransaction,
  owner: string,
  c: SaveClaims,
  digest: string,
  version: number,
) {
  await tx.insert(workoutMutationReceipt).values({
    ownerId: owner,
    requestId: c.requestId,
    operation: "SAVE",
    targetSessionId: c.sessionId,
    liveSessionId: c.sessionId,
    requestDigest: digest,
    outcome: "APPLIED",
    resultVersion: version,
    resultState: "IN_PROGRESS",
    ticketIssuedAt: new Date(c.issuedAt),
    ticketExpiresAt: new Date(c.expiresAt),
    retainUntil: new Date(c.expiresAt),
  });
}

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

/** Parent is locked first. No row/slot rewrite is necessary to establish readiness. */
export async function completionReadiness(
  tx: IdentityTransaction,
  owner: string,
  id: string,
) {
  const result = await tx.execute<{
    pending: number;
    completed: number;
    skipped: number;
  }>(sql`
    SELECT count(*) FILTER (WHERE status='PENDING')::integer AS pending,
      count(*) FILTER (WHERE status='COMPLETED')::integer AS completed,
      count(*) FILTER (WHERE status='SKIPPED')::integer AS skipped
    FROM public.workout_session_set WHERE owner_id=${owner}::uuid AND session_id=${id}::uuid
  `);
  return result.rows[0]!;
}

/** Parent guard requires the explicit +1 and assigns update/end timestamps itself. */
export async function terminalTransition(
  tx: IdentityTransaction,
  owner: string,
  c: Exclude<LifecycleClaims, { operation: "DELETE" }>,
) {
  return tx
    .update(workoutSession)
    .set({
      state: c.operation === "COMPLETE" ? "COMPLETED" : "CANCELLED",
      version: c.sessionVersion + 1,
      skippedSetsAcknowledged:
        c.operation === "COMPLETE" && c.skippedSetsAcknowledged,
    })
    .where(
      and(
        eq(workoutSession.ownerId, owner),
        eq(workoutSession.id, c.sessionId),
        eq(workoutSession.state, "IN_PROGRESS"),
        eq(workoutSession.version, c.sessionVersion),
      ),
    )
    .returning({
      id: workoutSession.id,
      version: workoutSession.version,
      state: workoutSession.state,
    });
}

export async function insertLifecycleReceipt(
  tx: IdentityTransaction,
  owner: string,
  c: LifecycleClaims,
  digest: string,
  generation?: string,
) {
  await tx.insert(workoutMutationReceipt).values({
    ownerId: owner,
    requestId: c.requestId,
    operation: c.operation,
    targetSessionId: c.sessionId,
    requestDigest: digest,
    ...(c.operation === "DELETE"
      ? {
          outcome: "DELETED" as const,
          generationAfter: BigInt(generation!) + 1n,
        }
      : {
          outcome: "APPLIED" as const,
          liveSessionId: c.sessionId,
          resultVersion: c.sessionVersion + 1,
          resultState:
            c.operation === "COMPLETE"
              ? ("COMPLETED" as const)
              : ("CANCELLED" as const),
        }),
    ticketIssuedAt: new Date(c.issuedAt),
    ticketExpiresAt: new Date(c.expiresAt),
    // The installed receipt guard raises deletion retention to creation +24h.
    retainUntil: new Date(c.expiresAt),
  });
}

export async function deleteWorkoutAggregate(
  tx: IdentityTransaction,
  owner: string,
  c: Extract<LifecycleClaims, { operation: "DELETE" }>,
) {
  return tx
    .delete(workoutSession)
    .where(
      and(
        eq(workoutSession.ownerId, owner),
        eq(workoutSession.id, c.sessionId),
        eq(workoutSession.version, c.sessionVersion),
        inArray(workoutSession.state, ["COMPLETED", "CANCELLED"]),
      ),
    )
    .returning({ id: workoutSession.id });
}
