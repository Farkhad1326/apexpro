import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  historicalMigrations,
  integrityFixture,
  type IntegrityFixture,
} from "./program-integrity-fixture";
import { requireFixtureActor, sessionFixtureClock } from "./session-fixture";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import {
  planInput,
  type StoredPlan,
  type Tracking,
} from "@/features/programs/domain/contracts";
import {
  WORKOUT_HISTORY_PAGE_SIZE,
  decodeWorkoutHistoryCursor,
  encodeWorkoutHistoryCursor,
} from "@/features/workouts/domain/contracts";
import type { ExerciseSet } from "@/features/workouts/domain/observations";
import {
  activeWorkoutSummary,
  workoutHistory,
  workoutView,
} from "@/features/workouts/server/repository";
import {
  cancelWorkout,
  completeWorkout,
  deleteWorkout,
  issueWorkoutCancel,
  issueWorkoutComplete,
  issueWorkoutDelete,
  issueWorkoutSave,
  issueWorkoutStart,
  readWorkout,
  readWorkoutHistory,
  readWorkoutView,
  saveWorkoutExercise,
  startWorkout,
} from "@/features/workouts/server/service";
import type { Actor } from "@/lib/identity";
import type { Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { renderContext } from "@/server/auth/render-context";

// Fixture-only key configuration; authentication and transactions use real PostgreSQL rows.
vi.mock("@/server/config/env", async (original) => {
  const actual = await original<typeof import("@/server/config/env")>();
  return {
    ...actual,
    backendEnvironment: () => ({
      ...actual.env,
      DATABASE_URL: actual.env.DATABASE_TEST_URL!,
      AUTH_SECRET: "isolated-workout-history-view-test-secret-32-chars",
    }),
  };
});

const microsecondIsoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) {
    throw new Error(`Unexpected failure result: ${JSON.stringify(result)}`);
  }
  return result.data;
}

const pendingSet = (setOrdinal: number): ExerciseSet => ({
  setOrdinal,
  status: "PENDING",
  reps: null,
  load: null,
  assistance: null,
  loadUnit: null,
  durationSeconds: null,
  distanceMeters: null,
});

const skippedSet = (setOrdinal: number): ExerciseSet => ({
  ...pendingSet(setOrdinal),
  status: "SKIPPED",
});

function stripUpdatedAt(
  sets: ReadonlyArray<ExerciseSet & { updatedAt: string }>,
): ExerciseSet[] {
  return sets.map(({ updatedAt, ...set }) => {
    expect(updatedAt).toMatch(/Z$/);
    return set;
  });
}

async function createForeignActor(
  fixture: IntegrityFixture,
  role: "USER" | "ADMIN" | "SUPERADMIN",
): Promise<Actor> {
  const userRow = (
    await fixture.pool.query<{ id: string }>(
      "INSERT INTO auth_user(name,email,email_verified) VALUES('Foreign history fixture',$1,true) RETURNING id",
      [`${randomUUID()}@example.com`],
    )
  ).rows[0];
  if (!userRow) throw new Error("Foreign user creation failed");
  if (role !== "USER") {
    await fixture.pool.query(
      "INSERT INTO user_role(user_id,role) VALUES($1,$2)",
      [userRow.id, role],
    );
  }
  const clock = sessionFixtureClock();
  const sessionRow = (
    await fixture.pool.query<{ id: string }>(
      "INSERT INTO auth_session(user_id,token,created_at,expires_at) VALUES($1,$2,$3,$4) RETURNING id",
      [userRow.id, randomUUID(), clock.createdAt, clock.expiresAt],
    )
  ).rows[0];
  if (!sessionRow) throw new Error("Foreign session creation failed");
  const reference = { userId: userRow.id, sessionId: sessionRow.id };
  const actor = requireFixtureActor(
    await resolveActor(fixture.db, async () => reference, clock.createdAt),
    reference,
  );
  expect(actor.userId).not.toBe(fixture.uid);
  expect(actor.roles).toContain(role);
  return actor;
}

function buildMultiTrackingPlan(
  fixture: IntegrityFixture,
  options: {
    title: string;
    dayName: string;
    dayNameAz: string;
    specs: ReadonlyArray<{ mode: Tracking; sets: number }>;
  },
): StoredPlan {
  const firstSpec = options.specs[0];
  if (!firstSpec) throw new Error("At least one exercise spec is required");
  const base = fixture.plan(firstSpec.mode);
  base.title = options.title;
  const day = base.days[0]!;
  day.name = options.dayName;
  day.nameAz = options.dayNameAz;
  day.exercises[0]!.prescription.sets = firstSpec.sets;
  for (const spec of options.specs.slice(1)) {
    const template = fixture.plan(spec.mode);
    const sourceEntry = template.days[0]!.exercises[0]!;
    sourceEntry.prescription.sets = spec.sets;
    day.exercises.push(sourceEntry);
    base.snapshots[sourceEntry.id] = structuredClone(
      template.snapshots[sourceEntry.id]!,
    );
    base.availability[sourceEntry.id] = true;
  }
  return base;
}

async function createActivatedProgram(
  fixture: IntegrityFixture,
  actor: Actor,
  plan: StoredPlan,
) {
  const saved = unwrap(
    await saveProgram(fixture.db, actor, null, planInput(plan)),
  );
  const activated = unwrap(
    await transitionProgram(fixture.db, actor, saved, "activate"),
  );
  const revisionRow = (
    await fixture.pool.query<{ id: string }>(
      "SELECT id FROM program_revision WHERE program_id=$1 AND version=$2",
      [activated.id, activated.version],
    )
  ).rows[0];
  if (!revisionRow) throw new Error("Activated program revision missing");
  return {
    program: activated,
    revisionId: revisionRow.id,
    plan,
    day: plan.days[0]!,
  };
}

async function startOwnedSession(
  fixture: IntegrityFixture,
  actor: Actor,
  source: Awaited<ReturnType<typeof createActivatedProgram>>,
) {
  const context = renderContext(actor);
  const issued = unwrap(
    await issueWorkoutStart(fixture.db, actor, {
      context,
      programId: source.program.id,
      programVersion: source.program.version,
      dayId: source.day.id,
    }),
  );
  if (issued.kind !== "ticket") {
    throw new Error("Expected start ticket, received resume target");
  }
  const started = unwrap(
    await startWorkout(fixture.db, actor, {
      context,
      ticket: issued.ticket,
    }),
  );
  if (started.kind !== "started") {
    throw new Error("Expected started session, received resume target");
  }
  return {
    context,
    sessionId: started.session.id,
    version: started.session.version,
  };
}

async function saveExerciseSets(
  fixture: IntegrityFixture,
  actor: Actor,
  context: string,
  sessionId: string,
  sessionVersion: number,
  plannedEntryId: string,
  sets: ReadonlyArray<ExerciseSet>,
): Promise<number> {
  const issued = unwrap(
    await issueWorkoutSave(fixture.db, actor, {
      context,
      sessionId,
      sessionVersion,
      plannedEntryId,
    }),
  );
  const saved = unwrap(
    await saveWorkoutExercise(fixture.db, actor, {
      context,
      ticket: issued.ticket,
      sets,
    }),
  );
  return saved.session.version;
}

async function completeOwnedSession(
  fixture: IntegrityFixture,
  actor: Actor,
  context: string,
  sessionId: string,
  sessionVersion: number,
  skippedSetsAcknowledged: boolean,
): Promise<number> {
  const issued = unwrap(
    await issueWorkoutComplete(fixture.db, actor, {
      context,
      sessionId,
      sessionVersion,
      skippedSetsAcknowledged,
    }),
  );
  const completed = unwrap(
    await completeWorkout(fixture.db, actor, {
      context,
      ticket: issued.ticket,
      skippedSetsAcknowledged,
    }),
  );
  return completed.session.version;
}

async function cancelOwnedSession(
  fixture: IntegrityFixture,
  actor: Actor,
  context: string,
  sessionId: string,
  sessionVersion: number,
): Promise<number> {
  const issued = unwrap(
    await issueWorkoutCancel(fixture.db, actor, {
      context,
      sessionId,
      sessionVersion,
      confirmed: true,
    }),
  );
  const cancelled = unwrap(
    await cancelWorkout(fixture.db, actor, {
      context,
      ticket: issued.ticket,
      confirmed: true,
    }),
  );
  return cancelled.session.version;
}

async function deleteOwnedSession(
  fixture: IntegrityFixture,
  actor: Actor,
  context: string,
  sessionId: string,
  sessionVersion: number,
): Promise<void> {
  const issued = unwrap(
    await issueWorkoutDelete(fixture.db, actor, {
      context,
      sessionId,
      sessionVersion,
      confirmed: true,
    }),
  );
  const deleted = unwrap(
    await deleteWorkout(fixture.db, actor, {
      context,
      ticket: issued.ticket,
      confirmed: true,
    }),
  );
  expect(deleted).toEqual({ deleted: true, replayed: false });
}

async function disposeAllWorkouts(fixture: IntegrityFixture): Promise<void> {
  const client = await fixture.pool.connect();
  try {
    await client.query("BEGIN");
    const rows = (
      await client.query<{ id: string; state: string; owner_id: string }>(
        "SELECT id,state,owner_id FROM workout_session ORDER BY id",
      )
    ).rows;
    for (const row of rows) {
      await client.query("SELECT workout_initialize_owner($1)", [row.owner_id]);
      if (row.state === "IN_PROGRESS") {
        await client.query(
          "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
          [row.id],
        );
      }
      await client.query(
        "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,retain_until) SELECT owner_id,$2,'DELETE',$1,$3,'DELETED',start_generation+1,clock_timestamp()-interval '1 second',clock_timestamp()+interval '1 hour',clock_timestamp()+interval '1 day' FROM workout_owner_state WHERE owner_id=$4",
        [row.id, randomUUID(), "d".repeat(64), row.owner_id],
      );
      await client.query("DELETE FROM workout_session WHERE id=$1", [row.id]);
    }
    await client.query("COMMIT");
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
  await fixture.pool.query(
    "UPDATE auth_user SET status='ACTIVE',email_verified=true WHERE id=$1",
    [fixture.uid],
  );
  const clock = sessionFixtureClock();
  await fixture.pool.query(
    "INSERT INTO auth_session(id,user_id,token,created_at,expires_at,mfa_verified_at) VALUES($1,$2,$3,$4,$5,$4) ON CONFLICT(id) DO UPDATE SET expires_at=excluded.expires_at,created_at=excluded.created_at",
    [
      fixture.actor.sessionId,
      fixture.uid,
      randomUUID(),
      clock.createdAt,
      clock.expiresAt,
    ],
  );
}

describe("Stage 6 PostgreSQL integration: readWorkoutView & readWorkoutHistory", () => {
  let f: IntegrityFixture;

  beforeAll(async () => {
    f = await integrityFixture();
  });

  afterAll(async () => {
    await f?.close();
  });

  afterEach(async () => {
    await disposeAllWorkouts(f);
  });

  it("readWorkoutView returns IN_PROGRESS, COMPLETED, and CANCELLED sessions with frozen snapshots and exact decimal/zero metrics while legacy readWorkout rejects terminal states", async () => {
    const planV1 = buildMultiTrackingPlan(f, {
      title: "Frozen Strength Block v1",
      dayName: "Upper Power Day",
      dayNameAz: "Yuxarı Güc Günü",
      specs: [
        { mode: "load_reps", sets: 3 },
        { mode: "assisted_reps", sets: 2 },
        { mode: "distance_duration", sets: 2 },
      ],
    });
    const sourceV1 = await createActivatedProgram(f, f.actor, planV1);
    const loadEntry = sourceV1.day.exercises[0]!;
    const assistedEntry = sourceV1.day.exercises[1]!;
    const distanceEntry = sourceV1.day.exercises[2]!;
    const frozenExerciseNames = sourceV1.day.exercises.map(
      (entry) => sourceV1.plan.snapshots[entry.id]!.names,
    );

    const session1 = await startOwnedSession(f, f.actor, sourceV1);
    let version1 = session1.version;

    const loadSetsInitial: ExerciseSet[] = [
      {
        ...pendingSet(1),
        status: "COMPLETED",
        reps: 0,
        load: "123.456789",
        loadUnit: "kg",
      },
      skippedSet(2),
      pendingSet(3),
    ];
    version1 = await saveExerciseSets(
      f,
      f.actor,
      session1.context,
      session1.sessionId,
      version1,
      loadEntry.id,
      loadSetsInitial,
    );

    const assistedSetsInitial: ExerciseSet[] = [
      {
        ...pendingSet(1),
        status: "COMPLETED",
        reps: 0,
        assistance: "0.000001",
        loadUnit: "lb",
      },
      pendingSet(2),
    ];
    version1 = await saveExerciseSets(
      f,
      f.actor,
      session1.context,
      session1.sessionId,
      version1,
      assistedEntry.id,
      assistedSetsInitial,
    );

    const distanceSetsFinal: ExerciseSet[] = [
      {
        ...pendingSet(1),
        status: "COMPLETED",
        distanceMeters: "0",
        durationSeconds: 1,
      },
      skippedSet(2),
    ];
    version1 = await saveExerciseSets(
      f,
      f.actor,
      session1.context,
      session1.sessionId,
      version1,
      distanceEntry.id,
      distanceSetsFinal,
    );

    // 1) IN_PROGRESS read via readWorkoutView and legacy readWorkout
    const inProgressView = unwrap(
      await readWorkoutView(f.db, f.actor, {
        context: session1.context,
        sessionId: session1.sessionId,
      }),
    );
    expect(inProgressView).toMatchObject({
      id: session1.sessionId,
      version: version1,
      state: "IN_PROGRESS",
      programId: sourceV1.program.id,
      revisionId: sourceV1.revisionId,
      dayId: sourceV1.day.id,
      title: "Frozen Strength Block v1",
      dayName: "Upper Power Day",
      dayNameAz: "Yuxarı Güc Günü",
      endedAt: null,
      skippedSetsAcknowledged: false,
    });
    expect(inProgressView.exercises.map((e) => e.names)).toEqual(
      frozenExerciseNames,
    );
    expect(stripUpdatedAt(inProgressView.exercises[0]!.sets)).toEqual(
      loadSetsInitial,
    );
    expect(stripUpdatedAt(inProgressView.exercises[1]!.sets)).toEqual(
      assistedSetsInitial,
    );
    expect(stripUpdatedAt(inProgressView.exercises[2]!.sets)).toEqual(
      distanceSetsFinal,
    );

    const legacyActive = await readWorkout(f.db, f.actor, {
      context: session1.context,
      sessionId: session1.sessionId,
    });
    expect(legacyActive.ok).toBe(true);

    // 2) Resolve remaining pending sets (including explicit zero load) and COMPLETE with skipped acknowledgement
    const loadSetsFinal: ExerciseSet[] = [
      loadSetsInitial[0]!,
      skippedSet(2),
      {
        ...pendingSet(3),
        status: "COMPLETED",
        reps: 8,
        load: "0",
        loadUnit: "lb",
      },
    ];
    version1 = await saveExerciseSets(
      f,
      f.actor,
      session1.context,
      session1.sessionId,
      version1,
      loadEntry.id,
      loadSetsFinal,
    );

    const assistedSetsFinal: ExerciseSet[] = [
      assistedSetsInitial[0]!,
      skippedSet(2),
    ];
    version1 = await saveExerciseSets(
      f,
      f.actor,
      session1.context,
      session1.sessionId,
      version1,
      assistedEntry.id,
      assistedSetsFinal,
    );

    version1 = await completeOwnedSession(
      f,
      f.actor,
      session1.context,
      session1.sessionId,
      version1,
      true,
    );

    // Mutate the personal program into v2 with renamed title and day names to verify frozen snapshots
    const planV2 = structuredClone(planV1);
    planV2.title = "Mutated Program Title v2";
    planV2.days[0]!.name = "Mutated Day v2";
    planV2.days[0]!.nameAz = "Dəyişdirilmiş Gün v2";
    const savedV2 = unwrap(
      await saveProgram(f.db, f.actor, sourceV1.program, planInput(planV2)),
    );
    const activatedV2 = unwrap(
      await transitionProgram(f.db, f.actor, savedV2, "activate"),
    );

    const completedView = unwrap(
      await readWorkoutView(f.db, f.actor, {
        context: session1.context,
        sessionId: session1.sessionId,
      }),
    );
    expect(completedView).toMatchObject({
      id: session1.sessionId,
      version: version1,
      state: "COMPLETED",
      programId: sourceV1.program.id,
      revisionId: sourceV1.revisionId,
      title: "Frozen Strength Block v1",
      dayName: "Upper Power Day",
      dayNameAz: "Yuxarı Güc Günü",
      skippedSetsAcknowledged: true,
    });
    expect(completedView.endedAt).not.toBeNull();
    expect(Date.parse(completedView.endedAt!)).toBeGreaterThanOrEqual(
      Date.parse(completedView.startedAt),
    );
    expect(completedView.exercises.map((e) => e.names)).toEqual(
      frozenExerciseNames,
    );
    expect(stripUpdatedAt(completedView.exercises[0]!.sets)).toEqual(
      loadSetsFinal,
    );
    expect(stripUpdatedAt(completedView.exercises[1]!.sets)).toEqual(
      assistedSetsFinal,
    );
    expect(stripUpdatedAt(completedView.exercises[2]!.sets)).toEqual(
      distanceSetsFinal,
    );

    // Legacy readWorkout MUST continue rejecting COMPLETED with CONFLICT / terminalSession
    expect(
      await readWorkout(f.db, f.actor, {
        context: session1.context,
        sessionId: session1.sessionId,
      }),
    ).toEqual({
      ok: false,
      error: {
        code: "CONFLICT",
        fieldErrors: { terminalSession: ["conflict"] },
      },
    });

    // 3) Start session 2 from v2, record one explicit-zero set, and CANCEL
    const revisionV2Row = (
      await f.pool.query<{ id: string }>(
        "SELECT id FROM program_revision WHERE program_id=$1 AND version=$2",
        [activatedV2.id, activatedV2.version],
      )
    ).rows[0];
    if (!revisionV2Row) throw new Error("Revision v2 missing");
    const session2 = await startOwnedSession(f, f.actor, {
      program: activatedV2,
      revisionId: revisionV2Row.id,
      plan: planV2,
      day: planV2.days[0]!,
    });
    const cancelledLoadSets: ExerciseSet[] = [
      {
        ...pendingSet(1),
        status: "COMPLETED",
        reps: 0,
        load: "0.5",
        loadUnit: "kg",
      },
      pendingSet(2),
      pendingSet(3),
    ];
    let version2 = await saveExerciseSets(
      f,
      f.actor,
      session2.context,
      session2.sessionId,
      session2.version,
      loadEntry.id,
      cancelledLoadSets,
    );
    version2 = await cancelOwnedSession(
      f,
      f.actor,
      session2.context,
      session2.sessionId,
      version2,
    );

    const cancelledView = unwrap(
      await readWorkoutView(f.db, f.actor, {
        context: session2.context,
        sessionId: session2.sessionId,
      }),
    );
    expect(cancelledView).toMatchObject({
      id: session2.sessionId,
      version: version2,
      state: "CANCELLED",
      title: "Mutated Program Title v2",
      dayName: "Mutated Day v2",
      dayNameAz: "Dəyişdirilmiş Gün v2",
      skippedSetsAcknowledged: false,
    });
    expect(cancelledView.endedAt).not.toBeNull();
    expect(stripUpdatedAt(cancelledView.exercises[0]!.sets)).toEqual(
      cancelledLoadSets,
    );

    // Legacy readWorkout MUST continue rejecting CANCELLED with CONFLICT / terminalSession
    expect(
      await readWorkout(f.db, f.actor, {
        context: session2.context,
        sessionId: session2.sessionId,
      }),
    ).toEqual({
      ok: false,
      error: {
        code: "CONFLICT",
        fieldErrors: { terminalSession: ["conflict"] },
      },
    });
  });

  it("readWorkoutView returns uniform NOT_FOUND for missing, foreign user, ADMIN/SUPERADMIN staff, deleted, and in-tx uninitialized sessions", async () => {
    const source = await createActivatedProgram(
      f,
      f.actor,
      buildMultiTrackingPlan(f, {
        title: "Isolation Check Plan",
        dayName: "Isolation Day",
        dayNameAz: "İzolyasiya Günü",
        specs: [{ mode: "reps", sets: 2 }],
      }),
    );
    const terminalSession = await startOwnedSession(f, f.actor, source);
    const terminalVersion = await cancelOwnedSession(
      f,
      f.actor,
      terminalSession.context,
      terminalSession.sessionId,
      terminalSession.version,
    );
    const activeSession = await startOwnedSession(f, f.actor, source);
    const ownerContext = activeSession.context;
    const expectedNotFound = { ok: false, error: { code: "NOT_FOUND" } };

    // Anonymous and stale context guards
    expect(
      await readWorkoutView(f.db, null, {
        context: ownerContext,
        sessionId: activeSession.sessionId,
      }),
    ).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    expect(
      await readWorkoutView(f.db, f.actor, {
        context: "0".repeat(64),
        sessionId: activeSession.sessionId,
      }),
    ).toEqual({
      ok: false,
      error: { code: "CONFLICT", fieldErrors: { staleContext: ["conflict"] } },
    });

    // Nonexistent UUID
    expect(
      await readWorkoutView(f.db, f.actor, {
        context: ownerContext,
        sessionId: randomUUID(),
      }),
    ).toEqual(expectedNotFound);

    // Another USER, ADMIN, and SUPERADMIN must receive uniform NOT_FOUND on both active and terminal sessions
    for (const role of ["USER", "ADMIN", "SUPERADMIN"] as const) {
      const other = await createForeignActor(f, role);
      const otherContext = renderContext(other);
      expect(
        await readWorkoutView(f.db, other, {
          context: otherContext,
          sessionId: activeSession.sessionId,
        }),
      ).toEqual(expectedNotFound);
      expect(
        await readWorkoutView(f.db, other, {
          context: otherContext,
          sessionId: terminalSession.sessionId,
        }),
      ).toEqual(expectedNotFound);
      expect(
        await readWorkoutView(f.db, other, {
          context: otherContext,
          sessionId: randomUUID(),
        }),
      ).toEqual(expectedNotFound);
    }

    // Deleted workout returns uniform NOT_FOUND
    await deleteOwnedSession(
      f,
      f.actor,
      terminalSession.context,
      terminalSession.sessionId,
      terminalVersion,
    );
    expect(
      await readWorkoutView(f.db, f.actor, {
        context: ownerContext,
        sessionId: terminalSession.sessionId,
      }),
    ).toEqual(expectedNotFound);

    // Cancel active session so we can also verify in-transaction sets_initialized = false under active 0017 triggers
    await cancelOwnedSession(
      f,
      f.actor,
      activeSession.context,
      activeSession.sessionId,
      activeSession.version,
    );

    const rollbackSentinel = new Error("ROLLBACK_UNINITIALIZED_PROBE");
    await expect(
      f.db.transaction(async (tx) => {
        const genRow = (
          await tx.execute<{ g: string }>(
            sql`SELECT public.workout_initialize_owner(${f.uid}::uuid)::text AS g`,
          )
        ).rows[0];
        const uninitializedId = randomUUID();
        await tx.execute(
          sql`INSERT INTO public.workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES(${uninitializedId}::uuid,${f.uid}::uuid,${source.program.id}::uuid,${source.revisionId}::uuid,${source.day.id}::uuid,${genRow!.g}::bigint)`,
        );
        expect(await workoutView(tx, f.uid, uninitializedId)).toBeNull();
        const history = await workoutHistory(tx, f.uid, null, 20);
        expect(history.items.map((item) => item.id)).not.toContain(
          uninitializedId,
        );
        expect(await activeWorkoutSummary(tx, f.uid)).toBeNull();
        throw rollbackSentinel;
      }),
    ).rejects.toBe(rollbackSentinel);
  });

  it("readWorkoutHistory enforces owner/staff isolation, accurate LATERAL set counts, activeWorkout transitions, and immediate removal on delete", async () => {
    const ownerSource = await createActivatedProgram(
      f,
      f.actor,
      buildMultiTrackingPlan(f, {
        title: "History Aggregation Plan",
        dayName: "Full Body Day",
        dayNameAz: "Tam Bədən Günü",
        specs: [
          { mode: "reps", sets: 3 },
          { mode: "duration", sets: 2 },
        ],
      }),
    );
    const entry1 = ownerSource.day.exercises[0]!;
    const entry2 = ownerSource.day.exercises[1]!;
    const ownerContext = renderContext(f.actor);

    // Provision another user's workout to prove cross-owner isolation
    const otherUser = await createForeignActor(f, "USER");
    const otherSource = await createActivatedProgram(
      f,
      otherUser,
      buildMultiTrackingPlan(f, {
        title: "Other Owner Secret Program",
        dayName: "Private Day",
        dayNameAz: "Şəxsi Gün",
        specs: [{ mode: "reps", sets: 2 }],
      }),
    );
    const otherSession = await startOwnedSession(f, otherUser, otherSource);

    // Session A: COMPLETED with skipped sets (3 completed, 2 skipped, 0 pending, 5 total)
    const sessionA = await startOwnedSession(f, f.actor, ownerSource);
    let versionA = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionA.sessionId,
      sessionA.version,
      entry1.id,
      [
        { ...pendingSet(1), status: "COMPLETED", reps: 10 },
        skippedSet(2),
        { ...pendingSet(3), status: "COMPLETED", reps: 0 },
      ],
    );
    versionA = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionA.sessionId,
      versionA,
      entry2.id,
      [
        { ...pendingSet(1), status: "COMPLETED", durationSeconds: 45 },
        skippedSet(2),
      ],
    );
    versionA = await completeOwnedSession(
      f,
      f.actor,
      ownerContext,
      sessionA.sessionId,
      versionA,
      true,
    );

    // Session B: CANCELLED with mixed sets (1 completed, 1 skipped, 3 pending, 5 total)
    const sessionB = await startOwnedSession(f, f.actor, ownerSource);
    const versionB = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionB.sessionId,
      sessionB.version,
      entry1.id,
      [
        { ...pendingSet(1), status: "COMPLETED", reps: 6 },
        skippedSet(2),
        pendingSet(3),
      ],
    );
    await cancelOwnedSession(
      f,
      f.actor,
      ownerContext,
      sessionB.sessionId,
      versionB,
    );

    // Session C: IN_PROGRESS with partial progress (1 completed, 1 skipped, 3 pending, 5 total)
    const sessionC = await startOwnedSession(f, f.actor, ownerSource);
    let versionC = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionC.sessionId,
      sessionC.version,
      entry1.id,
      [
        { ...pendingSet(1), status: "COMPLETED", reps: 12 },
        pendingSet(2),
        pendingSet(3),
      ],
    );
    versionC = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionC.sessionId,
      versionC,
      entry2.id,
      [skippedSet(1), pendingSet(2)],
    );

    // Read owner history: sees [C, B, A], excludes otherUser's session, exact LATERAL counts & activeWorkout
    const pageWithActive = unwrap(
      await readWorkoutHistory(f.db, f.actor, { context: ownerContext }),
    );
    expect(pageWithActive.nextCursor).toBeNull();
    expect(pageWithActive.items.map((item) => item.id)).toEqual([
      sessionC.sessionId,
      sessionB.sessionId,
      sessionA.sessionId,
    ]);
    expect(pageWithActive.items[0]).toMatchObject({
      id: sessionC.sessionId,
      state: "IN_PROGRESS",
      endedAt: null,
      programTitle: "History Aggregation Plan",
      dayName: "Full Body Day",
      dayNameAz: "Tam Bədən Günü",
      completedSetsCount: 1,
      skippedSetsCount: 1,
      pendingSetsCount: 3,
      totalSetsCount: 5,
    });
    expect(pageWithActive.items[0]!.startedAt).toMatch(microsecondIsoPattern);

    expect(pageWithActive.items[1]).toMatchObject({
      id: sessionB.sessionId,
      state: "CANCELLED",
      programTitle: "History Aggregation Plan",
      dayName: "Full Body Day",
      dayNameAz: "Tam Bədən Günü",
      completedSetsCount: 1,
      skippedSetsCount: 1,
      pendingSetsCount: 3,
      totalSetsCount: 5,
    });
    expect(pageWithActive.items[1]!.endedAt).toMatch(microsecondIsoPattern);

    expect(pageWithActive.items[2]).toMatchObject({
      id: sessionA.sessionId,
      state: "COMPLETED",
      programTitle: "History Aggregation Plan",
      dayName: "Full Body Day",
      dayNameAz: "Tam Bədən Günü",
      completedSetsCount: 3,
      skippedSetsCount: 2,
      pendingSetsCount: 0,
      totalSetsCount: 5,
    });
    expect(pageWithActive.items[2]!.endedAt).toMatch(microsecondIsoPattern);

    expect(pageWithActive.activeWorkout).toEqual({
      id: sessionC.sessionId,
      version: versionC,
      state: "IN_PROGRESS",
      startedAt: pageWithActive.items[0]!.startedAt,
      programTitle: "History Aggregation Plan",
      dayName: "Full Body Day",
      dayNameAz: "Tam Bədən Günü",
      completedSetsCount: 1,
      skippedSetsCount: 1,
      pendingSetsCount: 3,
      totalSetsCount: 5,
    });

    // Staff roles (ADMIN, SUPERADMIN) with no personal sessions must see empty history & null activeWorkout
    for (const role of ["ADMIN", "SUPERADMIN"] as const) {
      const staff = await createForeignActor(f, role);
      const staffHistory = unwrap(
        await readWorkoutHistory(f.db, staff, {
          context: renderContext(staff),
        }),
      );
      expect(staffHistory).toEqual({
        items: [],
        nextCursor: null,
        activeWorkout: null,
      });
    }

    // Other user sees strictly their own 1 session and activeWorkout
    const otherHistory = unwrap(
      await readWorkoutHistory(f.db, otherUser, {
        context: otherSession.context,
      }),
    );
    expect(otherHistory.items.map((item) => item.id)).toEqual([
      otherSession.sessionId,
    ]);
    expect(otherHistory.activeWorkout?.id).toBe(otherSession.sessionId);

    // Completing Session C immediately clears activeWorkout while updating C's set counts
    versionC = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionC.sessionId,
      versionC,
      entry1.id,
      [
        { ...pendingSet(1), status: "COMPLETED", reps: 12 },
        { ...pendingSet(2), status: "COMPLETED", reps: 10 },
        { ...pendingSet(3), status: "COMPLETED", reps: 8 },
      ],
    );
    versionC = await saveExerciseSets(
      f,
      f.actor,
      ownerContext,
      sessionC.sessionId,
      versionC,
      entry2.id,
      [
        skippedSet(1),
        { ...pendingSet(2), status: "COMPLETED", durationSeconds: 60 },
      ],
    );
    versionC = await completeOwnedSession(
      f,
      f.actor,
      ownerContext,
      sessionC.sessionId,
      versionC,
      true,
    );

    const afterComplete = unwrap(
      await readWorkoutHistory(f.db, f.actor, { context: ownerContext }),
    );
    expect(afterComplete.activeWorkout).toBeNull();
    expect(afterComplete.items[0]).toMatchObject({
      id: sessionC.sessionId,
      state: "COMPLETED",
      completedSetsCount: 4,
      skippedSetsCount: 1,
      pendingSetsCount: 0,
      totalSetsCount: 5,
    });

    // Starting Session D populates activeWorkout; cancelling clears activeWorkout; deleting removes D immediately
    const sessionD = await startOwnedSession(f, f.actor, ownerSource);
    const withD = unwrap(
      await readWorkoutHistory(f.db, f.actor, { context: ownerContext }),
    );
    expect(withD.activeWorkout?.id).toBe(sessionD.sessionId);
    expect(withD.items.map((item) => item.id)).toEqual([
      sessionD.sessionId,
      sessionC.sessionId,
      sessionB.sessionId,
      sessionA.sessionId,
    ]);

    const versionD = await cancelOwnedSession(
      f,
      f.actor,
      ownerContext,
      sessionD.sessionId,
      sessionD.version,
    );
    const afterCancelD = unwrap(
      await readWorkoutHistory(f.db, f.actor, { context: ownerContext }),
    );
    expect(afterCancelD.activeWorkout).toBeNull();
    expect(afterCancelD.items[0]?.id).toBe(sessionD.sessionId);
    expect(afterCancelD.items[0]?.state).toBe("CANCELLED");

    await deleteOwnedSession(
      f,
      f.actor,
      ownerContext,
      sessionD.sessionId,
      versionD,
    );
    await deleteOwnedSession(
      f,
      f.actor,
      ownerContext,
      sessionA.sessionId,
      versionA,
    );
    const afterDelete = unwrap(
      await readWorkoutHistory(f.db, f.actor, { context: ownerContext }),
    );
    expect(afterDelete.activeWorkout).toBeNull();
    expect(afterDelete.items.map((item) => item.id)).toEqual([
      sessionC.sessionId,
      sessionB.sessionId,
    ]);
  });

  it("readWorkoutHistory rejects malformed/tampered/invalid-UUID cursors with VALIDATION_FAILED and confirms workout_owner_history_idx exists in pg_indexes", async () => {
    const context = renderContext(f.actor);
    const validId = randomUUID();

    // Auth & stale context guards
    expect(await readWorkoutHistory(f.db, null, { context })).toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(
      await readWorkoutHistory(f.db, f.actor, { context: "0".repeat(64) }),
    ).toEqual({
      ok: false,
      error: { code: "CONFLICT", fieldErrors: { staleContext: ["conflict"] } },
    });

    const invalidCursors = [
      "",
      "too-short",
      "contains!illegal!chars!!!",
      Buffer.from("not-valid-json-at-all", "utf8").toString("base64url"),
      Buffer.from(
        JSON.stringify({ s: "2026-12-01T10:00:00.123Z", i: validId }),
        "utf8",
      ).toString("base64url"),
      Buffer.from(
        JSON.stringify({ s: "2026-02-30T10:00:00.000000Z", i: validId }),
        "utf8",
      ).toString("base64url"),
      Buffer.from(
        JSON.stringify({
          s: "2026-12-01T10:00:00.000000Z",
          i: "not-a-valid-uuid",
        }),
        "utf8",
      ).toString("base64url"),
      Buffer.from(
        JSON.stringify({
          s: "2026-12-01T10:00:00.000000Z",
          i: validId,
          sql: "'; DROP TABLE workout_session; --",
        }),
        "utf8",
      ).toString("base64url"),
      Buffer.from(
        ` ${JSON.stringify({ s: "2026-12-01T10:00:00.000000Z", i: validId })} `,
        "utf8",
      ).toString("base64url"),
      // Tampered valid cursor (flipped characters breaking canonical JSON/UUID)
      `${encodeWorkoutHistoryCursor({
        startedAtUs: "2026-12-01T10:00:00.123456Z",
        id: validId,
      }).slice(0, -4)}AAAA`,
    ];

    for (const cursor of invalidCursors) {
      expect(
        await readWorkoutHistory(f.db, f.actor, { context, cursor }),
      ).toEqual({ ok: false, error: { code: "VALIDATION_FAILED" } });
    }

    // Verify workout_owner_history_idx exists on workout_session with (owner_id, started_at DESC, id DESC)
    const indexRows = (
      await f.pool.query<{ indexname: string; indexdef: string }>(
        "SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'workout_session' AND indexname = 'workout_owner_history_idx'",
      )
    ).rows;
    expect(indexRows).toHaveLength(1);
    expect(indexRows[0]!.indexdef).toContain("owner_id");
    expect(indexRows[0]!.indexdef).toContain("started_at DESC");
    expect(indexRows[0]!.indexdef).toContain("id DESC");
  });

  it("readWorkoutHistory paginates >20 sessions with exact microsecond and UUID tie-breaking across the page boundary under full 0017 guards", async () => {
    const old = historicalMigrations(16);
    const fixture = await integrityFixture(old.folder);
    try {
      const ownerSource = await createActivatedProgram(
        fixture,
        fixture.actor,
        buildMultiTrackingPlan(fixture, {
          title: "Microsecond Pagination Plan",
          dayName: "Keyset Day",
          dayNameAz: "Açar Günü",
          specs: [{ mode: "reps", sets: 2 }],
        }),
      );
      const otherSource = await createActivatedProgram(
        fixture,
        fixture.competingActor,
        buildMultiTrackingPlan(fixture, {
          title: "Competing Owner Plan",
          dayName: "Other Day",
          dayNameAz: "Başqa Gün",
          specs: [{ mode: "reps", sets: 2 }],
        }),
      );
      const entry = ownerSource.day.exercises[0]!;
      const otherEntry = otherSource.day.exercises[0]!;

      // Build 25 initialized sessions in exact expected (started_at DESC, id DESC) order.
      // Indices 18..22 sit inside the EXACT same millisecond (.123) and straddle the page 1 -> page 2 boundary (index 19 -> 20).
      type SeedSession = {
        id: string;
        startedAt: string;
        state: "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
      };
      const expected: SeedSession[] = [];
      for (let i = 0; i < 18; i++) {
        const minute = String(40 - i).padStart(2, "0");
        expected.push({
          id: randomUUID(),
          startedAt: `2026-12-01T12:${minute}:00.000000Z`,
          state:
            i === 0 ? "IN_PROGRESS" : i % 2 === 0 ? "COMPLETED" : "CANCELLED",
        });
      }
      // Critical microsecond + identical-microsecond UUID tie cluster straddling the page-20 boundary:
      // Index 18 (19th row, page 1): .123457Z
      // Index 19 (20th row, LAST of page 1): .123456Z
      // Index 20 (21st row, FIRST of page 2): .123455Z, higher UUID ffffffff-...
      // Index 21 (22nd row, page 2): .123455Z, IDENTICAL microsecond, lower UUID 11111111-...
      // Index 22 (23rd row, page 2): .123454Z
      expected.push(
        {
          id: "aaaaaaaa-0000-4000-8000-000000000001",
          startedAt: "2026-12-01T10:00:00.123457Z",
          state: "COMPLETED",
        },
        {
          id: "bbbbbbbb-0000-4000-8000-000000000002",
          startedAt: "2026-12-01T10:00:00.123456Z",
          state: "COMPLETED",
        },
        {
          id: "ffffffff-0000-4000-8000-000000000009",
          startedAt: "2026-12-01T10:00:00.123455Z",
          state: "CANCELLED",
        },
        {
          id: "11111111-0000-4000-8000-000000000001",
          startedAt: "2026-12-01T10:00:00.123455Z",
          state: "COMPLETED",
        },
        {
          id: "cccccccc-0000-4000-8000-000000000003",
          startedAt: "2026-12-01T10:00:00.123454Z",
          state: "CANCELLED",
        },
        {
          id: randomUUID(),
          startedAt: "2026-12-01T09:00:00.000000Z",
          state: "COMPLETED",
        },
        {
          id: randomUUID(),
          startedAt: "2026-12-01T08:00:00.000000Z",
          state: "CANCELLED",
        },
      );
      expect(expected).toHaveLength(25);

      // Seed valid initialized historical rows before 0017 guards (never disabling triggers).
      await fixture.pool.query(
        "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,$2)",
        [fixture.uid, expected.length],
      );
      for (const [index, session] of expected.entries()) {
        const endedAt =
          session.state === "IN_PROGRESS" ? null : session.startedAt;
        await fixture.pool.query(
          "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation,state,version,sets_initialized,started_at,updated_at,ended_at,skipped_sets_acknowledged) VALUES($1,$2,$3,$4,$5,$6,$7,1,true,$8::timestamptz,$8::timestamptz,$9::timestamptz,false)",
          [
            session.id,
            fixture.uid,
            ownerSource.program.id,
            ownerSource.revisionId,
            ownerSource.day.id,
            index,
            session.state,
            session.startedAt,
            endedAt,
          ],
        );
        for (const ordinal of [1, 2]) {
          const status =
            session.state === "COMPLETED" ? "COMPLETED" : "PENDING";
          await fixture.pool.query(
            "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count,status,reps) VALUES($1,$2,$3,$4,$5,$6,'reps',2,$7,$8)",
            [
              fixture.uid,
              session.id,
              ownerSource.revisionId,
              ownerSource.day.id,
              entry.id,
              ordinal,
              status,
              status === "COMPLETED" ? 5 : null,
            ],
          );
        }
      }

      // Also seed a competing owner's session at the exact same boundary microsecond to verify strict owner scoping
      await fixture.pool.query(
        "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,1)",
        [fixture.competingActor.userId],
      );
      const competingSessionId = randomUUID();
      await fixture.pool.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation,state,version,sets_initialized,started_at,updated_at,ended_at,skipped_sets_acknowledged) VALUES($1,$2,$3,$4,$5,0,'COMPLETED',1,true,'2026-12-01T10:00:00.123456Z'::timestamptz,'2026-12-01T10:00:00.123456Z'::timestamptz,'2026-12-01T10:00:00.123456Z'::timestamptz,false)",
        [
          competingSessionId,
          fixture.competingActor.userId,
          otherSource.program.id,
          otherSource.revisionId,
          otherSource.day.id,
        ],
      );
      for (const ordinal of [1, 2]) {
        await fixture.pool.query(
          "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count,status,reps) VALUES($1,$2,$3,$4,$5,$6,'reps',2,'COMPLETED',8)",
          [
            fixture.competingActor.userId,
            competingSessionId,
            otherSource.revisionId,
            otherSource.day.id,
            otherEntry.id,
            ordinal,
          ],
        );
      }

      // Upgrade cleanly to full 0017 integrity triggers (passes 0017's own pre-existing audit!)
      await migrate(fixture.db, { migrationsFolder: "./drizzle" });

      const context = renderContext(fixture.actor);
      const page1 = unwrap(
        await readWorkoutHistory(fixture.db, fixture.actor, { context }),
      );
      expect(page1.items).toHaveLength(WORKOUT_HISTORY_PAGE_SIZE);
      expect(page1.nextCursor).not.toBeNull();
      expect(page1.activeWorkout?.id).toBe(expected[0]!.id);
      expect(page1.items.map((item) => item.id)).toEqual(
        expected.slice(0, 20).map((row) => row.id),
      );
      expect(page1.items[19]!.startedAt).toBe("2026-12-01T10:00:00.123456Z");
      expect(decodeWorkoutHistoryCursor(page1.nextCursor!)).toEqual({
        startedAtUs: "2026-12-01T10:00:00.123456Z",
        id: "bbbbbbbb-0000-4000-8000-000000000002",
      });

      const page2 = unwrap(
        await readWorkoutHistory(fixture.db, fixture.actor, {
          context,
          cursor: page1.nextCursor!,
        }),
      );
      expect(page2.items).toHaveLength(5);
      expect(page2.nextCursor).toBeNull();
      expect(page2.items.map((item) => item.id)).toEqual(
        expected.slice(20).map((row) => row.id),
      );
      expect(page2.items.map((item) => item.startedAt)).toEqual([
        "2026-12-01T10:00:00.123455Z",
        "2026-12-01T10:00:00.123455Z",
        "2026-12-01T10:00:00.123454Z",
        "2026-12-01T09:00:00.000000Z",
        "2026-12-01T08:00:00.000000Z",
      ]);

      // Zero duplicates, zero missing rows, and zero cross-owner leakage across all pages
      const combinedIds = [
        ...page1.items.map((item) => item.id),
        ...page2.items.map((item) => item.id),
      ];
      expect(new Set(combinedIds).size).toBe(expected.length);
      expect(combinedIds).toEqual(expected.map((row) => row.id));
      expect(combinedIds).not.toContain(competingSessionId);

      // Direct keyset probe RIGHT BETWEEN the two identical-microsecond rows (.123455Z) differing only by UUID
      const exactTieCursor = encodeWorkoutHistoryCursor({
        startedAtUs: "2026-12-01T10:00:00.123455Z",
        id: "ffffffff-0000-4000-8000-000000000009",
      });
      const afterTie = unwrap(
        await readWorkoutHistory(fixture.db, fixture.actor, {
          context,
          cursor: exactTieCursor,
        }),
      );
      expect(afterTie.nextCursor).toBeNull();
      expect(afterTie.items.map((item) => item.id)).toEqual(
        expected.slice(21).map((row) => row.id),
      );
      expect(afterTie.items[0]).toMatchObject({
        id: "11111111-0000-4000-8000-000000000001",
        startedAt: "2026-12-01T10:00:00.123455Z",
      });
    } finally {
      await fixture.close();
      old.close();
    }
  });

  it("readWorkoutView and readWorkoutHistory exclude committed sets_initialized = false rows cleanly", async () => {
    const old = historicalMigrations(16);
    const fixture = await integrityFixture(old.folder);
    try {
      const source = await createActivatedProgram(
        fixture,
        fixture.actor,
        buildMultiTrackingPlan(fixture, {
          title: "Uninitialized Guard Plan",
          dayName: "Guard Day",
          dayNameAz: "Qoruma Günü",
          specs: [{ mode: "reps", sets: 2 }],
        }),
      );
      const entry = source.day.exercises[0]!;
      const initializedId = randomUUID();
      const uninitializedId = randomUUID();

      await fixture.pool.query(
        "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,2)",
        [fixture.uid],
      );
      // 1 initialized COMPLETED session
      await fixture.pool.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation,state,version,sets_initialized,started_at,updated_at,ended_at,skipped_sets_acknowledged) VALUES($1,$2,$3,$4,$5,0,'COMPLETED',1,true,'2026-12-01T10:00:00.000000Z'::timestamptz,'2026-12-01T10:00:00.000000Z'::timestamptz,'2026-12-01T10:00:00.000000Z'::timestamptz,false)",
        [
          initializedId,
          fixture.uid,
          source.program.id,
          source.revisionId,
          source.day.id,
        ],
      );
      for (const ordinal of [1, 2]) {
        await fixture.pool.query(
          "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count,status,reps) VALUES($1,$2,$3,$4,$5,$6,'reps',2,'COMPLETED',6)",
          [
            fixture.uid,
            initializedId,
            source.revisionId,
            source.day.id,
            entry.id,
            ordinal,
          ],
        );
      }
      // 1 uninitialized IN_PROGRESS row (sets_initialized = false)
      await fixture.pool.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation,state,version,sets_initialized,started_at,updated_at,ended_at,skipped_sets_acknowledged) VALUES($1,$2,$3,$4,$5,1,'IN_PROGRESS',1,false,'2026-12-01T11:00:00.000000Z'::timestamptz,'2026-12-01T11:00:00.000000Z'::timestamptz,NULL,false)",
        [
          uninitializedId,
          fixture.uid,
          source.program.id,
          source.revisionId,
          source.day.id,
        ],
      );

      const context = renderContext(fixture.actor);
      // Service readWorkoutView MUST return uniform NOT_FOUND for sets_initialized = false
      expect(
        await readWorkoutView(fixture.db, fixture.actor, {
          context,
          sessionId: uninitializedId,
        }),
      ).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      expect(
        (
          await readWorkoutView(fixture.db, fixture.actor, {
            context,
            sessionId: initializedId,
          })
        ).ok,
      ).toBe(true);

      // Service readWorkoutHistory MUST exclude sets_initialized = false from both items and activeWorkout
      const history = unwrap(
        await readWorkoutHistory(fixture.db, fixture.actor, { context }),
      );
      expect(history.items.map((item) => item.id)).toEqual([initializedId]);
      expect(history.activeWorkout).toBeNull();
    } finally {
      await fixture.close();
      old.close();
    }
  });
});
