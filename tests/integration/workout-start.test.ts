import { sessionFixtureClock, requireFixtureActor } from "./session-fixture";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { createDatabase } from "@/db/client";
import type { PoolClient } from "pg";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  integrityFixture,
  type IntegrityFixture,
  committedTemplate,
} from "./program-integrity-fixture";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { planInput, type Tracking } from "@/features/programs/domain/contracts";
import {
  issueWorkoutStart,
  startWorkout,
  workoutResume,
} from "@/features/workouts/server/service";
import { renderContext } from "@/server/auth/render-context";
import { resolveActor } from "@/server/auth/actor";
import { writeRevision } from "@/features/programs/server/repository";
import {
  signStartTicket,
  verifyStartTicket,
  type StartClaims,
} from "@/features/workouts/server/tickets";

// Fixture-only key configuration; authentication and transactions use real database rows.
vi.mock("@/server/config/env", async (original) => {
  const actual = await original<typeof import("@/server/config/env")>();
  return {
    ...actual,
    backendEnvironment: () => ({
      ...actual.env,
      DATABASE_URL: actual.env.DATABASE_TEST_URL!,
      AUTH_SECRET: "isolated-workout-start-integration-secret-32-characters",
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
}
afterEach(async () => {
  await dispose();
  await f.pool.query(
    "UPDATE auth_user SET status='ACTIVE',email_verified=true WHERE id=$1",
    [f.uid],
  );
  const clock = sessionFixtureClock();
  await f.pool.query(
    "INSERT INTO auth_session(id,user_id,token,created_at,expires_at,mfa_verified_at) VALUES($1,$2,$3,$4,$5,$4) ON CONFLICT(id) DO UPDATE SET expires_at=excluded.expires_at,created_at=excluded.created_at",
    [f.actor.sessionId, f.uid, randomUUID(), clock.createdAt, clock.expiresAt],
  );
});
async function source(
  mode: Tracking = "reps",
  sets = 3,
  entries = 1,
  activate = true,
) {
  const p = f.plan(mode);
  p.days[0]!.exercises[0]!.prescription.sets = sets;
  const first = p.days[0]!.exercises[0]!;
  for (let i = 1; i < entries; i++) {
    const entry = { ...structuredClone(first), id: randomUUID() };
    p.days[0]!.exercises.push(entry);
  }
  const saved = await saveProgram(f.db, f.actor, null, planInput(p));
  if (!saved.ok) throw new Error("Source save failed");
  const ref = activate
    ? await transitionProgram(f.db, f.actor, saved.data, "activate")
    : saved;
  if (!ref.ok) throw new Error("Source activation failed");
  return {
    programId: ref.data.id,
    programVersion: ref.data.version,
    dayId: p.days[0]!.id,
    context: renderContext(f.actor),
    plan: p,
  };
}
function input(s: Awaited<ReturnType<typeof source>>) {
  return {
    programId: s.programId,
    programVersion: s.programVersion,
    dayId: s.dayId,
    context: s.context,
  };
}
async function issue(s: Awaited<ReturnType<typeof source>>) {
  const result = await issueWorkoutStart(f.db, f.actor, input(s));
  if (!result.ok || result.data.kind !== "ticket")
    throw new Error("Ticket issuance failed");
  const claims = verifyStartTicket(result.data.ticket, f.actor);
  if (!claims) throw new Error("Fixture ticket invalid");
  return { ticket: result.data.ticket, context: s.context, claims };
}
function request(t: Awaited<ReturnType<typeof issue>>) {
  return { ticket: t.ticket, context: t.context };
}
async function counts() {
  return (
    await f.pool.query(
      "SELECT (SELECT count(*)::int FROM workout_session) sessions,(SELECT count(*)::int FROM workout_session_set) slots,(SELECT count(*)::int FROM workout_mutation_receipt WHERE outcome='APPLIED') receipts,(SELECT start_generation::text FROM workout_owner_state WHERE owner_id=$1) generation",
      [f.uid],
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
  throw new Error("Expected live PostgreSQL blocking was not observed");
}
async function identityLock(c: PoolClient) {
  await c.query("BEGIN");
  await c.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [f.uid]);
  return (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid as number;
}
async function changed(
  t: Awaited<ReturnType<typeof issue>>,
  change: Partial<StartClaims>,
) {
  return startWorkout(f.db, f.actor, {
    context: t.context,
    ticket: signStartTicket({ ...t.claims, ...change }),
  });
}

it("issues two distinct nonrenewable tickets at G without consuming it", async () => {
  const s = await source(),
    a = await issue(s),
    b = await issue(s);
  expect(a.claims.generation).toBe(b.claims.generation);
  expect(a.claims.sessionId).not.toBe(b.claims.sessionId);
  expect(a.claims.requestId).not.toBe(b.claims.requestId);
  expect(a.claims.expiresAt - a.claims.issuedAt).toBe(86400000);
  expect(await counts()).toMatchObject({
    sessions: 0,
    slots: 0,
    receipts: 0,
    generation: a.claims.generation,
  });
});
for (const mode of [
  "reps",
  "load_reps",
  "assisted_reps",
  "duration",
  "distance_duration",
] as const)
  it(`starts exact PENDING/null ${mode} slots and reconciles a lost response`, async () => {
    const s = await source(mode),
      t = await issue(s),
      before = await counts();
    const result = await startWorkout(f.db, f.actor, request(t));
    expect(result).toEqual({
      ok: true,
      data: {
        kind: "started",
        session: { id: t.claims.sessionId, version: 1, state: "IN_PROGRESS" },
        replayed: false,
      },
    });
    const rows = (
      await f.pool.query(
        "SELECT tracking,status,reps,load,assistance,load_unit,duration_seconds,distance_meters,revision_id,day_id FROM workout_session_set WHERE session_id=$1 ORDER BY set_ordinal",
        [t.claims.sessionId],
      )
    ).rows;
    expect(rows).toEqual(
      Array.from({ length: 3 }, () => ({
        tracking: mode,
        status: "PENDING",
        reps: null,
        load: null,
        assistance: null,
        load_unit: null,
        duration_seconds: null,
        distance_meters: null,
        revision_id: t.claims.revisionId,
        day_id: s.dayId,
      })),
    );
    const after = await counts();
    expect(after.generation).toBe((BigInt(before.generation) + 1n).toString());
    expect(await startWorkout(f.db, f.actor, request(t))).toEqual({
      ok: true,
      data: { ...(result.ok && result.data), replayed: true },
    });
    expect(await counts()).toEqual(after);
  });
it("bulk initializes the maximum 2500 slots from the sealed source", async () => {
  const t = await issue(await source("reps", 50, 50));
  expect((await startWorkout(f.db, f.actor, request(t))).ok).toBe(true);
  expect(await counts()).toMatchObject({
    sessions: 1,
    slots: 2500,
    receipts: 1,
  });
});
it("denies anonymous, forged context, foreign source and staff ownership bypass", async () => {
  const s = await source();
  expect(await issueWorkoutStart(f.db, null, input(s))).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  expect(
    await issueWorkoutStart(f.db, f.actor, {
      ...input(s),
      context: "0".repeat(64),
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { staleContext: ["conflict"] } },
  });
  for (const role of ["ADMIN", "SUPERADMIN"]) {
    await f.pool.query(
      "UPDATE user_role SET role=$2 WHERE user_id=$1 AND role IN ('ADMIN','SUPERADMIN')",
      [f.competingActor.userId, role],
    );
    const other = await resolveActor(f.db, async () => f.competingActor);
    if (!other) throw new Error("Other actor unavailable");
    const foreign = await issueWorkoutStart(f.db, other, {
      ...input(s),
      context: renderContext(other),
    });
    const missing = await issueWorkoutStart(f.db, other, {
      ...input(s),
      programId: randomUUID(),
      context: renderContext(other),
    });
    expect(foreign).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(missing).toEqual(foreign);
  }
});
it("ordinary USER owners start without staff permission or recent MFA", async () => {
  const s = await source();
  await f.pool.query(
    "DELETE FROM user_role WHERE user_id=$1 AND role<>'USER'",
    [f.uid],
  );
  try {
    const t = await issue(s);
    expect((await startWorkout(f.db, f.actor, request(t))).ok).toBe(true);
  } finally {
    await f.pool.query(
      "INSERT INTO user_role(user_id,role) VALUES($1,'ADMIN')",
      [f.uid],
    );
  }
});
it("denies draft, archived, template, missing day, stale version and incomplete prescriptions", async () => {
  const s = await source("reps", 3, 1, false);
  expect(await issueWorkoutStart(f.db, f.actor, input(s))).toMatchObject({
    ok: false,
    error: { fieldErrors: { ineligibleProgram: ["conflict"] } },
  });
  const active = await transitionProgram(
    f.db,
    f.actor,
    { id: s.programId, version: s.programVersion },
    "activate",
  );
  if (!active.ok) throw new Error("Activation failed");
  s.programVersion = active.data.version;
  expect(
    await issueWorkoutStart(f.db, f.actor, { ...input(s), programVersion: 1 }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { staleProgram: ["conflict"] } },
  });
  expect(
    await issueWorkoutStart(f.db, f.actor, {
      ...input(s),
      dayId: randomUUID(),
    }),
  ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  const template = await committedTemplate(f);
  expect(
    await issueWorkoutStart(f.db, f.actor, {
      ...input(s),
      programId: template.pid,
    }),
  ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  const archived = await transitionProgram(
    f.db,
    f.actor,
    active.data,
    "archive",
  );
  if (!archived.ok) throw new Error("Archive failed");
  expect(
    await issueWorkoutStart(f.db, f.actor, {
      ...input(s),
      programVersion: archived.data.version,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { ineligibleProgram: ["conflict"] } },
  });
  const p = f.plan();
  p.days[0]!.exercises[0]!.prescription.sets = null;
  const saved = await saveProgram(f.db, f.actor, null, planInput(p));
  if (!saved.ok) throw new Error("Incomplete fixture save failed");
  await f.pool.query(
    "UPDATE training_program SET status='active' WHERE id=$1",
    [saved.data.id],
  );
  expect(
    await issueWorkoutStart(f.db, f.actor, {
      ...input(s),
      programId: saved.data.id,
      programVersion: saved.data.version,
      dayId: p.days[0]!.id,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { incompleteDay: ["conflict"] } },
  });
});
it("rejects signed wrong revision/day/version and future or expired tickets without effects", async () => {
  const t = await issue(await source()),
    before = await counts();
  for (const change of [
    { revisionId: randomUUID() },
    { dayId: randomUUID() },
    { programVersion: t.claims.programVersion + 1 },
    {
      issuedAt: t.claims.issuedAt - 10000,
      expiresAt: t.claims.issuedAt - 1000,
    },
    {
      issuedAt: t.claims.issuedAt + 3600000,
      expiresAt: t.claims.issuedAt + 7200000,
    },
  ])
    expect((await changed(t, change)).ok).toBe(false);
  expect(await counts()).toEqual(before);
});
it("returns an explicit owner resume target for a different day/ticket", async () => {
  const a = await issue(await source()),
    b = await issue(await source());
  await startWorkout(f.db, f.actor, request(a));
  const before = await counts();
  const expected = {
    ok: true,
    data: {
      kind: "resume",
      session: { id: a.claims.sessionId, version: 1, state: "IN_PROGRESS" },
    },
  };
  expect(await startWorkout(f.db, f.actor, request(b))).toEqual(expected);
  expect(await issueWorkoutStart(f.db, f.actor, input(await source()))).toEqual(
    expected,
  );
  expect(await workoutResume(f.db, f.actor, { context: a.context })).toEqual({
    ok: true,
    data: expected.data.session,
  });
  expect(
    await workoutResume(f.db, f.competingActor, {
      context: renderContext(f.competingActor),
    }),
  ).toEqual({ ok: true, data: null });
  expect(await counts()).toEqual(before);
});
it("replay checks digest and current persistence before stale source/generation", async () => {
  const s = await source(),
    t = await issue(s);
  await startWorkout(f.db, f.actor, request(t));
  expect(await changed(t, { dayId: randomUUID() })).toMatchObject({
    ok: false,
    error: { fieldErrors: { requestKeyReused: ["conflict"] } },
  });
  await f.pool.query(
    "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
    [t.claims.sessionId],
  );
  await transitionProgram(
    f.db,
    f.actor,
    { id: s.programId, version: s.programVersion },
    "archive",
  );
  const before = await counts();
  expect(await startWorkout(f.db, f.actor, request(t))).toEqual({
    ok: true,
    data: {
      kind: "started",
      session: { id: t.claims.sessionId, version: 2, state: "CANCELLED" },
      replayed: true,
    },
  });
  expect(await counts()).toEqual(before);
});
it("current authorization and expiry remain mandatory for committed receipt replay", async () => {
  const t = await issue(await source());
  await startWorkout(f.db, f.actor, request(t));
  const before = await counts();
  await f.pool.query("UPDATE auth_user SET status='SUSPENDED' WHERE id=$1", [
    f.uid,
  ]);
  expect(await startWorkout(f.db, f.actor, request(t))).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  await f.pool.query(
    "UPDATE auth_user SET status='ACTIVE',email_verified=false WHERE id=$1",
    [f.uid],
  );
  expect(await startWorkout(f.db, f.actor, request(t))).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  await f.pool.query("UPDATE auth_user SET email_verified=true WHERE id=$1", [
    f.uid,
  ]);
  expect(f.competingActor.userId).not.toBe(f.uid);
  expect(
    await startWorkout(f.db, f.competingActor, {
      ...request(t),
      context: renderContext(f.competingActor),
    }),
  ).toEqual({
    ok: false,
    error: {
      code: "VALIDATION_FAILED",
      fieldErrors: { invalidTicket: ["invalid"] },
    },
  });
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
  expect(
    await startWorkout(f.db, other, {
      ...request(t),
      context: renderContext(other),
    }),
  ).toEqual({
    ok: false,
    error: {
      code: "VALIDATION_FAILED",
      fieldErrors: { invalidTicket: ["invalid"] },
    },
  });
  expect(await startWorkout(f.db, other, request(t))).toEqual({
    ok: false,
    error: { code: "CONFLICT", fieldErrors: { staleContext: ["conflict"] } },
  });
  await f.pool.query("DELETE FROM auth_session WHERE id=$1", [
    f.actor.sessionId,
  ]);
  expect(await startWorkout(f.db, f.actor, request(t))).toMatchObject({
    ok: false,
    error: { code: "UNAUTHENTICATED" },
  });
  expect(await counts()).toEqual(before);
});
it("old Start cannot recreate a physically deleted aggregate", async () => {
  const t = await issue(await source());
  await startWorkout(f.db, f.actor, request(t));
  await dispose();
  const before = await counts();
  expect(await startWorkout(f.db, f.actor, request(t))).toMatchObject({
    ok: false,
    error: { fieldErrors: { staleGeneration: ["conflict"] } },
  });
  expect(await counts()).toEqual(before);
});
for (const sameRequest of [false, true])
  it(`serializes separate live Start connections (${sameRequest ? "same retry" : "two tickets at G"})`, async () => {
    const s = await source(),
      a = await issue(s),
      b = sameRequest ? a : await issue(s),
      c = await f.pool.connect();
    let pending: ReturnType<typeof startWorkout>[] = [];
    try {
      const pid = await identityLock(c),
        before = await counts();
      const first = startWorkout(f.db, f.actor, request(a)),
        second = startWorkout(f.db, f.actor, request(b));
      pending = [first, second];
      await blocked(pid, 2);
      await c.query("COMMIT");
      const results = await Promise.all([first, second]);
      expect(results.every((r) => r.ok)).toBe(true);
      expect(
        results.filter(
          (r) => r.ok && r.data.kind === "started" && !r.data.replayed,
        ),
      ).toHaveLength(1);
      expect(
        results.filter(
          (r) =>
            r.ok &&
            (sameRequest
              ? r.data.kind === "started" && r.data.replayed
              : r.data.kind === "resume"),
        ),
      ).toHaveLength(1);
      expect(await counts()).toMatchObject({
        sessions: 1,
        slots: 3,
        receipts: 1,
        generation: (BigInt(before.generation) + 1n).toString(),
      });
    } finally {
      await c.query("ROLLBACK");
      await Promise.all(pending);
      c.release();
    }
  });
it("revocation winning the identity lock denies a queued Start", async () => {
  const t = await issue(await source()),
    before = await counts(),
    c = await f.pool.connect();
  try {
    const pid = await identityLock(c);
    await c.query("DELETE FROM auth_session WHERE id=$1", [f.actor.sessionId]);
    const waiting = startWorkout(f.db, f.actor, request(t));
    await blocked(pid);
    await c.query("COMMIT");
    expect(await waiting).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(await counts()).toEqual(before);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});
it("a committed program edit cannot silently rebind an old Start to its new revision", async () => {
  const s = await source(),
    t = await issue(s),
    before = await counts();
  let waiting: ReturnType<typeof startWorkout> | undefined;
  await f.db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT id FROM public.auth_user WHERE id=${f.uid}::uuid FOR UPDATE`,
    );
    await tx.execute(
      sql`UPDATE public.training_program SET version=version+1,status='draft' WHERE id=${s.programId}::uuid AND owner_id=${f.uid}::uuid`,
    );
    await writeRevision(tx, s.programId, s.programVersion + 1, f.uid, s.plan);
    const pid = (
      await tx.execute<{ pid: number }>(sql`SELECT pg_backend_pid() pid`)
    ).rows[0]!.pid;
    waiting = startWorkout(f.db, f.actor, request(t));
    await blocked(pid);
  });
  expect(await waiting).toMatchObject({
    ok: false,
    error: { fieldErrors: { staleProgram: ["conflict"] } },
  });
  expect(await counts()).toEqual(before);
});
it("runs the authenticated service through a genuine restricted LOGIN with existing runtime privileges", async () => {
  const t = await issue(await source()),
    role = `apexpro_test_start_${randomUUID().replaceAll("-", "")}`;
  const password = randomUUID(),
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
    await f.pool.query(
      `GRANT UPDATE(id) ON public.auth_user,public.training_program,public.exercise TO "${role}"`,
    );
    await f.pool.query(
      `GRANT INSERT,UPDATE,DELETE ON public.workout_session TO "${role}"`,
    );
    await f.pool.query(
      `GRANT INSERT,UPDATE ON public.workout_session_set TO "${role}"`,
    );
    await f.pool.query(
      `GRANT INSERT ON public.workout_mutation_receipt TO "${role}"`,
    );
    await f.pool.query(
      `GRANT EXECUTE ON FUNCTION public.workout_initialize_owner(uuid) TO "${role}"`,
    );
    runtime = createDatabase(url.href);
    expect(
      (await runtime.pool.query("SELECT current_user,session_user")).rows,
    ).toEqual([{ current_user: role, session_user: role }]);
    expect(await startWorkout(runtime.db, f.actor, request(t))).toMatchObject({
      ok: true,
      data: { kind: "started", replayed: false },
    });
    expect(await startWorkout(runtime.db, f.actor, request(t))).toMatchObject({
      ok: true,
      data: { kind: "started", replayed: true },
    });
    await expect(
      runtime.pool.query("UPDATE workout_owner_state SET start_generation=0"),
    ).rejects.toMatchObject({ code: "42501" });
  } finally {
    await runtime?.pool.end();
    await f.pool.query(`DROP OWNED BY "${role}"`);
    await f.pool.query(`DROP ROLE "${role}"`);
  }
});
for (const replay of [false, true])
  it(`rejects ticket expiry during an observed identity wait (${replay ? "receipt replay" : "new Start"})`, async () => {
    const t = await issue(await source()),
      c = await f.pool.connect();
    const now = Date.now();
    t.ticket = signStartTicket({
      ...t.claims,
      issuedAt: now - 1000,
      expiresAt: now + 2000,
    });
    if (replay)
      expect((await startWorkout(f.db, f.actor, request(t))).ok).toBe(true);
    const before = await counts();
    try {
      const pid = await identityLock(c),
        waiting = startWorkout(f.db, f.actor, request(t));
      await blocked(pid);
      // Wait on an observed database-time condition, not an assumed race delay.
      while (
        !(
          await c.query("SELECT clock_timestamp()>$1::timestamptz expired", [
            new Date(now + 2000),
          ])
        ).rows[0].expired
      ) {
        /* database clock is the synchronization condition */
      }
      await c.query("COMMIT");
      expect(await waiting).toMatchObject({
        ok: false,
        error: { fieldErrors: { ticketExpired: ["conflict"] } },
      });
      expect(await counts()).toEqual(before);
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  });
it("rechecks session expiry after a source-program lock wait", async () => {
  const s = await source(),
    t = await issue(s),
    c = await f.pool.connect(),
    now = Date.now();
  await f.pool.query("UPDATE auth_session SET expires_at=$2 WHERE id=$1", [
    f.actor.sessionId,
    new Date(now + 2000),
  ]);
  const before = await counts();
  try {
    await c.query("BEGIN");
    await c.query("SELECT id FROM training_program WHERE id=$1 FOR UPDATE", [
      s.programId,
    ]);
    const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
    const waiting = startWorkout(f.db, f.actor, request(t));
    await blocked(pid);
    while (
      !(
        await c.query("SELECT clock_timestamp()>$1::timestamptz expired", [
          new Date(now + 2000),
        ])
      ).rows[0].expired
    ) {
      /* observe absolute session expiry */
    }
    await c.query("COMMIT");
    expect(await waiting).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(await counts()).toEqual(before);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});
for (const target of ["program", "catalog"] as const)
  it(`rejects ${target} eligibility changes winning a source lock`, async () => {
    const s = await source(),
      t = await issue(s),
      before = await counts(),
      c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      if (target === "program")
        await c.query(
          "UPDATE training_program SET status='archived' WHERE id=$1",
          [s.programId],
        );
      else
        await c.query("UPDATE exercise SET status='archived' WHERE id=$1", [
          s.plan.days[0]!.exercises[0]!.exerciseId,
        ]);
      const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
      const waiting = startWorkout(f.db, f.actor, request(t));
      await blocked(pid);
      await c.query("COMMIT");
      expect((await waiting).ok).toBe(false);
      expect(await counts()).toEqual(before);
    } finally {
      await c.query("ROLLBACK");
      c.release();
      if (target === "catalog")
        await f.pool.query(
          "UPDATE exercise SET status='published' WHERE id=$1",
          [s.plan.days[0]!.exercises[0]!.exerciseId],
        );
    }
  });
for (const stage of ["slot", "seal", "receipt", "commit"] as const)
  it(`rolls back rows, generation and receipts on injected ${stage} failure`, async () => {
    const t = await issue(await source()),
      before = await counts();
    const table =
      stage === "slot"
        ? "workout_session_set"
        : stage === "receipt"
          ? "workout_mutation_receipt"
          : "workout_session";
    await f.pool.query(
      "CREATE FUNCTION public.s6c_injected_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected private failure' USING ERRCODE='23514'; END $$",
    );
    const trigger =
      stage === "commit"
        ? "CREATE CONSTRAINT TRIGGER zz_s6c_failure AFTER INSERT ON workout_session DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.s6c_injected_failure()"
        : `CREATE TRIGGER zz_s6c_failure BEFORE ${stage === "seal" ? "UPDATE" : "INSERT"} ON ${table} FOR EACH ROW EXECUTE FUNCTION public.s6c_injected_failure()`;
    await f.pool.query(trigger);
    try {
      const result = await startWorkout(f.db, f.actor, request(t));
      expect(result).toMatchObject({
        ok: false,
        error: { code: "DEPENDENCY_UNAVAILABLE" },
      });
      expect(JSON.stringify(result)).not.toContain("injected private");
      expect(await counts()).toEqual(before);
    } finally {
      await f.pool.query(`DROP TRIGGER zz_s6c_failure ON ${table}`);
      await f.pool.query("DROP FUNCTION public.s6c_injected_failure()");
    }
    expect((await startWorkout(f.db, f.actor, request(t))).ok).toBe(true);
  });
