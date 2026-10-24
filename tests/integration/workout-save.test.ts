import { sessionFixtureClock, requireFixtureActor } from "./session-fixture";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  integrityFixture,
  type IntegrityFixture,
} from "./program-integrity-fixture";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { planInput, type Tracking } from "@/features/programs/domain/contracts";
import {
  activeWorkout,
  readWorkout,
  issueWorkoutStart,
  startWorkout,
  issueWorkoutSave,
  saveWorkoutExercise,
} from "@/features/workouts/server/service";
import { renderContext } from "@/server/auth/render-context";
import { resolveActor } from "@/server/auth/actor";
import {
  signSaveTicket,
  verifySaveTicket,
} from "@/features/workouts/server/tickets";
import type { ExerciseSet } from "@/features/workouts/domain/observations";
import { createDatabase } from "@/db/client";

vi.mock("@/server/config/env", async (original) => {
  const actual = await original<typeof import("@/server/config/env")>();
  return {
    ...actual,
    backendEnvironment: () => ({
      ...actual.env,
      DATABASE_URL: actual.env.DATABASE_TEST_URL!,
      AUTH_SECRET: "isolated-workout-save-integration-secret-32-characters",
    }),
  };
});
let f: IntegrityFixture;
beforeAll(async () => {
  f = await integrityFixture();
});
afterAll(async () => {
  await f?.close();
});
async function dispose() {
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const rows = (
      await c.query("SELECT id,state,owner_id FROM workout_session ORDER BY id")
    ).rows;
    for (const row of rows) {
      await c.query("SELECT workout_initialize_owner($1)", [row.owner_id]);
      if (row.state === "IN_PROGRESS")
        await c.query(
          "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
          [row.id],
        );
      await c.query(
        "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,retain_until) SELECT owner_id,$2,'DELETE',$1,$3,'DELETED',start_generation+1,clock_timestamp()-interval '1 second',clock_timestamp()+interval '1 hour',clock_timestamp()+interval '1 day' FROM workout_owner_state WHERE owner_id=$4",
        [row.id, randomUUID(), "d".repeat(64), row.owner_id],
      );
      await c.query("DELETE FROM workout_session WHERE id=$1", [row.id]);
    }
    await c.query("COMMIT");
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
  await f.pool.query(
    "UPDATE auth_user SET status='ACTIVE',email_verified=true WHERE id=$1",
    [f.uid],
  );
  const clock = sessionFixtureClock();
  await f.pool.query(
    "INSERT INTO auth_session(id,user_id,token,created_at,expires_at,mfa_verified_at) VALUES($1,$2,$3,$4,$5,$4) ON CONFLICT(id) DO UPDATE SET expires_at=excluded.expires_at,created_at=excluded.created_at",
    [f.actor.sessionId, f.uid, randomUUID(), clock.createdAt, clock.expiresAt],
  );
}
afterEach(dispose);
async function started(mode: Tracking = "reps", entries = 2, sets = 3) {
  const plan = f.plan(mode);
  const first = plan.days[0]!.exercises[0]!;
  first.prescription.sets = sets;
  for (let i = 1; i < entries; i++)
    plan.days[0]!.exercises.push({
      ...structuredClone(first),
      id: randomUUID(),
    });
  const saved = await saveProgram(f.db, f.actor, null, planInput(plan));
  if (!saved.ok) throw new Error("Source save failed");
  const activated = await transitionProgram(
    f.db,
    f.actor,
    saved.data,
    "activate",
  );
  if (!activated.ok) throw new Error("Activation failed");
  const context = renderContext(f.actor);
  const issued = await issueWorkoutStart(f.db, f.actor, {
    context,
    programId: activated.data.id,
    programVersion: activated.data.version,
    dayId: plan.days[0]!.id,
  });
  if (!issued.ok || issued.data.kind !== "ticket")
    throw new Error("Start issuance failed");
  const result = await startWorkout(f.db, f.actor, {
    context,
    ticket: issued.data.ticket,
  });
  if (!result.ok || result.data.kind !== "started")
    throw new Error("Start failed");
  return {
    context,
    sessionId: result.data.session.id,
    plan,
    program: activated.data,
    entry: first.id,
  };
}
type Started = Awaited<ReturnType<typeof started>>;
const pending = (setOrdinal: number): ExerciseSet => ({
  setOrdinal,
  status: "PENDING",
  reps: null,
  load: null,
  assistance: null,
  loadUnit: null,
  durationSeconds: null,
  distanceMeters: null,
});
function completed(mode: Tracking, ordinal: number): ExerciseSet {
  const value = { ...pending(ordinal), status: "COMPLETED" as const };
  if (mode === "reps") return { ...value, reps: 0 };
  if (mode === "load_reps")
    return { ...value, reps: 6, load: "123.456789", loadUnit: "kg" };
  if (mode === "assisted_reps")
    return { ...value, reps: 0, assistance: "0.000001", loadUnit: "lb" };
  if (mode === "duration") return { ...value, durationSeconds: 61 };
  return { ...value, distanceMeters: "0", durationSeconds: 1 };
}
async function ticket(s: Started, version = 1, entry = s.entry) {
  const result = await issueWorkoutSave(f.db, f.actor, {
    context: s.context,
    sessionId: s.sessionId,
    sessionVersion: version,
    plannedEntryId: entry,
  });
  if (!result.ok) throw new Error("Save issuance failed");
  return { context: s.context, ticket: result.data.ticket };
}
async function snapshot(s: Started) {
  return (
    await f.pool.query(
      "SELECT (SELECT row_to_json(w) FROM workout_session w WHERE id=$1) parent,(SELECT jsonb_agg(to_jsonb(s) ORDER BY planned_entry_id,set_ordinal) FROM workout_session_set s WHERE session_id=$1) slots,(SELECT jsonb_agg(to_jsonb(r) ORDER BY request_id) FROM workout_mutation_receipt r WHERE target_session_id=$1) receipts,(SELECT start_generation::text FROM workout_owner_state WHERE owner_id=$2) generation",
      [s.sessionId, f.uid],
    )
  ).rows[0];
}
async function blocked(holder: number, count = 1) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const rows = (
      await f.pool.query(
        "WITH RECURSIVE waiting(pid) AS (SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND $1=ANY(pg_blocking_pids(pid)) UNION SELECT a.pid FROM pg_stat_activity a JOIN waiting w ON w.pid=ANY(pg_blocking_pids(a.pid)) WHERE a.datname=current_database()) SELECT pid FROM waiting",
        [holder],
      )
    ).rows;
    if (rows.length >= count) return;
  }
  throw new Error("Expected PostgreSQL blocking not observed");
}
async function hold(
  c: PoolClient,
  table: "auth_user" | "workout_session",
  id: string,
) {
  await c.query("BEGIN");
  await c.query(`SELECT id FROM ${table} WHERE id=$1 FOR UPDATE`, [id]);
  return (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid as number;
}
async function foreignActor(role: "ADMIN" | "SUPERADMIN") {
  const userId = (
    await f.pool.query(
      "INSERT INTO auth_user(name,email,email_verified) VALUES('Foreign fixture',$1,true) RETURNING id",
      [`${randomUUID()}@example.com`],
    )
  ).rows[0].id;
  await f.pool.query("INSERT INTO user_role(user_id,role) VALUES($1,$2)", [
    userId,
    role,
  ]);
  const clock = sessionFixtureClock();
  const sessionId = (
    await f.pool.query(
      "INSERT INTO auth_session(user_id,token,created_at,expires_at) VALUES($1,$2,$3,$4) RETURNING id",
      [userId, randomUUID(), clock.createdAt, clock.expiresAt],
    )
  ).rows[0].id;
  const reference = { userId, sessionId };
  const actor = requireFixtureActor(
    await resolveActor(f.db, async () => reference, clock.createdAt),
    reference,
  );
  expect(actor.userId).not.toBe(f.uid);
  expect(actor.roles).toContain(role);
  return actor;
}

it("reads owner-only sealed context with exact source/slot ordering and no private infrastructure", async () => {
  const s = await started();
  const direct = await readWorkout(f.db, f.actor, {
    context: s.context,
    sessionId: s.sessionId,
  });
  expect(direct.ok).toBe(true);
  if (!direct.ok) throw new Error("Read failed");
  expect(direct.data).toMatchObject({
    id: s.sessionId,
    version: 1,
    state: "IN_PROGRESS",
    programId: s.program.id,
    title: s.plan.title,
    dayId: s.plan.days[0]!.id,
  });
  expect(direct.data.exercises.map((e) => e.plannedEntryId)).toEqual(
    s.plan.days[0]!.exercises.map((e) => e.id),
  );
  for (const e of direct.data.exercises) {
    expect(e.planned.sets).toBe(3);
    expect(
      e.sets.map(({ updatedAt, ...set }) => {
        expect(updatedAt).toMatch(/Z$/);
        return set;
      }),
    ).toEqual([pending(1), pending(2), pending(3)]);
  }
  expect(await activeWorkout(f.db, f.actor, { context: s.context })).toEqual(
    direct,
  );
  expect(Object.keys(direct.data).sort()).toEqual(
    [
      "id",
      "version",
      "state",
      "programId",
      "revisionId",
      "dayId",
      "title",
      "dayName",
      "dayNameAz",
      "startedAt",
      "updatedAt",
      "exercises",
    ].sort(),
  );
});
it("denies anonymous and stale-context reads and makes foreign/missing lookups equivalent even for staff", async () => {
  const s = await started();
  const input = { context: s.context, sessionId: s.sessionId };
  expect(await readWorkout(f.db, null, input)).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  expect(await activeWorkout(f.db, null, { context: s.context })).toMatchObject(
    { ok: false, error: { code: "UNAUTHENTICATED" } },
  );
  expect(
    (await readWorkout(f.db, f.actor, { ...input, context: "0".repeat(64) }))
      .ok,
  ).toBe(false);
  for (const role of ["ADMIN", "SUPERADMIN"] as const) {
    const actor = await foreignActor(role);
    const context = renderContext(actor);
    const foreign = await readWorkout(f.db, actor, {
      context,
      sessionId: s.sessionId,
    });
    expect(foreign).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(
      await readWorkout(f.db, actor, { context, sessionId: randomUUID() }),
    ).toEqual(foreign);
    expect(await activeWorkout(f.db, actor, { context })).toEqual({
      ok: true,
      data: null,
    });
  }
});

for (const mode of [
  "reps",
  "load_reps",
  "assisted_reps",
  "duration",
  "distance_duration",
] as const)
  it(`atomically saves/corrects ${mode}, preserves other exercises and reloads exact committed facts`, async () => {
    const s = await started(mode),
      t = await ticket(s),
      before = await snapshot(s);
    const sets = [
      completed(mode, 1),
      { ...pending(2), status: "SKIPPED" as const },
      pending(3),
    ];
    const result = await saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [sets[2], sets[0], sets[1]],
    });
    expect(result).toEqual({
      ok: true,
      data: {
        session: { id: s.sessionId, version: 2, state: "IN_PROGRESS" },
        resultVersion: 2,
        replayed: false,
      },
    });
    const after = await snapshot(s);
    expect(after.generation).toBe(before.generation);
    expect(
      after.slots.filter(
        (row: { planned_entry_id: string }) => row.planned_entry_id !== s.entry,
      ),
    ).toEqual(
      before.slots.filter(
        (row: { planned_entry_id: string }) => row.planned_entry_id !== s.entry,
      ),
    );
    const fresh = createDatabase(f.url);
    try {
      const detail = await readWorkout(fresh.db, f.actor, {
        context: s.context,
        sessionId: s.sessionId,
      });
      if (!detail.ok) throw new Error("Fresh read failed");
      expect(
        detail.data.exercises[0]!.sets.map(({ updatedAt, ...set }) => {
          expect(updatedAt).toMatch(/Z$/);
          return set;
        }),
      ).toEqual(sets);
      expect(
        detail.data.exercises[1]!.sets.map(({ updatedAt, ...set }) => {
          expect(updatedAt).toMatch(/Z$/);
          return set;
        }),
      ).toEqual([pending(1), pending(2), pending(3)]);
    } finally {
      await fresh.pool.end();
    }
    expect(await saveWorkoutExercise(f.db, f.actor, { ...t, sets })).toEqual({
      ...result,
      ...(result.ok ? { data: { ...result.data, replayed: true } } : {}),
    });
    expect(await snapshot(s)).toEqual(after);
    const corrected = [
      pending(1),
      completed(mode, 2),
      { ...pending(3), status: "SKIPPED" as const },
    ];
    expect(
      await saveWorkoutExercise(f.db, f.actor, {
        ...(await ticket(s, 2)),
        sets: corrected,
      }),
    ).toMatchObject({ ok: true, data: { resultVersion: 3 } });
    const newest = await snapshot(s);
    expect(await saveWorkoutExercise(f.db, f.actor, { ...t, sets })).toEqual({
      ok: true,
      data: {
        session: { id: s.sessionId, version: 3, state: "IN_PROGRESS" },
        resultVersion: 2,
        replayed: true,
      },
    });
    expect(await snapshot(s)).toEqual(newest);
    const resumed = await activeWorkout(f.db, f.actor, { context: s.context });
    expect(
      resumed.ok &&
        resumed.data?.exercises[0]?.sets.map(({ updatedAt, ...set }) => {
          expect(updatedAt).toMatch(/Z$/);
          return set;
        }),
    ).toEqual(corrected);
  });

it("records an exact no-op receipt without set writes, timestamps or version/generation changes", async () => {
  const s = await started(),
    t = await ticket(s),
    before = await snapshot(s);
  const input = { ...t, sets: [pending(1), pending(2), pending(3)] };
  expect(await saveWorkoutExercise(f.db, f.actor, input)).toMatchObject({
    ok: true,
    data: { resultVersion: 1, replayed: false, session: { version: 1 } },
  });
  const after = await snapshot(s);
  expect(after.parent).toEqual(before.parent);
  expect(after.slots).toEqual(before.slots);
  expect(after.generation).toBe(before.generation);
  expect(after.receipts).toHaveLength(before.receipts.length + 1);
  expect(await saveWorkoutExercise(f.db, f.actor, input)).toMatchObject({
    ok: true,
    data: { resultVersion: 1, replayed: true },
  });
  expect(await snapshot(s)).toEqual(after);
  expect(
    await saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [completed("reps", 1), pending(2), pending(3)],
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { requestKeyReused: ["conflict"] } },
  });
  expect(await snapshot(s)).toEqual(after);
});
it("normalizes exact decimals for no-op comparison and same-request digest equality", async () => {
  const s = await started("load_reps"),
    t = await ticket(s);
  const sets = [
    { ...completed("load_reps", 1), load: "001,230000" },
    pending(2),
    pending(3),
  ];
  expect((await saveWorkoutExercise(f.db, f.actor, { ...t, sets })).ok).toBe(
    true,
  );
  const before = await snapshot(s);
  expect(
    await saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [{ ...sets[0], load: "1.23" }, sets[1], sets[2]],
    }),
  ).toMatchObject({ ok: true, data: { replayed: true } });
  expect(await snapshot(s)).toEqual(before);
  expect(
    await saveWorkoutExercise(f.db, f.actor, { ...(await ticket(s, 2)), sets }),
  ).toMatchObject({ ok: true, data: { resultVersion: 2 } });
  const after = await snapshot(s);
  expect(after.parent).toEqual(before.parent);
  expect(after.slots).toEqual(before.slots);
});
it("rejects missing/duplicate/foreign ordinals, wrong mode, payload authority and changed-payload replay", async () => {
  const s = await started(),
    t = await ticket(s),
    before = await snapshot(s);
  for (const sets of [
    [completed("reps", 1)],
    [completed("reps", 1), pending(2), pending(4)],
    [completed("reps", 1), pending(1), pending(3)],
    [completed("duration", 1), pending(2), pending(3)],
    [{ ...pending(1), reps: 0 }, pending(2), pending(3)],
    [{ ...completed("reps", 1), tracking: "reps" }, pending(2), pending(3)],
  ])
    expect(
      await saveWorkoutExercise(f.db, f.actor, { ...t, sets }),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION_FAILED" } });
  expect(await snapshot(s)).toEqual(before);
  const sets = [completed("reps", 1), pending(2), pending(3)];
  expect((await saveWorkoutExercise(f.db, f.actor, { ...t, sets })).ok).toBe(
    true,
  );
  const after = await snapshot(s);
  expect(
    await saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [{ ...sets[0], reps: 1 }, sets[1], sets[2]],
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { requestKeyReused: ["conflict"] } },
  });
  expect(await snapshot(s)).toEqual(after);
});
it("rejects invalid target/version issuance and signed wrong entry/version/session without effects", async () => {
  const s = await started(),
    t = await ticket(s),
    c = verifySaveTicket(t.ticket, f.actor)!;
  const before = await snapshot(s);
  for (const change of [
    { plannedEntryId: randomUUID() },
    { sessionVersion: 2 },
    { sessionId: randomUUID() },
  ]) {
    expect(
      (
        await issueWorkoutSave(f.db, f.actor, {
          context: s.context,
          sessionId: s.sessionId,
          plannedEntryId: s.entry,
          sessionVersion: 1,
          ...change,
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await saveWorkoutExercise(f.db, f.actor, {
          context: t.context,
          ticket: signSaveTicket({ ...c, ...change }),
          sets: [pending(1), pending(2), pending(3)],
        })
      ).ok,
    ).toBe(false);
  }
  expect(await snapshot(s)).toEqual(before);
});
it("SAVE and resume retain the historical revision after program edits and catalog unpublication", async () => {
  const s = await started(),
    t = await ticket(s);
  const before = await readWorkout(f.db, f.actor, {
    context: s.context,
    sessionId: s.sessionId,
  });
  const revised = structuredClone(s.plan);
  revised.title = "New source head";
  revised.days[0]!.exercises[0]!.prescription.repsMin = 1;
  expect(
    (await saveProgram(f.db, f.actor, s.program, planInput(revised))).ok,
  ).toBe(true);
  const exercise = s.plan.days[0]!.exercises[0]!.exerciseId;
  await f.pool.query("UPDATE exercise SET status='archived' WHERE id=$1", [
    exercise,
  ]);
  try {
    expect(
      (
        await saveWorkoutExercise(f.db, f.actor, {
          ...t,
          sets: [completed("reps", 1), pending(2), pending(3)],
        })
      ).ok,
    ).toBe(true);
    const after = await readWorkout(f.db, f.actor, {
      context: s.context,
      sessionId: s.sessionId,
    });
    if (!before.ok || !after.ok) throw new Error("Source read failed");
    expect(after.data.title).toBe(before.data.title);
    expect(after.data.revisionId).toBe(before.data.revisionId);
    expect(after.data.exercises.map((e) => e.planned)).toEqual(
      before.data.exercises.map((e) => e.planned),
    );
  } finally {
    await f.pool.query("UPDATE exercise SET status='published' WHERE id=$1", [
      exercise,
    ]);
  }
});
it("handles the maximum 2500-slot session with a bounded 50-slot Save", async () => {
  const s = await started("distance_duration", 50, 50),
    t = await ticket(s);
  const initial = await activeWorkout(f.db, f.actor, { context: s.context });
  if (!initial.ok || !initial.data) throw new Error("Large read failed");
  expect(initial.data.exercises).toHaveLength(50);
  expect(initial.data.exercises.flatMap((e) => e.sets)).toHaveLength(2500);
  const sets = Array.from({ length: 50 }, (_, i) =>
    completed("distance_duration", i + 1),
  );
  expect(
    await saveWorkoutExercise(f.db, f.actor, { ...t, sets }),
  ).toMatchObject({ ok: true, data: { resultVersion: 2 } });
  const after = await activeWorkout(f.db, f.actor, { context: s.context });
  if (!after.ok || !after.data) throw new Error("Large resume failed");
  expect(
    after.data.exercises[0]!.sets.every((s) => s.status === "COMPLETED"),
  ).toBe(true);
  expect(
    after.data.exercises
      .slice(1)
      .flatMap((e) => e.sets)
      .every((s) => s.status === "PENDING" && s.distanceMeters === null),
  ).toBe(true);
  expect(after.data.exercises.map((e) => e.position)).toEqual(
    Array.from({ length: 50 }, (_, i) => i),
  );
});

it("denies anonymous, switched, stale-render and foreign staff Save authority", async () => {
  const s = await started(),
    t = await ticket(s),
    before = await snapshot(s);
  const input = { ...t, sets: [completed("reps", 1), pending(2), pending(3)] };
  const issuance = {
    context: s.context,
    sessionId: s.sessionId,
    plannedEntryId: s.entry,
    sessionVersion: 1,
  };
  expect(await saveWorkoutExercise(f.db, null, input)).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  expect(await issueWorkoutSave(f.db, null, issuance)).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  expect(
    (
      await saveWorkoutExercise(f.db, f.actor, {
        ...input,
        context: "0".repeat(64),
      })
    ).ok,
  ).toBe(false);
  for (const role of ["ADMIN", "SUPERADMIN"] as const) {
    const actor = await foreignActor(role);
    const context = renderContext(actor);
    const foreign = await issueWorkoutSave(f.db, actor, {
      ...issuance,
      context,
    });
    expect(foreign).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(
      await issueWorkoutSave(f.db, actor, {
        ...issuance,
        context,
        sessionId: randomUUID(),
      }),
    ).toEqual(foreign);
    expect(
      await saveWorkoutExercise(f.db, actor, { ...input, context }),
    ).toEqual({
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        fieldErrors: { invalidTicket: ["invalid"] },
      },
    });
  }
  const clock = sessionFixtureClock();
  const sid = (
    await f.pool.query(
      "INSERT INTO auth_session(user_id,token,created_at,expires_at) VALUES($1,$2,$3,$4) RETURNING id",
      [f.uid, randomUUID(), clock.createdAt, clock.expiresAt],
    )
  ).rows[0].id;
  const reference = { userId: f.uid, sessionId: sid };
  const other = requireFixtureActor(
    await resolveActor(f.db, async () => reference, clock.createdAt),
    reference,
  );
  expect(other.sessionId).not.toBe(f.actor.sessionId);
  expect(await saveWorkoutExercise(f.db, other, input)).toEqual({
    ok: false,
    error: { code: "CONFLICT", fieldErrors: { staleContext: ["conflict"] } },
  });
  expect(
    await saveWorkoutExercise(f.db, other, {
      ...input,
      context: renderContext(other),
    }),
  ).toEqual({
    ok: false,
    error: {
      code: "VALIDATION_FAILED",
      fieldErrors: { invalidTicket: ["invalid"] },
    },
  });
  expect(await snapshot(s)).toEqual(before);
});
it("suspension, unverified email and revocation deny Save, replay and persisted private reads", async () => {
  const s = await started(),
    t = await ticket(s),
    input = { ...t, sets: [completed("reps", 1), pending(2), pending(3)] };
  expect((await saveWorkoutExercise(f.db, f.actor, input)).ok).toBe(true);
  const before = await snapshot(s);
  for (const mutation of [
    "UPDATE auth_user SET status='SUSPENDED' WHERE id=$1",
    "UPDATE auth_user SET status='ACTIVE',email_verified=false WHERE id=$1",
  ]) {
    await f.pool.query(mutation, [f.uid]);
    expect(await saveWorkoutExercise(f.db, f.actor, input)).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(
      await readWorkout(f.db, f.actor, {
        context: s.context,
        sessionId: s.sessionId,
      }),
    ).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
  }
  await f.pool.query("UPDATE auth_user SET email_verified=true WHERE id=$1", [
    f.uid,
  ]);
  await f.pool.query("DELETE FROM auth_session WHERE id=$1", [
    f.actor.sessionId,
  ]);
  expect(await saveWorkoutExercise(f.db, f.actor, input)).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  expect(
    await activeWorkout(f.db, f.actor, { context: s.context }),
  ).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
  expect(await snapshot(s)).toEqual(before);
});
for (const state of ["CANCELLED", "COMPLETED"] as const)
  it(`denies new Save into ${state} while reconciling an original committed Save safely`, async () => {
    const s = await started("reps", 1),
      t = await ticket(s),
      input = { ...t, sets: [1, 2, 3].map((i) => completed("reps", i)) };
    expect((await saveWorkoutExercise(f.db, f.actor, input)).ok).toBe(true);
    const next = await ticket(s, 2);
    await f.pool.query(
      "UPDATE workout_session SET state=$2,version=version+1 WHERE id=$1",
      [s.sessionId, state],
    );
    const before = await snapshot(s);
    expect(
      await saveWorkoutExercise(f.db, f.actor, { ...next, sets: input.sets }),
    ).toMatchObject({
      ok: false,
      error: { fieldErrors: { terminalSession: ["conflict"] } },
    });
    expect(await saveWorkoutExercise(f.db, f.actor, input)).toEqual({
      ok: true,
      data: {
        session: { id: s.sessionId, version: 3, state },
        resultVersion: 2,
        replayed: true,
      },
    });
    expect(
      (
        await readWorkout(f.db, f.actor, {
          context: s.context,
          sessionId: s.sessionId,
        })
      ).ok,
    ).toBe(false);
    expect(await snapshot(s)).toEqual(before);
  });
it("old Save cannot recreate a physically absent workout", async () => {
  const s = await started(),
    t = await ticket(s),
    input = { ...t, sets: [completed("reps", 1), pending(2), pending(3)] };
  expect((await saveWorkoutExercise(f.db, f.actor, input)).ok).toBe(true);
  await dispose();
  const before = await snapshot(s);
  expect(await saveWorkoutExercise(f.db, f.actor, input)).toEqual({
    ok: false,
    error: { code: "NOT_FOUND" },
  });
  expect(await snapshot(s)).toEqual(before);
});
for (const identical of [false, true])
  it(`serializes real concurrent Saves (${identical ? "exact retry" : "different exercise at V"})`, async () => {
    const s = await started(),
      a = await ticket(s),
      b = identical ? a : await ticket(s, 1, s.plan.days[0]!.exercises[1]!.id),
      before = await snapshot(s),
      c = await f.pool.connect();
    const pendingRequests: ReturnType<typeof saveWorkoutExercise>[] = [];
    try {
      const pid = await hold(c, "auth_user", f.uid),
        sets = [completed("reps", 1), pending(2), pending(3)];
      pendingRequests.push(
        saveWorkoutExercise(f.db, f.actor, { ...a, sets }),
        saveWorkoutExercise(f.db, f.actor, { ...b, sets }),
      );
      await blocked(pid, 2);
      await c.query("COMMIT");
      const results = await Promise.all(pendingRequests);
      expect(results.filter((r) => r.ok && !r.data.replayed)).toHaveLength(1);
      if (identical)
        expect(results.filter((r) => r.ok && r.data.replayed)).toHaveLength(1);
      else
        expect(results.filter((r) => !r.ok)).toEqual([
          {
            ok: false,
            error: {
              code: "CONFLICT",
              fieldErrors: { staleVersion: ["conflict"] },
            },
          },
        ]);
      const after = await snapshot(s);
      expect(after.parent.version).toBe(2);
      expect(after.generation).toBe(before.generation);
      expect(after.receipts).toHaveLength(before.receipts.length + 1);
      expect(
        after.slots.filter((r: { status: string }) => r.status === "COMPLETED"),
      ).toHaveLength(1);
    } finally {
      await c.query("ROLLBACK");
      await Promise.all(pendingRequests);
      c.release();
    }
  });
it("revocation winning the identity lock denies a queued Save", async () => {
  const s = await started(),
    t = await ticket(s),
    before = await snapshot(s),
    c = await f.pool.connect();
  let waiting: ReturnType<typeof saveWorkoutExercise> | undefined;
  try {
    const pid = await hold(c, "auth_user", f.uid);
    await c.query("DELETE FROM auth_session WHERE id=$1", [f.actor.sessionId]);
    waiting = saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [completed("reps", 1), pending(2), pending(3)],
    });
    await blocked(pid);
    await c.query("COMMIT");
    expect(await waiting).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(await snapshot(s)).toEqual(before);
  } finally {
    await c.query("ROLLBACK");
    await waiting;
    c.release();
  }
});
for (const evidence of [
  "new ticket",
  "receipt replay",
  "auth session",
] as const)
  it(`rechecks ${evidence} expiry after an observed parent-lock wait`, async () => {
    const s = await started(),
      t = await ticket(s),
      claims = verifySaveTicket(t.ticket, f.actor)!,
      c = await f.pool.connect();
    const now = Date.now(),
      expires = now + 2000;
    if (evidence !== "auth session")
      t.ticket = signSaveTicket({
        ...claims,
        issuedAt: now - 1000,
        expiresAt: expires,
      });
    else
      await f.pool.query("UPDATE auth_session SET expires_at=$2 WHERE id=$1", [
        f.actor.sessionId,
        new Date(expires),
      ]);
    const input = {
      ...t,
      sets: [completed("reps", 1), pending(2), pending(3)],
    };
    if (evidence === "receipt replay")
      expect((await saveWorkoutExercise(f.db, f.actor, input)).ok).toBe(true);
    const before = await snapshot(s);
    let waiting: ReturnType<typeof saveWorkoutExercise> | undefined;
    try {
      const pid = await hold(c, "workout_session", s.sessionId);
      waiting = saveWorkoutExercise(f.db, f.actor, input);
      await blocked(pid);
      while (
        !(
          await c.query("SELECT clock_timestamp()>$1::timestamptz expired", [
            new Date(expires),
          ])
        ).rows[0].expired
      ) {
        /* observed clock condition */
      }
      await c.query("COMMIT");
      expect(await waiting).toMatchObject(
        evidence === "auth session"
          ? { ok: false, error: { code: "UNAUTHENTICATED" } }
          : {
              ok: false,
              error: { fieldErrors: { ticketExpired: ["conflict"] } },
            },
      );
      expect(await snapshot(s)).toEqual(before);
    } finally {
      await c.query("ROLLBACK");
      await waiting;
      c.release();
    }
  });
it("terminal transition winning a parent lock prevents a queued new Save", async () => {
  const s = await started(),
    t = await ticket(s),
    c = await f.pool.connect();
  let waiting: ReturnType<typeof saveWorkoutExercise> | undefined;
  try {
    const pid = await hold(c, "workout_session", s.sessionId);
    await c.query(
      "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
      [s.sessionId],
    );
    waiting = saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [completed("reps", 1), pending(2), pending(3)],
    });
    await blocked(pid);
    await c.query("COMMIT");
    const before = await snapshot(s);
    expect(await waiting).toMatchObject({
      ok: false,
      error: { fieldErrors: { terminalSession: ["conflict"] } },
    });
    expect(await snapshot(s)).toEqual(before);
  } finally {
    await c.query("ROLLBACK");
    await waiting;
    c.release();
  }
});
for (const stage of ["update", "receipt", "commit"] as const)
  it(`rolls back observations, version and receipt on ${stage} failure with sanitized diagnostics`, async () => {
    const s = await started(),
      t = await ticket(s),
      before = await snapshot(s),
      table =
        stage === "receipt"
          ? "workout_mutation_receipt"
          : "workout_session_set";
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    await f.pool.query(
      `CREATE FUNCTION public.s6d_injected_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN ${stage === "update" ? "IF NEW.set_ordinal<>2 THEN RETURN NEW; END IF;" : ""} RAISE EXCEPTION 'private SQL values and ticket' USING ERRCODE='23514'; END $$`,
    );
    await f.pool.query(
      stage === "commit"
        ? "CREATE CONSTRAINT TRIGGER zz_s6d_failure AFTER UPDATE ON workout_session_set DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.s6d_injected_failure()"
        : `CREATE TRIGGER zz_s6d_failure BEFORE ${stage === "receipt" ? "INSERT" : "UPDATE"} ON ${table} FOR EACH ROW EXECUTE FUNCTION public.s6d_injected_failure()`,
    );
    try {
      expect(
        await saveWorkoutExercise(f.db, f.actor, {
          ...t,
          sets: [completed("reps", 1), pending(2), pending(3)],
        }),
      ).toEqual({ ok: false, error: { code: "DEPENDENCY_UNAVAILABLE" } });
      expect(await snapshot(s)).toEqual(before);
      expect(log).toHaveBeenCalledExactlyOnceWith(expect.any(String));
      expect(JSON.parse(log.mock.calls[0]![0])).toEqual({
        requestId: verifySaveTicket(t.ticket, f.actor)!.requestId,
        operation: "workouts.save",
        status: "failed",
        category: "dependency",
        failureKind: "check",
      });
    } finally {
      log.mockRestore();
      await f.pool.query(`DROP TRIGGER zz_s6d_failure ON ${table}`);
      await f.pool.query("DROP FUNCTION public.s6d_injected_failure()");
    }
    expect(
      (
        await saveWorkoutExercise(f.db, f.actor, {
          ...t,
          sets: [completed("reps", 1), pending(2), pending(3)],
        })
      ).ok,
    ).toBe(true);
  });
it("read, issuance and SAVE work through a genuine restricted runtime LOGIN", async () => {
  const s = await started(),
    role = `apexpro_test_save_${randomUUID().replaceAll("-", "")}`,
    password = randomUUID(),
    url = new URL(f.url);
  url.username = role;
  url.password = password;
  let runtime: ReturnType<typeof createDatabase> | undefined;
  try {
    await f.pool.query(
      `CREATE ROLE "${role}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    await f.pool.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await f.pool.query(
      `GRANT SELECT ON ALL TABLES IN SCHEMA public TO "${role}"`,
    );
    await f.pool.query(`GRANT UPDATE(id) ON auth_user TO "${role}"`);
    await f.pool.query(
      `GRANT UPDATE ON workout_session,workout_session_set TO "${role}"`,
    );
    await f.pool.query(`GRANT INSERT ON workout_mutation_receipt TO "${role}"`);
    runtime = createDatabase(url.href);
    expect(
      (await runtime.pool.query("SELECT current_user,session_user")).rows,
    ).toEqual([{ current_user: role, session_user: role }]);
    expect(
      (await activeWorkout(runtime.db, f.actor, { context: s.context })).ok,
    ).toBe(true);
    const issued = await issueWorkoutSave(runtime.db, f.actor, {
      context: s.context,
      sessionId: s.sessionId,
      plannedEntryId: s.entry,
      sessionVersion: 1,
    });
    if (!issued.ok) throw new Error("Restricted issuance failed");
    const input = {
      context: s.context,
      ticket: issued.data.ticket,
      sets: [completed("reps", 1), pending(2), pending(3)],
    };
    expect(await saveWorkoutExercise(runtime.db, f.actor, input)).toMatchObject(
      { ok: true, data: { resultVersion: 2 } },
    );
    expect(await saveWorkoutExercise(runtime.db, f.actor, input)).toMatchObject(
      { ok: true, data: { replayed: true } },
    );
    expect(
      (
        await readWorkout(runtime.db, f.actor, {
          context: s.context,
          sessionId: s.sessionId,
        })
      ).ok,
    ).toBe(true);
    await expect(
      runtime.pool.query("UPDATE workout_owner_state SET start_generation=0"),
    ).rejects.toMatchObject({ code: "42501" });
  } finally {
    await runtime?.pool.end();
    await f.pool.query(`DROP OWNED BY "${role}"`);
    await f.pool.query(`DROP ROLE "${role}"`);
  }
});
it("raw child-first contention fails NOWAIT while the parent-first Save safely proceeds", async () => {
  const s = await started(),
    t = await ticket(s),
    c = await f.pool.connect();
  let waiting: ReturnType<typeof saveWorkoutExercise> | undefined;
  try {
    await c.query("BEGIN");
    await c.query(
      "SELECT set_ordinal FROM workout_session_set WHERE session_id=$1 AND planned_entry_id=$2 AND set_ordinal=1 FOR UPDATE",
      [s.sessionId, s.entry],
    );
    const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
    waiting = saveWorkoutExercise(f.db, f.actor, {
      ...t,
      sets: [completed("reps", 1), pending(2), pending(3)],
    });
    await blocked(pid);
    await expect(
      c.query(
        "UPDATE workout_session_set SET status='SKIPPED' WHERE session_id=$1 AND planned_entry_id=$2 AND set_ordinal=1",
        [s.sessionId, s.entry],
      ),
    ).rejects.toMatchObject({ code: "55P03" });
    await c.query("ROLLBACK");
    expect(await waiting).toMatchObject({
      ok: true,
      data: { resultVersion: 2 },
    });
    const detail = await readWorkout(f.db, f.actor, {
      context: s.context,
      sessionId: s.sessionId,
    });
    expect(detail.ok && detail.data.exercises[0]!.sets[0]!.status).toBe(
      "COMPLETED",
    );
  } finally {
    await c.query("ROLLBACK");
    await waiting;
    c.release();
  }
});
it("rejects future/expired SAVE authority and tampering without effects", async () => {
  const s = await started(),
    t = await ticket(s),
    claims = verifySaveTicket(t.ticket, f.actor)!,
    before = await snapshot(s),
    now = Date.now();
  for (const altered of [
    signSaveTicket({
      ...claims,
      issuedAt: now + 3600000,
      expiresAt: now + 7200000,
    }),
    signSaveTicket({ ...claims, issuedAt: now - 2000, expiresAt: now - 1000 }),
    t.ticket.slice(0, -1) + (t.ticket.endsWith("a") ? "b" : "a"),
  ])
    expect(
      (
        await saveWorkoutExercise(f.db, f.actor, {
          context: s.context,
          ticket: altered,
          sets: [pending(1), pending(2), pending(3)],
        })
      ).ok,
    ).toBe(false);
  expect(await snapshot(s)).toEqual(before);
});
it("rolls back a suppressed slot update instead of committing a partial replacement", async () => {
  const s = await started(),
    t = await ticket(s),
    before = await snapshot(s);
  await f.pool.query(
    "CREATE FUNCTION public.s6d_suppress_update() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.set_ordinal=2 THEN RETURN NULL; END IF; RETURN NEW; END $$",
  );
  await f.pool.query(
    "CREATE TRIGGER zz_s6d_suppress BEFORE UPDATE ON workout_session_set FOR EACH ROW EXECUTE FUNCTION public.s6d_suppress_update()",
  );
  try {
    expect(
      await saveWorkoutExercise(f.db, f.actor, {
        ...t,
        sets: [1, 2, 3].map((i) => completed("reps", i)),
      }),
    ).toEqual({ ok: false, error: { code: "DEPENDENCY_UNAVAILABLE" } });
    expect(await snapshot(s)).toEqual(before);
  } finally {
    await f.pool.query("DROP TRIGGER zz_s6d_suppress ON workout_session_set");
    await f.pool.query("DROP FUNCTION public.s6d_suppress_update()");
  }
});
