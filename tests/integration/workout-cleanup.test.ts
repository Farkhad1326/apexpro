import { randomUUID } from "node:crypto";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { expect, it, vi } from "vitest";
import {
  historicalMigrations,
  integrityFixture,
} from "./program-integrity-fixture";
import { createDatabase } from "@/db/client";
import { cleanupWorkoutReceipts } from "@/features/workouts/server/cleanup";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { planInput } from "@/features/programs/domain/contracts";
import {
  issueWorkoutStart,
  startWorkout,
  issueWorkoutCancel,
  cancelWorkout,
} from "@/features/workouts/server/service";
import { renderContext } from "@/server/auth/render-context";

vi.mock("@/server/config/env", async (original) => {
  const actual = await original<typeof import("@/server/config/env")>();
  return {
    ...actual,
    backendEnvironment: () => ({
      ...actual.env,
      DATABASE_URL: actual.env.DATABASE_TEST_URL!,
      AUTH_SECRET: "isolated-workout-cleanup-test-secret-32-characters",
    }),
  };
});

it("bounded operational LOGIN cleans only eligible receipts, rejects runtime authority, rolls back failures and serializes with lifecycle work", async () => {
  const old = historicalMigrations(16),
    f = await integrityFixture(old.folder);
  const role = `apexpro_test_s6e_cleanup_${randomUUID().replaceAll("-", "")}`,
    password = randomUUID();
  let operator: ReturnType<typeof createDatabase> | undefined;
  let runtime: ReturnType<typeof createDatabase> | undefined;
  const runtimeRole = `apexpro_test_s6e_runtime_${randomUUID().replaceAll("-", "")}`;
  try {
    // Historical seed before procedural guards, without altering installed triggers/receipts.
    await f.pool.query(
      "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,2)",
      [f.uid],
    );
    for (let i = 0; i < 4; i++)
      await f.pool.query(
        "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,created_at,retain_until) VALUES($1,$2,'DELETE',$3,$4,'DELETED',2,clock_timestamp()-interval '2 days'-interval '1 hour',clock_timestamp()-interval '2 days'+interval '1 hour',clock_timestamp()-interval '2 days',clock_timestamp()-interval '1 day')",
        [f.uid, randomUUID(), randomUUID(), "a".repeat(64)],
      );
    const retained = randomUUID();
    await f.pool.query(
      "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,created_at,retain_until) VALUES($1,$2,'DELETE',$3,$4,'DELETED',2,clock_timestamp()-interval '1 hour',clock_timestamp()+interval '1 hour',clock_timestamp(),clock_timestamp()+interval '1 day'+interval '1 second')",
      [f.uid, retained, randomUUID(), "b".repeat(64)],
    );
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    await f.pool.query(
      `CREATE ROLE "${role}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    await f.pool.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await f.pool.query(
      `GRANT EXECUTE ON FUNCTION public.workout_cleanup_receipts(uuid,integer) TO "${role}"`,
    );
    const url = new URL(f.url);
    url.username = role;
    url.password = password;
    operator = createDatabase(url.href);
    expect(
      (await operator.pool.query("SELECT current_user,session_user")).rows,
    ).toEqual([{ current_user: role, session_user: role }]);
    await f.pool.query(
      `CREATE ROLE "${runtimeRole}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    await f.pool.query(`GRANT USAGE ON SCHEMA public TO "${runtimeRole}"`);
    await f.pool.query(
      `GRANT EXECUTE ON FUNCTION public.workout_initialize_owner(uuid) TO "${runtimeRole}"`,
    );
    url.username = runtimeRole;
    runtime = createDatabase(url.href);
    const input = { ownerId: f.uid, batch: 2 };
    expect(await cleanupWorkoutReceipts(f.db, input)).toEqual({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    expect(await cleanupWorkoutReceipts(runtime.db, input)).toEqual({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    await expect(
      runtime.pool.query("SELECT public.workout_cleanup_receipts($1,2)", [
        f.uid,
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      operator.pool.query("DELETE FROM workout_mutation_receipt"),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      operator.pool.query("SELECT public.workout_initialize_owner($1)", [
        f.uid,
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    for (const bad of [
      { ...input, batch: 0 },
      { ...input, batch: 1001 },
      { ...input, batch: 1.5 },
      { ...input, operation: "DELETE" },
    ])
      expect(await cleanupWorkoutReceipts(operator.db, bad)).toEqual({
        ok: false,
        error: { code: "VALIDATION_FAILED" },
      });

    const plan = f.plan(),
      saved = await saveProgram(f.db, f.actor, null, planInput(plan));
    if (!saved.ok) throw new Error("Source fixture failed");
    const active = await transitionProgram(
      f.db,
      f.actor,
      saved.data,
      "activate",
    );
    if (!active.ok) throw new Error("Activation fixture failed");
    const context = renderContext(f.actor),
      issued = await issueWorkoutStart(f.db, f.actor, {
        context,
        programId: active.data.id,
        programVersion: active.data.version,
        dayId: plan.days[0]!.id,
      });
    if (!issued.ok || issued.data.kind !== "ticket")
      throw new Error("Start fixture failed");
    const start = await startWorkout(f.db, f.actor, {
      context,
      ticket: issued.data.ticket,
    });
    if (!start.ok) throw new Error("Start fixture failed");
    const sessionId = start.data.session.id;
    const snapshot = async () =>
      (
        await f.pool.query(
          "SELECT (SELECT jsonb_agg(to_jsonb(w)) FROM workout_session w) sessions,(SELECT jsonb_agg(to_jsonb(s) ORDER BY set_ordinal) FROM workout_session_set s) slots,(SELECT start_generation::text FROM workout_owner_state WHERE owner_id=$1) generation",
          [f.uid],
        )
      ).rows[0];
    const before = await snapshot();
    // A later-row failure must undo earlier cleanup deletions as well.
    const failRequest = (
      await f.pool.query(
        "SELECT request_id FROM workout_mutation_receipt WHERE retain_until<clock_timestamp() ORDER BY retain_until,request_id OFFSET 1 LIMIT 1",
      )
    ).rows[0].request_id;
    await f.pool.query(
      `CREATE FUNCTION public.s6e_cleanup_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF OLD.request_id='${failRequest}'::uuid THEN RAISE EXCEPTION 'sensitive cleanup SQL' USING ERRCODE='23514'; END IF; RETURN OLD; END $$`,
    );
    await f.pool.query(
      "CREATE TRIGGER zz_s6e_cleanup_fail BEFORE DELETE ON workout_mutation_receipt FOR EACH ROW EXECUTE FUNCTION public.s6e_cleanup_fail()",
    );
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      expect(await cleanupWorkoutReceipts(operator.db, input)).toEqual({
        ok: false,
        error: { code: "DEPENDENCY_UNAVAILABLE" },
      });
      expect(
        (
          await f.pool.query(
            "SELECT count(*)::int n FROM workout_mutation_receipt WHERE retain_until<clock_timestamp()",
          )
        ).rows[0].n,
      ).toBe(4);
      expect(JSON.parse(log.mock.calls[0]![0])).toMatchObject({
        operation: "workouts.cleanup",
        failureKind: "check",
      });
      expect(JSON.stringify(log.mock.calls)).not.toContain("sensitive");
    } finally {
      log.mockRestore();
      await f.pool.query(
        "DROP TRIGGER zz_s6e_cleanup_fail ON workout_mutation_receipt",
      );
      await f.pool.query("DROP FUNCTION public.s6e_cleanup_fail()");
    }
    const cancellation = await issueWorkoutCancel(f.db, f.actor, {
      context,
      sessionId,
      sessionVersion: 1,
      confirmed: true,
    });
    if (!cancellation.ok) throw new Error("Cancellation fixture failed");
    const c = await f.pool.connect();
    let cleaning: ReturnType<typeof cleanupWorkoutReceipts> | undefined;
    let ending: ReturnType<typeof cancelWorkout> | undefined;
    try {
      await c.query("BEGIN");
      await c.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [f.uid]);
      const pid = (await c.query("SELECT pg_backend_pid() pid")).rows[0].pid;
      cleaning = cleanupWorkoutReceipts(operator.db, input);
      ending = cancelWorkout(f.db, f.actor, {
        context,
        ticket: cancellation.data.ticket,
        confirmed: true,
      });
      const deadline = Date.now() + 5000;
      let observed = false;
      while (Date.now() < deadline) {
        const n = (
          await f.pool.query(
            "WITH RECURSIVE w(pid) AS (SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND $1=ANY(pg_blocking_pids(pid)) UNION SELECT a.pid FROM pg_stat_activity a JOIN w ON w.pid=ANY(pg_blocking_pids(a.pid)) WHERE a.datname=current_database()) SELECT count(*)::int n FROM w",
            [pid],
          )
        ).rows[0].n;
        if (n >= 2) {
          observed = true;
          break;
        }
      }
      expect(observed).toBe(true);
      await c.query("COMMIT");
      expect(await cleaning).toEqual({ ok: true, data: { removed: 2 } });
      expect(await ending).toMatchObject({
        ok: true,
        data: { session: { state: "CANCELLED", version: 2 } },
      });
    } finally {
      await c.query("ROLLBACK");
      await cleaning;
      await ending;
      c.release();
    }
    expect(await cleanupWorkoutReceipts(operator.db, input)).toEqual({
      ok: true,
      data: { removed: 2 },
    });
    expect(await cleanupWorkoutReceipts(operator.db, input)).toEqual({
      ok: true,
      data: { removed: 0 },
    });
    const after = await snapshot();
    expect(after.slots).toEqual(before.slots);
    expect(after.generation).toBe(before.generation);
    expect(after.sessions).toHaveLength(1);
    expect(after.sessions[0].state).toBe("CANCELLED");
    expect(
      (
        await f.pool.query(
          "SELECT request_id FROM workout_mutation_receipt WHERE request_id=$1",
          [retained],
        )
      ).rows,
    ).toHaveLength(1);
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int n FROM workout_mutation_receipt WHERE outcome='APPLIED'",
        )
      ).rows[0].n,
    ).toBe(2);
  } finally {
    await operator?.pool.end();
    await runtime?.pool.end();
    for (const name of [role, runtimeRole]) {
      await f.pool.query(`DROP OWNED BY "${name}"`);
      await f.pool.query(`DROP ROLE "${name}"`);
    }
    await f.close();
    old.close();
  }
});
