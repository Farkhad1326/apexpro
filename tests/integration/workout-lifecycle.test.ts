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
  issueWorkoutComplete,
  issueWorkoutCancel,
  issueWorkoutDelete,
  completeWorkout,
  cancelWorkout,
  deleteWorkout,
} from "@/features/workouts/server/service";
import { renderContext } from "@/server/auth/render-context";
import { resolveActor } from "@/server/auth/actor";
import {
  signSaveTicket,
  verifySaveTicket,
  verifyLifecycleTicket,
  signLifecycleTicket,
  type LifecycleOperation,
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
async function started(mode: Tracking = "reps", entries = 1, sets = 3) {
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
    startTicket: issued.data.ticket,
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
async function foreignActor(role: "USER" | "ADMIN" | "SUPERADMIN") {
  const userId = (
    await f.pool.query(
      "INSERT INTO auth_user(name,email,email_verified) VALUES('Foreign fixture',$1,true) RETURNING id",
      [`${randomUUID()}@example.com`],
    )
  ).rows[0].id;
  if (role !== "USER")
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

const services = {
  COMPLETE: completeWorkout,
  CANCEL: cancelWorkout,
  DELETE: deleteWorkout,
};
const issuers = {
  COMPLETE: issueWorkoutComplete,
  CANCEL: issueWorkoutCancel,
  DELETE: issueWorkoutDelete,
};
function data<T>(r: import("@/lib/result").Result<T>): T {
  if (!r.ok) throw new Error("Fixture rejected: " + JSON.stringify(r));
  return r.data;
}
async function authority(
  s: Started,
  operation: LifecycleOperation,
  version: number,
  ack = false,
) {
  const evidence =
    operation === "COMPLETE"
      ? { skippedSetsAcknowledged: ack }
      : { confirmed: true as const };
  const issued = data(
    await issuers[operation](f.db, f.actor, {
      context: s.context,
      sessionId: s.sessionId,
      sessionVersion: version,
      ...evidence,
    }),
  );
  return { context: s.context, ticket: issued.ticket, ...evidence };
}
async function resolved(
  s: Started,
  statuses: ("COMPLETED" | "SKIPPED" | "PENDING")[] = [
    "COMPLETED",
    "COMPLETED",
    "COMPLETED",
  ],
) {
  const sets = statuses.map((status, i) =>
    status === "COMPLETED"
      ? completed("reps", i + 1)
      : { ...pending(i + 1), status },
  );
  const input = { ...(await ticket(s)), sets };
  data(await saveWorkoutExercise(f.db, f.actor, input));
  return input;
}
async function terminal(
  s: Started,
  operation: "COMPLETE" | "CANCEL" = "CANCEL",
) {
  let version = 1;
  if (operation === "COMPLETE") {
    await resolved(s);
    version = 2;
  }
  const input = await authority(s, operation, version);
  expect((await services[operation](f.db, f.actor, input)).ok).toBe(true);
  return version + 1;
}
async function queued<T>(
  s: Started,
  table: "auth_user" | "workout_session",
  work: () => Promise<T>,
  during: (c: PoolClient) => Promise<void>,
) {
  const c = await f.pool.connect();
  let waiting: Promise<T> | undefined;
  try {
    const pid = await hold(
      c,
      table,
      table === "auth_user" ? f.uid : s.sessionId,
    );
    await during(c);
    waiting = work();
    await blocked(pid);
    await c.query("COMMIT");
    return await waiting;
  } finally {
    await c.query("ROLLBACK");
    await waiting;
    c.release();
  }
}
it("completes resolved sets including explicit zero without modifying observations, source or generation", async () => {
  const s = await started();
  await resolved(s);
  const input = await authority(s, "COMPLETE", 2),
    before = await snapshot(s);
  const result = await completeWorkout(f.db, f.actor, input);
  expect(result).toEqual({
    ok: true,
    data: {
      session: { id: s.sessionId, state: "COMPLETED", version: 3 },
      resultVersion: 3,
      replayed: false,
    },
  });
  const after = await snapshot(s);
  expect(await activeWorkout(f.db, f.actor, { context: s.context })).toEqual({
    ok: true,
    data: null,
  });
  expect(
    (
      await readWorkout(f.db, f.actor, {
        context: s.context,
        sessionId: s.sessionId,
      })
    ).ok,
  ).toBe(false);
  expect(after.slots).toEqual(before.slots);
  expect(after.generation).toBe(before.generation);
  expect(after.parent).toMatchObject({
    program_id: before.parent.program_id,
    revision_id: before.parent.revision_id,
    day_id: before.parent.day_id,
  });
  expect(after.parent.ended_at).not.toBeNull();
  expect(after.receipts).toHaveLength(before.receipts.length + 1);
  expect(await completeWorkout(f.db, f.actor, input)).toMatchObject({
    ok: true,
    data: { replayed: true, resultVersion: 3 },
  });
  expect(await snapshot(s)).toEqual(after);
});
for (const [statuses, reason] of [
  [["COMPLETED", "PENDING", "SKIPPED"], "unresolvedSets"],
  [["SKIPPED", "SKIPPED", "SKIPPED"], "noCompletedSets"],
  [["COMPLETED", "SKIPPED", "COMPLETED"], "skippedAcknowledgementRequired"],
] as const)
  it(
    "rejects " + reason + " at issuance and at mutation admission",
    async () => {
      const s = await started();
      await resolved(s, [...statuses]);
      const before = await snapshot(s),
        issue = {
          context: s.context,
          sessionId: s.sessionId,
          sessionVersion: 2,
          skippedSetsAcknowledged: false,
        };
      expect(await issueWorkoutComplete(f.db, f.actor, issue)).toMatchObject({
        ok: false,
        error: { fieldErrors: { [reason]: ["conflict"] } },
      });
      const c = verifyLifecycleTicket(
        (await authority(s, "CANCEL", 2)).ticket,
        f.actor,
        "CANCEL",
      )!;
      const signed = signLifecycleTicket({
        protocol: c.protocol,
        key: c.key,
        operation: "COMPLETE",
        requestId: c.requestId,
        sessionId: c.sessionId,
        ownerBinding: c.ownerBinding,
        authBinding: c.authBinding,
        sessionVersion: 2,
        issuedAt: c.issuedAt,
        expiresAt: c.expiresAt,
        skippedSetsAcknowledged: false,
      });
      expect(
        await completeWorkout(f.db, f.actor, {
          context: s.context,
          ticket: signed,
          skippedSetsAcknowledged: false,
        }),
      ).toMatchObject({
        ok: false,
        error: { fieldErrors: { [reason]: ["conflict"] } },
      });
      expect(await snapshot(s)).toEqual(before);
    },
  );
it("binds skipped acknowledgement to the ticket and receipt digest", async () => {
  const s = await started();
  await resolved(s, ["COMPLETED", "SKIPPED", "COMPLETED"]);
  const input = await authority(s, "COMPLETE", 2, true),
    before = await snapshot(s);
  expect(
    await completeWorkout(f.db, f.actor, {
      ...input,
      skippedSetsAcknowledged: false,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { confirmationMismatch: ["conflict"] } },
  });
  expect(await snapshot(s)).toEqual(before);
  data(await completeWorkout(f.db, f.actor, input));
  const after = await snapshot(s);
  expect(after.parent.skipped_sets_acknowledged).toBe(true);
  expect(
    await completeWorkout(f.db, f.actor, {
      ...input,
      skippedSetsAcknowledged: false,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { requestKeyReused: ["conflict"] } },
  });
  expect(await snapshot(s)).toEqual(after);
});
it("cancels without erasing completed or pending facts and enforces terminal immutability in application and SQL", async () => {
  const s = await started();
  const save = await resolved(s, ["COMPLETED", "PENDING", "SKIPPED"]);
  const input = await authority(s, "CANCEL", 2),
    other = await authority(s, "CANCEL", 2),
    before = await snapshot(s);
  data(await cancelWorkout(f.db, f.actor, input));
  const after = await snapshot(s);
  expect(after.slots).toEqual(before.slots);
  expect(after.generation).toBe(before.generation);
  expect(await cancelWorkout(f.db, f.actor, input)).toMatchObject({
    ok: true,
    data: { replayed: true },
  });
  expect(await cancelWorkout(f.db, f.actor, other)).toMatchObject({
    ok: false,
    error: { fieldErrors: { terminalSession: ["conflict"] } },
  });
  expect(await saveWorkoutExercise(f.db, f.actor, save)).toMatchObject({
    ok: true,
    data: { replayed: true, session: { state: "CANCELLED" } },
  });
  const saveClaims = verifySaveTicket(save.ticket, f.actor)!;
  expect(
    await saveWorkoutExercise(f.db, f.actor, {
      ...save,
      ticket: signSaveTicket({
        ...saveClaims,
        requestId: randomUUID(),
        sessionVersion: 3,
      }),
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { terminalSession: ["conflict"] } },
  });
  for (const state of ["IN_PROGRESS", "COMPLETED", "CANCELLED"])
    await expect(
      f.pool.query(
        "UPDATE workout_session SET state=$2,version=version+1 WHERE id=$1",
        [s.sessionId, state],
      ),
    ).rejects.toMatchObject({ code: "23514" });
  await expect(
    f.pool.query(
      "UPDATE workout_session_set SET reps=2 WHERE session_id=$1 AND set_ordinal=1",
      [s.sessionId],
    ),
  ).rejects.toMatchObject({ code: "23514" });
  expect(await snapshot(s)).toEqual(after);
});
for (const state of ["COMPLETE", "CANCEL"] as const)
  it(
    "physically deletes " +
      state +
      " aggregate, preserves unrelated work/source and reconciles exact Delete minimally",
    async () => {
      const s = await started(),
        version = await terminal(s, state),
        input = await authority(s, "DELETE", version);
      const otherTicket = await authority(s, "DELETE", version);
      const unrelated = await started(),
        unrelatedBefore = await snapshot(unrelated);
      const source = (
        await f.pool.query(
          "SELECT row_to_json(p) p FROM program_revision p WHERE id=(SELECT revision_id FROM workout_session WHERE id=$1)",
          [s.sessionId],
        )
      ).rows;
      const before = await snapshot(s);
      expect(await deleteWorkout(f.db, f.actor, input)).toEqual({
        ok: true,
        data: { deleted: true, replayed: false },
      });
      const after = await snapshot(s);
      expect(after.parent).toBeNull();
      expect(after.slots).toBeNull();
      expect(BigInt(after.generation)).toBe(BigInt(before.generation) + 1n);
      expect(after.receipts).toHaveLength(1);
      expect(after.receipts[0]).toMatchObject({
        operation: "DELETE",
        outcome: "DELETED",
        live_session_id: null,
        result_version: null,
        result_state: null,
      });
      expect(
        new Date(after.receipts[0].retain_until).getTime() -
          new Date(after.receipts[0].created_at).getTime(),
      ).toBeGreaterThanOrEqual(86400000);
      expect(await deleteWorkout(f.db, f.actor, input)).toEqual({
        ok: true,
        data: { deleted: true, replayed: true },
      });
      expect(await snapshot(s)).toEqual(after);
      expect(await deleteWorkout(f.db, f.actor, otherTicket)).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      const currentOther = await snapshot(unrelated);
      expect(currentOther.parent).toEqual(unrelatedBefore.parent);
      expect(currentOther.slots).toEqual(unrelatedBefore.slots);
      expect(currentOther.receipts).toEqual(unrelatedBefore.receipts);
      expect(
        (
          await f.pool.query(
            "SELECT row_to_json(p) p FROM program_revision p WHERE id=$1",
            [before.parent.revision_id],
          )
        ).rows,
      ).toEqual(source);
      const oldStart = await startWorkout(f.db, f.actor, {
        context: s.context,
        ticket: s.startTicket,
      });
      expect(oldStart.ok && oldStart.data.session.id === s.sessionId).toBe(
        false,
      );
      expect((await snapshot(s)).parent).toBeNull();
    },
  );
it("requires explicit exact cancellation/deletion confirmation and rejects unfinished deletion", async () => {
  const s = await started(),
    before = await snapshot(s);
  for (const confirmed of [undefined, false, "true", 1]) {
    const issue = {
      context: s.context,
      sessionId: s.sessionId,
      sessionVersion: 1,
      confirmed,
    };
    for (const fn of [issueWorkoutCancel, issueWorkoutDelete])
      expect(await fn(f.db, f.actor, issue)).toMatchObject({
        ok: false,
        error: { code: "VALIDATION_FAILED" },
      });
    for (const fn of [cancelWorkout, deleteWorkout])
      expect(
        await fn(f.db, f.actor, {
          context: s.context,
          ticket: "opaque",
          confirmed,
        }),
      ).toMatchObject({ ok: false, error: { code: "VALIDATION_FAILED" } });
  }
  expect(
    await issueWorkoutDelete(f.db, f.actor, {
      context: s.context,
      sessionId: s.sessionId,
      sessionVersion: 1,
      confirmed: true,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { activeSession: ["conflict"] } },
  });
  const c = verifyLifecycleTicket(
    (await authority(s, "CANCEL", 1)).ticket,
    f.actor,
    "CANCEL",
  )!;
  expect(
    await deleteWorkout(f.db, f.actor, {
      context: s.context,
      ticket: signLifecycleTicket({
        ...c,
        operation: "DELETE",
        confirmed: true,
      }),
      confirmed: true,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { activeSession: ["conflict"] } },
  });
  expect(await snapshot(s)).toEqual(before);
});
for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  it(
    operation +
      " denies anonymous, foreign staff, account-session switch and stale render authority",
    async () => {
      const s = await started();
      await resolved(s);
      if (operation === "DELETE")
        data(
          await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
        );
      const version = operation === "DELETE" ? 3 : 2,
        input = await authority(s, operation, version),
        before = await snapshot(s);
      expect(await services[operation](f.db, null, input)).toMatchObject({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
      expect(
        (
          await services[operation](f.db, f.actor, {
            ...input,
            context: "0".repeat(64),
          })
        ).ok,
      ).toBe(false);
      for (const role of ["USER", "ADMIN", "SUPERADMIN"] as const) {
        const actor = await foreignActor(role),
          context = renderContext(actor);
        const issue = {
          context,
          sessionId: s.sessionId,
          sessionVersion: version,
          ...(operation === "COMPLETE"
            ? { skippedSetsAcknowledged: false }
            : { confirmed: true }),
        };
        const foreign = await issuers[operation](f.db, actor, issue);
        expect(foreign).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
        expect(
          await issuers[operation](f.db, actor, {
            ...issue,
            sessionId: randomUUID(),
          }),
        ).toEqual(foreign);
        expect(
          await services[operation](f.db, actor, { ...input, context }),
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
      expect(
        await services[operation](f.db, other, {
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
    },
  );
for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  it(
    operation +
      " rejects cross-operation, wrong-version/target, future, expired and tampered authority",
    async () => {
      const s = await started();
      await resolved(s);
      if (operation === "DELETE")
        data(
          await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
        );
      const version = operation === "DELETE" ? 3 : 2,
        input = await authority(s, operation, version),
        c = verifyLifecycleTicket(input.ticket, f.actor, operation)!,
        before = await snapshot(s),
        now = Date.now();
      for (const change of [
        { sessionVersion: version - 1 },
        { sessionId: randomUUID() },
        { issuedAt: now + 3600000, expiresAt: now + 7200000 },
        { issuedAt: now - 2000, expiresAt: now - 1000 },
      ]) {
        expect(
          (
            await services[operation](f.db, f.actor, {
              ...input,
              ticket: signLifecycleTicket({ ...c, ...change }),
            })
          ).ok,
        ).toBe(false);
      }
      expect(
        (
          await services[operation](f.db, f.actor, {
            ...input,
            ticket: input.ticket.slice(0, -1) + "z",
          })
        ).ok,
      ).toBe(false);
      for (const other of ["COMPLETE", "CANCEL", "DELETE"] as const)
        if (other !== operation)
          expect(
            (
              await services[other](f.db, f.actor, {
                context: s.context,
                ticket: input.ticket,
                ...(other === "COMPLETE"
                  ? { skippedSetsAcknowledged: false }
                  : { confirmed: true }),
              })
            ).ok,
          ).toBe(false);
      expect(await snapshot(s)).toEqual(before);
    },
  );

it("serializes competing COMPLETE/CANCEL with one terminal winner and one receipt", async () => {
  const s = await started();
  await resolved(s);
  const complete = await authority(s, "COMPLETE", 2),
    cancel = await authority(s, "CANCEL", 2),
    before = await snapshot(s),
    c = await f.pool.connect();
  const jobs: Promise<unknown>[] = [];
  try {
    const pid = await hold(c, "auth_user", f.uid);
    jobs.push(
      completeWorkout(f.db, f.actor, complete),
      cancelWorkout(f.db, f.actor, cancel),
    );
    await blocked(pid, 2);
    await c.query("COMMIT");
    const results = (await Promise.all(jobs)) as Awaited<
      ReturnType<typeof completeWorkout>
    >[];
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toMatchObject([
      { ok: false, error: { fieldErrors: { terminalSession: ["conflict"] } } },
    ]);
    const after = await snapshot(s);
    expect(after.parent.version).toBe(3);
    expect(after.receipts).toHaveLength(before.receipts.length + 1);
    expect(after.slots).toEqual(before.slots);
    expect(after.generation).toBe(before.generation);
  } finally {
    await c.query("ROLLBACK");
    await Promise.all(jobs);
    c.release();
  }
});
for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  it(
    operation + " concurrent identical requests persist once and replay once",
    async () => {
      const s = await started();
      await resolved(s);
      if (operation === "DELETE")
        data(
          await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
        );
      const version = operation === "DELETE" ? 3 : 2,
        input = await authority(s, operation, version),
        before = await snapshot(s),
        c = await f.pool.connect();
      const jobs: Promise<unknown>[] = [];
      try {
        const pid = await hold(c, "auth_user", f.uid);
        jobs.push(
          services[operation](f.db, f.actor, input),
          services[operation](f.db, f.actor, input),
        );
        await blocked(pid, 2);
        await c.query("COMMIT");
        const results = await Promise.all(jobs);
        expect(results).toEqual(
          expect.arrayContaining([
            { ok: true, data: expect.objectContaining({ replayed: false }) },
            { ok: true, data: expect.objectContaining({ replayed: true }) },
          ]),
        );
        const after = await snapshot(s);
        if (operation === "DELETE") {
          expect(after.parent).toBeNull();
          expect(after.receipts).toHaveLength(1);
          expect(BigInt(after.generation)).toBe(BigInt(before.generation) + 1n);
        } else {
          expect(after.parent.version).toBe(version + 1);
          expect(after.receipts).toHaveLength(before.receipts.length + 1);
          expect(after.generation).toBe(before.generation);
        }
      } finally {
        await c.query("ROLLBACK");
        await Promise.all(jobs);
        c.release();
      }
    },
  );
for (const operation of ["COMPLETE", "CANCEL"] as const)
  for (const first of ["SAVE", "TERMINAL"] as const)
    it(
      first + " wins observed serialization against " + operation,
      async () => {
        const s = await started();
        await resolved(s);
        const terminalInput = await authority(s, operation, 2),
          saveTicket = await ticket(s, 2);
        const save = () =>
          saveWorkoutExercise(f.db, f.actor, {
            ...saveTicket,
            sets: [
              { ...completed("reps", 1), reps: 5 },
              completed("reps", 2),
              completed("reps", 3),
            ],
          });
        const end = () => services[operation](f.db, f.actor, terminalInput);
        const c = await f.pool.connect();
        const jobs: Promise<unknown>[] = [];
        try {
          const pid = await hold(c, "auth_user", f.uid);
          jobs.push(first === "SAVE" ? save() : end());
          await blocked(pid);
          jobs.push(first === "SAVE" ? end() : save());
          await blocked(pid, 2);
          await c.query("COMMIT");
          const [winner, loser] = (await Promise.all(jobs)) as Awaited<
            ReturnType<typeof completeWorkout>
          >[];
          expect(winner!.ok).toBe(true);
          expect(loser).toMatchObject({
            ok: false,
            error: {
              fieldErrors: {
                [first === "SAVE" ? "staleVersion" : "terminalSession"]: [
                  "conflict",
                ],
              },
            },
          });
          const after = await snapshot(s);
          expect(after.parent.version).toBe(3);
          expect(after.parent.state).toBe(
            first === "SAVE"
              ? "IN_PROGRESS"
              : operation === "COMPLETE"
                ? "COMPLETED"
                : "CANCELLED",
          );
          expect(after.slots[0].reps).toBe(first === "SAVE" ? 5 : 0);
        } finally {
          await c.query("ROLLBACK");
          await Promise.all(jobs);
          c.release();
        }
      },
    );
for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  it(
    operation + " loses identity serialization to revocation with no effects",
    async () => {
      const s = await started();
      await resolved(s);
      if (operation === "DELETE")
        data(
          await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
        );
      const input = await authority(
          s,
          operation,
          operation === "DELETE" ? 3 : 2,
        ),
        before = await snapshot(s);
      expect(
        await queued<unknown>(
          s,
          "auth_user",
          () => services[operation](f.db, f.actor, input),
          async (c) => {
            await c.query("DELETE FROM auth_session WHERE id=$1", [
              f.actor.sessionId,
            ]);
          },
        ),
      ).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
      expect(await snapshot(s)).toEqual(before);
    },
  );
for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  for (const expiry of ["ticket", "session", "replay"] as const)
    it(
      operation +
        " rechecks " +
        expiry +
        " expiry after observed parent/identity wait",
      async () => {
        const s = await started();
        await resolved(s);
        if (operation === "DELETE")
          data(
            await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
          );
        const input = await authority(
            s,
            operation,
            operation === "DELETE" ? 3 : 2,
          ),
          claims = verifyLifecycleTicket(input.ticket, f.actor, operation)!;
        const now = Date.now(),
          expires = now + 1800;
        if (expiry !== "session")
          input.ticket = signLifecycleTicket({
            ...claims,
            issuedAt: now - 1000,
            expiresAt: expires,
          });
        else
          await f.pool.query(
            "UPDATE auth_session SET expires_at=$2 WHERE id=$1",
            [f.actor.sessionId, new Date(expires)],
          );
        if (expiry === "replay")
          expect((await services[operation](f.db, f.actor, input)).ok).toBe(
            true,
          );
        const before = await snapshot(s),
          c = await f.pool.connect();
        let job: Promise<unknown> | undefined;
        try {
          const pid = await hold(
            c,
            operation === "DELETE" && expiry === "replay"
              ? "auth_user"
              : "workout_session",
            operation === "DELETE" && expiry === "replay" ? f.uid : s.sessionId,
          );
          job = services[operation](f.db, f.actor, input);
          await blocked(pid);
          while (
            !(
              await c.query(
                "SELECT clock_timestamp()>$1::timestamptz expired",
                [new Date(expires)],
              )
            ).rows[0].expired
          ) {}
          await c.query("COMMIT");
          expect(await job).toMatchObject(
            expiry === "session"
              ? { ok: false, error: { code: "UNAUTHENTICATED" } }
              : {
                  ok: false,
                  error: { fieldErrors: { ticketExpired: ["conflict"] } },
                },
          );
          expect(await snapshot(s)).toEqual(before);
        } finally {
          await c.query("ROLLBACK");
          await job;
          c.release();
        }
      },
    );
for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  for (const stage of ["write", "receipt", "commit"] as const)
    it(
      operation +
        " rolls back full aggregate, receipts and generation after " +
        stage +
        " failure",
      async () => {
        const s = await started();
        await resolved(s);
        if (operation === "DELETE")
          data(
            await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
          );
        const input = await authority(
            s,
            operation,
            operation === "DELETE" ? 3 : 2,
          ),
          before = await snapshot(s);
        const table =
          stage === "receipt"
            ? "workout_mutation_receipt"
            : stage === "write" && operation === "DELETE"
              ? "workout_session_set"
              : "workout_session";
        const event =
          stage === "receipt"
            ? "INSERT"
            : operation === "DELETE"
              ? "DELETE"
              : "UPDATE";
        await f.pool.query(
          "CREATE FUNCTION public.s6e_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'private SQL payload' USING ERRCODE='23514'; END $$",
        );
        await f.pool.query(
          stage === "commit"
            ? "CREATE CONSTRAINT TRIGGER zz_s6e_fail AFTER " +
                event +
                " ON " +
                table +
                " DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.s6e_fail()"
            : "CREATE TRIGGER zz_s6e_fail BEFORE " +
                event +
                " ON " +
                table +
                " FOR EACH ROW EXECUTE FUNCTION public.s6e_fail()",
        );
        const log = vi.spyOn(console, "info").mockImplementation(() => {});
        try {
          expect(await services[operation](f.db, f.actor, input)).toEqual({
            ok: false,
            error: { code: "DEPENDENCY_UNAVAILABLE" },
          });
          expect(await snapshot(s)).toEqual(before);
          expect(log).toHaveBeenCalledExactlyOnceWith(expect.any(String));
          expect(JSON.parse(log.mock.calls[0]![0])).toEqual({
            requestId: verifyLifecycleTicket(input.ticket, f.actor, operation)!
              .requestId,
            operation: "workouts." + operation.toLowerCase(),
            status: "failed",
            category: "dependency",
            failureKind: "check",
          });
        } finally {
          log.mockRestore();
          await f.pool.query("DROP TRIGGER zz_s6e_fail ON " + table);
          await f.pool.query("DROP FUNCTION public.s6e_fail()");
        }
        expect((await services[operation](f.db, f.actor, input)).ok).toBe(true);
      },
    );
for (const operation of ["COMPLETE", "CANCEL"] as const)
  it(
    operation +
      " and a new START preserve one unfinished invariant and generation",
    async () => {
      const s = await started();
      await resolved(s);
      const end = await authority(s, operation, 2),
        before = await snapshot(s);
      data(await services[operation](f.db, f.actor, end));
      const next = await started(),
        after = await snapshot(s);
      expect(after.parent.state).toBe(
        operation === "COMPLETE" ? "COMPLETED" : "CANCELLED",
      );
      expect((await snapshot(next)).parent.state).toBe("IN_PROGRESS");
      expect(BigInt(after.generation)).toBe(BigInt(before.generation) + 1n);
      expect(
        (
          await f.pool.query(
            "SELECT count(*)::int n FROM workout_session WHERE owner_id=$1 AND state='IN_PROGRESS'",
            [f.uid],
          )
        ).rows[0].n,
      ).toBe(1);
    },
  );
it("raw child-first NOWAIT remains compatible with parent-first COMPLETE", async () => {
  const s = await started();
  await resolved(s);
  const input = await authority(s, "COMPLETE", 2),
    c = await f.pool.connect();
  let ending: Promise<unknown> | undefined;
  try {
    await c.query("BEGIN");
    await c.query(
      "SELECT set_ordinal FROM workout_session_set WHERE session_id=$1 AND set_ordinal=1 FOR UPDATE",
      [s.sessionId],
    );
    const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
    ending = completeWorkout(f.db, f.actor, input);
    // COMPLETE needs no child row lock; it may finish before raw mutation. Either terminal
    // guard or NOWAIT must reject the raw writer, never overwrite committed facts.
    const result = await ending;
    expect(result).toMatchObject({ ok: true });
    await expect(
      c.query(
        "UPDATE workout_session_set SET reps=9 WHERE session_id=$1 AND set_ordinal=1",
        [s.sessionId],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    expect(pid).toBeGreaterThan(0);
  } finally {
    await c.query("ROLLBACK");
    await ending;
    c.release();
  }
});

it("ordinary USER lifecycle needs no staff capability", async () => {
  await f.pool.query(
    "DELETE FROM user_role WHERE user_id=$1 AND role='ADMIN'",
    [f.uid],
  );
  try {
    const actor = await resolveActor(f.db, async () => f.actor);
    expect(actor?.roles).toEqual(["USER"]);
    const s = await started();
    await resolved(s);
    data(await completeWorkout(f.db, actor, await authority(s, "COMPLETE", 2)));
    expect(
      await deleteWorkout(f.db, actor, await authority(s, "DELETE", 3)),
    ).toMatchObject({ ok: true, data: { deleted: true } });
  } finally {
    await f.pool.query(
      "INSERT INTO user_role(user_id,role) VALUES($1,'ADMIN') ON CONFLICT DO NOTHING",
      [f.uid],
    );
  }
});
it("deletion removes ordinary replay authority and persistent G rejects the old START without an unfinished-session shortcut", async () => {
  const s = await started(),
    save = await resolved(s),
    end = await authority(s, "COMPLETE", 2);
  data(await completeWorkout(f.db, f.actor, end));
  data(await deleteWorkout(f.db, f.actor, await authority(s, "DELETE", 3)));
  const before = await snapshot(s);
  expect(await completeWorkout(f.db, f.actor, end)).toEqual({
    ok: false,
    error: { code: "NOT_FOUND" },
  });
  expect(await saveWorkoutExercise(f.db, f.actor, save)).toEqual({
    ok: false,
    error: { code: "NOT_FOUND" },
  });
  expect(
    await startWorkout(f.db, f.actor, {
      context: s.context,
      ticket: s.startTicket,
    }),
  ).toMatchObject({
    ok: false,
    error: { fieldErrors: { staleGeneration: ["conflict"] } },
  });
  expect(await snapshot(s)).toEqual(before);
  const next = await started();
  expect(next.sessionId).not.toBe(s.sessionId);
});
for (const deleteFirst of [false, true])
  it(
    "DELETE versus committed terminal replay, delete first=" + deleteFirst,
    async () => {
      const s = await started(),
        end = await authority(s, "CANCEL", 1);
      data(await cancelWorkout(f.db, f.actor, end));
      const remove = await authority(s, "DELETE", 2),
        c = await f.pool.connect(),
        before = await snapshot(s);
      const jobs: Promise<unknown>[] = [];
      try {
        const pid = await hold(c, "auth_user", f.uid);
        jobs.push(
          deleteFirst
            ? deleteWorkout(f.db, f.actor, remove)
            : cancelWorkout(f.db, f.actor, end),
        );
        await blocked(pid);
        jobs.push(
          deleteFirst
            ? cancelWorkout(f.db, f.actor, end)
            : deleteWorkout(f.db, f.actor, remove),
        );
        await blocked(pid, 2);
        await c.query("COMMIT");
        const [first, second] = await Promise.all(jobs);
        expect(first).toMatchObject({ ok: true });
        expect(second).toMatchObject(
          deleteFirst
            ? { ok: false, error: { code: "NOT_FOUND" } }
            : { ok: true, data: { deleted: true } },
        );
        const after = await snapshot(s);
        expect(after.parent).toBeNull();
        expect(after.receipts).toHaveLength(1);
        expect(BigInt(after.generation)).toBe(BigInt(before.generation) + 1n);
      } finally {
        await c.query("ROLLBACK");
        await Promise.all(jobs);
        c.release();
      }
    },
  );
for (const issueFirst of [false, true])
  it(
    "new START issuance races cancellation, issue first=" + issueFirst,
    async () => {
      const s = await started(),
        end = await authority(s, "CANCEL", 1),
        c = await f.pool.connect();
      const issue = () =>
        issueWorkoutStart(f.db, f.actor, {
          context: s.context,
          programId: s.program.id,
          programVersion: s.program.version,
          dayId: s.plan.days[0]!.id,
        });
      let issuance: ReturnType<typeof issue> | undefined,
        ending: ReturnType<typeof cancelWorkout> | undefined;
      try {
        const pid = await hold(c, "auth_user", f.uid);
        if (issueFirst) issuance = issue();
        else ending = cancelWorkout(f.db, f.actor, end);
        await blocked(pid);
        if (issueFirst) ending = cancelWorkout(f.db, f.actor, end);
        else issuance = issue();
        await blocked(pid, 2);
        await c.query("COMMIT");
        expect(await ending).toMatchObject({
          ok: true,
          data: { session: { state: "CANCELLED" } },
        });
        const issued = data(await issuance!);
        expect(issued.kind).toBe(issueFirst ? "resume" : "ticket");
        const fresh = issued.kind === "ticket" ? issued : data(await issue());
        if (fresh.kind !== "ticket")
          throw new Error("Expected new intentional START authority");
        expect(
          await startWorkout(f.db, f.actor, {
            context: s.context,
            ticket: fresh.ticket,
          }),
        ).toMatchObject({
          ok: true,
          data: { kind: "started", session: { state: "IN_PROGRESS" } },
        });
        expect(
          (
            await f.pool.query(
              "SELECT count(*)::int n FROM workout_session WHERE owner_id=$1 AND state='IN_PROGRESS'",
              [f.uid],
            )
          ).rows[0].n,
        ).toBe(1);
      } finally {
        await c.query("ROLLBACK");
        await issuance;
        await ending;
        c.release();
      }
    },
  );
it("raw child-first DELETE contention fails NOWAIT without a parent/child deadlock", async () => {
  const s = await started();
  await terminal(s);
  const input = await authority(s, "DELETE", 2),
    c = await f.pool.connect();
  let removing: ReturnType<typeof deleteWorkout> | undefined;
  try {
    await c.query("BEGIN");
    await c.query(
      "SELECT set_ordinal FROM workout_session_set WHERE session_id=$1 AND set_ordinal=1 FOR UPDATE",
      [s.sessionId],
    );
    const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
    removing = deleteWorkout(f.db, f.actor, input);
    await blocked(pid);
    await expect(
      c.query(
        "UPDATE workout_session_set SET status='SKIPPED' WHERE session_id=$1 AND set_ordinal=1",
        [s.sessionId],
      ),
    ).rejects.toMatchObject({ code: "55P03" });
    await c.query("ROLLBACK");
    expect(await removing).toEqual({
      ok: true,
      data: { deleted: true, replayed: false },
    });
  } finally {
    await c.query("ROLLBACK");
    await removing;
    c.release();
  }
});
it("lifecycle and unexpired ordinary-receipt cascades work as a genuine restricted runtime LOGIN", async () => {
  const role = "apexpro_test_s6e_" + randomUUID().replaceAll("-", ""),
    password = randomUUID(),
    url = new URL(f.url);
  let runtime: ReturnType<typeof createDatabase> | undefined;
  try {
    await f.pool.query(
      'CREATE ROLE "' +
        role +
        '" LOGIN PASSWORD ' +
        "'" +
        password +
        "'" +
        " NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS",
    );
    await f.pool.query('GRANT USAGE ON SCHEMA public TO "' + role + '"');
    await f.pool.query(
      'GRANT SELECT ON ALL TABLES IN SCHEMA public TO "' + role + '"',
    );
    await f.pool.query('GRANT UPDATE(id) ON auth_user TO "' + role + '"');
    await f.pool.query(
      'GRANT INSERT,UPDATE,DELETE ON workout_session TO "' + role + '"',
    );
    await f.pool.query(
      'GRANT INSERT,UPDATE ON workout_session_set TO "' + role + '"',
    );
    await f.pool.query(
      'GRANT INSERT ON workout_mutation_receipt TO "' + role + '"',
    );
    await f.pool.query(
      'GRANT EXECUTE ON FUNCTION public.workout_initialize_owner(uuid) TO "' +
        role +
        '"',
    );
    url.username = role;
    url.password = password;
    runtime = createDatabase(url.href);
    expect(
      (await runtime.pool.query("SELECT current_user,session_user")).rows,
    ).toEqual([{ current_user: role, session_user: role }]);
    for (const operation of ["COMPLETE", "CANCEL"] as const) {
      const s = await started();
      await resolved(s);
      const evidence =
        operation === "COMPLETE"
          ? { skippedSetsAcknowledged: false }
          : { confirmed: true as const };
      const t = data(
        await issuers[operation](runtime.db, f.actor, {
          context: s.context,
          sessionId: s.sessionId,
          sessionVersion: 2,
          ...evidence,
        }),
      );
      data(
        await services[operation](runtime.db, f.actor, {
          context: s.context,
          ticket: t.ticket,
          ...evidence,
        }),
      );
      const d = data(
        await issueWorkoutDelete(runtime.db, f.actor, {
          context: s.context,
          sessionId: s.sessionId,
          sessionVersion: 3,
          confirmed: true,
        }),
      );
      await expect(
        runtime.pool.query(
          "DELETE FROM workout_session_set WHERE session_id=$1",
          [s.sessionId],
        ),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        runtime.pool.query(
          "DELETE FROM workout_mutation_receipt WHERE target_session_id=$1",
          [s.sessionId],
        ),
      ).rejects.toMatchObject({ code: "42501" });
      const input = { context: s.context, ticket: d.ticket, confirmed: true };
      expect(await deleteWorkout(runtime.db, f.actor, input)).toEqual({
        ok: true,
        data: { deleted: true, replayed: false },
      });
      expect(await deleteWorkout(runtime.db, f.actor, input)).toEqual({
        ok: true,
        data: { deleted: true, replayed: true },
      });
      const after = await snapshot(s);
      expect(after.slots).toBeNull();
      expect(after.receipts).toHaveLength(1);
    }
    await expect(
      runtime.pool.query("SELECT public.workout_cleanup_receipts($1,1)", [
        f.uid,
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      runtime.pool.query("UPDATE workout_owner_state SET start_generation=0"),
    ).rejects.toMatchObject({ code: "42501" });
  } finally {
    await runtime?.pool.end();
    await f.pool.query('DROP OWNED BY "' + role + '"');
    await f.pool.query('DROP ROLE "' + role + '"');
  }
});

for (const operation of ["COMPLETE", "CANCEL", "DELETE"] as const)
  it(
    operation +
      " replay requires original intent and current identity even after success",
    async () => {
      const s = await started();
      await resolved(s);
      if (operation === "DELETE")
        data(
          await cancelWorkout(f.db, f.actor, await authority(s, "CANCEL", 2)),
        );
      const input = await authority(
          s,
          operation,
          operation === "DELETE" ? 3 : 2,
        ),
        claims = verifyLifecycleTicket(input.ticket, f.actor, operation)!;
      expect((await services[operation](f.db, f.actor, input)).ok).toBe(true);
      const before = await snapshot(s);
      // Same request identity, differently signed immutable intent is never reconciled.
      for (const change of [
        { sessionVersion: claims.sessionVersion + 1 },
        ...(operation === "DELETE" ? [{ sessionId: randomUUID() }] : []),
      ]) {
        expect(
          await services[operation](f.db, f.actor, {
            ...input,
            ticket: signLifecycleTicket({ ...claims, ...change }),
          }),
        ).toMatchObject({
          ok: false,
          error: { fieldErrors: { requestKeyReused: ["conflict"] } },
        });
      }
      await f.pool.query("DELETE FROM auth_session WHERE id=$1", [
        f.actor.sessionId,
      ]);
      expect(await services[operation](f.db, f.actor, input)).toMatchObject({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
      expect(await snapshot(s)).toEqual(before);
    },
  );

for (const operation of ["CANCEL", "DELETE"] as const)
  it(
    operation + " rolls back when a trigger suppresses the exact parent write",
    async () => {
      const s = await started();
      if (operation === "DELETE") await terminal(s);
      const input = await authority(
          s,
          operation,
          operation === "DELETE" ? 2 : 1,
        ),
        before = await snapshot(s);
      await f.pool.query(
        "CREATE FUNCTION public.s6e_suppress() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$",
      );
      await f.pool.query(
        "CREATE TRIGGER zz_s6e_suppress BEFORE " +
          (operation === "DELETE" ? "DELETE" : "UPDATE") +
          " ON workout_session FOR EACH ROW EXECUTE FUNCTION public.s6e_suppress()",
      );
      try {
        expect(await services[operation](f.db, f.actor, input)).toEqual({
          ok: false,
          error: { code: "DEPENDENCY_UNAVAILABLE" },
        });
        expect(await snapshot(s)).toEqual(before);
      } finally {
        await f.pool.query("DROP TRIGGER zz_s6e_suppress ON workout_session");
        await f.pool.query("DROP FUNCTION public.s6e_suppress()");
      }
    },
  );
it("DELETE expiry during an observed cascading-slot wait restores parent, slots, ordinary receipts and generation", async () => {
  const s = await started();
  await terminal(s);
  const input = await authority(s, "DELETE", 2),
    claims = verifyLifecycleTicket(input.ticket, f.actor, "DELETE")!;
  const now = Date.now(),
    expires = now + 1800;
  input.ticket = signLifecycleTicket({
    ...claims,
    issuedAt: now - 1000,
    expiresAt: expires,
  });
  const before = await snapshot(s),
    c = await f.pool.connect();
  let job: ReturnType<typeof deleteWorkout> | undefined;
  try {
    await c.query("BEGIN");
    await c.query(
      "SELECT set_ordinal FROM workout_session_set WHERE session_id=$1 AND set_ordinal=1 FOR UPDATE",
      [s.sessionId],
    );
    const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
    job = deleteWorkout(f.db, f.actor, input);
    await blocked(pid);
    while (
      !(
        await c.query("SELECT clock_timestamp()>$1::timestamptz expired", [
          new Date(expires),
        ])
      ).rows[0].expired
    ) {}
    await c.query("COMMIT");
    expect(await job).toMatchObject({
      ok: false,
      error: { fieldErrors: { ticketExpired: ["conflict"] } },
    });
    expect(await snapshot(s)).toEqual(before);
  } finally {
    await c.query("ROLLBACK");
    await job;
    c.release();
  }
});
