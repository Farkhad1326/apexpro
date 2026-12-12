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
import {
  encodeWorkoutHistoryCursor,
  type ActiveWorkoutSummary,
  type WorkoutDetail,
  type WorkoutHistoryCursor,
  type WorkoutHistoryItem,
  type WorkoutView,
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

type HistoryRow = {
  id: string;
  state: "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  started_at_us: string;
  ended_at_us: string | null;
  program_title: string;
  day_name: string;
  day_name_az: string;
  completed_sets_count: number;
  skipped_sets_count: number;
  pending_sets_count: number;
  total_sets_count: number;
};

type ActiveSummaryRow = {
  id: string;
  version: number;
  state: "IN_PROGRESS";
  started_at_us: string;
  program_title: string;
  day_name: string;
  day_name_az: string;
  completed_sets_count: number;
  skipped_sets_count: number;
  pending_sets_count: number;
  total_sets_count: number;
};

/**
 * Owner-scoped keyset-paginated workout history leveraging
 * workout_owner_history_idx (owner_id, started_at DESC, id DESC).
 * Exact UTC microsecond projection prevents JS Date sub-millisecond tie loss.
 */
export async function workoutHistory(
  tx: IdentityTransaction,
  owner: string,
  cursor: WorkoutHistoryCursor | null,
  limit: number,
): Promise<{
  items: ReadonlyArray<WorkoutHistoryItem>;
  nextCursor: string | null;
}> {
  const fetchLimit = limit + 1;
  const cursorPredicate = cursor
    ? sql`AND (ws.started_at, ws.id) < (${cursor.startedAtUs}::timestamptz, ${cursor.id}::uuid)`
    : sql``;
  const result = await tx.execute<HistoryRow>(sql`
    WITH page AS (
      SELECT
        ws.id,
        ws.state,
        to_char(ws.started_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS started_at_us,
        CASE
          WHEN ws.ended_at IS NULL THEN NULL
          ELSE to_char(ws.ended_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
        END AS ended_at_us,
        pr.title AS program_title,
        pd.name AS day_name,
        pd.name_az AS day_name_az,
        ws.started_at
      FROM public.workout_session ws
      INNER JOIN public.program_revision pr
        ON pr.id = ws.revision_id AND pr.program_id = ws.program_id
      INNER JOIN public.program_day pd
        ON pd.revision_id = ws.revision_id AND pd.id = ws.day_id
      WHERE ws.owner_id = ${owner}::uuid
        AND ws.sets_initialized = true
        ${cursorPredicate}
      ORDER BY ws.started_at DESC, ws.id DESC
      LIMIT ${fetchLimit}
    )
    SELECT
      p.id,
      p.state,
      p.started_at_us,
      p.ended_at_us,
      p.program_title,
      p.day_name,
      p.day_name_az,
      COALESCE(counts.completed_sets_count, 0)::integer AS completed_sets_count,
      COALESCE(counts.skipped_sets_count, 0)::integer AS skipped_sets_count,
      COALESCE(counts.pending_sets_count, 0)::integer AS pending_sets_count,
      COALESCE(counts.total_sets_count, 0)::integer AS total_sets_count
    FROM page p
    LEFT JOIN LATERAL (
      SELECT
        count(*) FILTER (WHERE wss.status = 'COMPLETED')::integer AS completed_sets_count,
        count(*) FILTER (WHERE wss.status = 'SKIPPED')::integer AS skipped_sets_count,
        count(*) FILTER (WHERE wss.status = 'PENDING')::integer AS pending_sets_count,
        count(*)::integer AS total_sets_count
      FROM public.workout_session_set wss
      WHERE wss.owner_id = ${owner}::uuid AND wss.session_id = p.id
    ) counts ON true
    ORDER BY p.started_at DESC, p.id DESC
  `);
  const hasMore = result.rows.length > limit;
  const pageRows = hasMore ? result.rows.slice(0, limit) : result.rows;
  const items: WorkoutHistoryItem[] = pageRows.map((row) => ({
    id: row.id,
    state: row.state,
    startedAt: row.started_at_us,
    endedAt: row.ended_at_us,
    programTitle: row.program_title,
    dayName: row.day_name,
    dayNameAz: row.day_name_az,
    completedSetsCount: Number(row.completed_sets_count),
    skippedSetsCount: Number(row.skipped_sets_count),
    pendingSetsCount: Number(row.pending_sets_count),
    totalSetsCount: Number(row.total_sets_count),
  }));
  const lastRow = hasMore ? pageRows[pageRows.length - 1] : undefined;
  const nextCursor = lastRow
    ? encodeWorkoutHistoryCursor({
        startedAtUs: lastRow.started_at_us,
        id: lastRow.id,
      })
    : null;
  return { items, nextCursor };
}

/** Owner-scoped active unfinished workout summary using workout_one_unfinished. */
export async function activeWorkoutSummary(
  tx: IdentityTransaction,
  owner: string,
): Promise<ActiveWorkoutSummary | null> {
  const result = await tx.execute<ActiveSummaryRow>(sql`
    SELECT
      ws.id,
      ws.version,
      ws.state,
      to_char(ws.started_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS started_at_us,
      pr.title AS program_title,
      pd.name AS day_name,
      pd.name_az AS day_name_az,
      COALESCE(counts.completed_sets_count, 0)::integer AS completed_sets_count,
      COALESCE(counts.skipped_sets_count, 0)::integer AS skipped_sets_count,
      COALESCE(counts.pending_sets_count, 0)::integer AS pending_sets_count,
      COALESCE(counts.total_sets_count, 0)::integer AS total_sets_count
    FROM public.workout_session ws
    INNER JOIN public.program_revision pr
      ON pr.id = ws.revision_id AND pr.program_id = ws.program_id
    INNER JOIN public.program_day pd
      ON pd.revision_id = ws.revision_id AND pd.id = ws.day_id
    LEFT JOIN LATERAL (
      SELECT
        count(*) FILTER (WHERE wss.status = 'COMPLETED')::integer AS completed_sets_count,
        count(*) FILTER (WHERE wss.status = 'SKIPPED')::integer AS skipped_sets_count,
        count(*) FILTER (WHERE wss.status = 'PENDING')::integer AS pending_sets_count,
        count(*)::integer AS total_sets_count
      FROM public.workout_session_set wss
      WHERE wss.owner_id = ${owner}::uuid AND wss.session_id = ws.id
    ) counts ON true
    WHERE ws.owner_id = ${owner}::uuid
      AND ws.state = 'IN_PROGRESS'
      AND ws.sets_initialized = true
    LIMIT 1
  `);
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    version: Number(row.version),
    state: "IN_PROGRESS",
    startedAt: row.started_at_us,
    programTitle: row.program_title,
    dayName: row.day_name,
    dayNameAz: row.day_name_az,
    completedSetsCount: Number(row.completed_sets_count),
    skippedSetsCount: Number(row.skipped_sets_count),
    pendingSetsCount: Number(row.pending_sets_count),
    totalSetsCount: Number(row.total_sets_count),
  };
}
