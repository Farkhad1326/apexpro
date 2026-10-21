import { randomUUID } from "node:crypto";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import {
  historicalMigrations,
  integrityFixture,
  type IntegrityFixture,
} from "./program-integrity-fixture";
import { createDatabase, type Database } from "@/db/client";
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

describe("cleanup credential privilege isolation", () => {
  let f: IntegrityFixture;
  let old: ReturnType<typeof historicalMigrations>;
  let operator: ReturnType<typeof createDatabase>;
  const role = `apexpro_test_cleanup_fix_${randomUUID().replaceAll("-", "")}`;
  const bridge = `${role}_b`;
  const createdRoles: string[] = [];
  let sessionId: string;
  let generationOwner: string;
  let cleanupOwner: string;
  const tables = [
    ["workout_owner_state", "start_generation"],
    ["workout_session", "state,version"],
    ["workout_session_set", "status"],
    ["workout_mutation_receipt", "request_id"],
  ] as const;
  const forbidden = { ok: false, error: { code: "FORBIDDEN" } };

  beforeAll(async () => {
    old = historicalMigrations(16);
    f = await integrityFixture(old.folder);
    // Eligible evidence makes an accidentally admitted cleanup observably destructive.
    // Seed before unchanged guards; never rewrite immutable receipts or disable triggers.
    await f.pool.query(
      "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,2)",
      [f.uid],
    );
    for (let i = 0; i < 4; i++)
      await f.pool.query(
        "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,created_at,retain_until) VALUES($1,$2,'DELETE',$3,$4,'DELETED',2,clock_timestamp()-interval '2 days'-interval '1 hour',clock_timestamp()-interval '2 days'+interval '1 hour',clock_timestamp()-interval '2 days',clock_timestamp()-interval '1 day')",
        [f.uid, randomUUID(), randomUUID(), "c".repeat(64)],
      );
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    const owners = (
      await f.pool.query(
        "SELECT p.oid::text, p.proname, r.rolname FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_roles r ON r.oid=p.proowner WHERE p.oid IN ('public.workout_initialize_owner(uuid)'::regprocedure,'public.workout_advance_generation()'::regprocedure,'public.workout_cleanup_receipts(uuid,integer)'::regprocedure)",
      )
    ).rows;
    expect(owners).toHaveLength(3);
    generationOwner = owners.find(
      (r) => r.proname === "workout_initialize_owner",
    ).rolname;
    cleanupOwner = owners.find(
      (r) => r.proname === "workout_cleanup_receipts",
    ).rolname;
    expect(generationOwner).not.toBe(cleanupOwner);
    const password = randomUUID();
    await f.pool.query(
      `CREATE ROLE "${role}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    createdRoles.push(role);
    await f.pool.query(
      `CREATE ROLE "${bridge}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    createdRoles.push(bridge);
    await f.pool.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await f.pool.query(
      `GRANT EXECUTE ON FUNCTION public.workout_cleanup_receipts(uuid,integer) TO "${role}"`,
    );
    // Read-only privileges must remain compatible with a legitimate operator.
    await f.pool.query(
      `GRANT SELECT ON public.workout_owner_state,public.workout_session,public.workout_session_set,public.workout_mutation_receipt,public.planned_exercise TO "${role}"`,
    );
    const url = new URL(f.url);
    url.username = role;
    url.password = password;
    operator = createDatabase(url.href);
    expect(
      (await operator.pool.query("SELECT current_user,session_user")).rows,
    ).toEqual([{ current_user: role, session_user: role }]);
    const plan = f.plan();
    const saved = await saveProgram(f.db, f.actor, null, planInput(plan));
    if (!saved.ok) throw new Error("Hotfix source fixture rejected");
    const active = await transitionProgram(
      f.db,
      f.actor,
      saved.data,
      "activate",
    );
    if (!active.ok) throw new Error("Hotfix activation fixture rejected");
    const context = renderContext(f.actor);
    const issued = await issueWorkoutStart(f.db, f.actor, {
      context,
      programId: active.data.id,
      programVersion: active.data.version,
      dayId: plan.days[0]!.id,
    });
    if (!issued.ok || issued.data.kind !== "ticket")
      throw new Error("Hotfix ticket fixture rejected");
    const started = await startWorkout(f.db, f.actor, {
      context,
      ticket: issued.data.ticket,
    });
    if (!started.ok) throw new Error("Hotfix Start fixture rejected");
    sessionId = started.data.session.id;
  });

  afterAll(async () => {
    await operator?.pool.end();
    for (const name of createdRoles.toReversed()) {
      await f.pool.query(`DROP OWNED BY "${name}"`);
      await f.pool.query(`DROP ROLE "${name}"`);
    }
    await f?.close();
    old?.close();
  });

  async function snapshot() {
    return (
      await f.pool.query(
        "SELECT (SELECT jsonb_agg(to_jsonb(w) ORDER BY id) FROM workout_session w) sessions,(SELECT jsonb_agg(to_jsonb(s) ORDER BY session_id,planned_entry_id,set_ordinal) FROM workout_session_set s) slots,(SELECT jsonb_agg(to_jsonb(o) ORDER BY owner_id) FROM workout_owner_state o) generations,(SELECT jsonb_agg(to_jsonb(r) ORDER BY owner_id,request_id) FROM workout_mutation_receipt r) receipts",
      )
    ).rows[0];
  }
  async function rejected(db = operator.db) {
    const before = await snapshot();
    expect(
      before.receipts.some((r: { outcome: string }) => r.outcome === "DELETED"),
    ).toBe(true);
    expect(
      await cleanupWorkoutReceipts(db, { ownerId: f.uid, batch: 1 }),
    ).toEqual(forbidden);
    expect(await snapshot()).toEqual(before);
  }
  async function membership(owner: string) {
    return (
      await operator.pool.query(
        "SELECT pg_has_role(current_user,$1,'MEMBER') member,pg_has_role(current_user,$1,'USAGE') usage,pg_has_role(current_user,$1,'SET') can_set,has_function_privilege(current_user,'public.workout_initialize_owner(uuid)','EXECUTE') initializer",
        [owner],
      )
    ).rows[0];
  }

  it("accepts a genuine restricted LOGIN with read-only grants and denies direct mutations", async () => {
    const before = await snapshot();
    for (const [table, columns] of tables) {
      await expect(
        operator.pool.query(`DELETE FROM public.${table}`),
      ).rejects.toMatchObject({ code: "42501" });
      const column = columns.split(",")[0]!;
      for (const statement of [
        `UPDATE public.${table} SET ${column}=${column} WHERE false`,
        `INSERT INTO public.${table} (${column}) SELECT ${column} FROM public.${table} WHERE false`,
        `TRUNCATE public.${table}`,
      ])
        await expect(operator.pool.query(statement)).rejects.toMatchObject({
          code: "42501",
        });
    }
    await expect(
      operator.pool.query(
        "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
        [sessionId],
      ),
    ).rejects.toMatchObject({ code: "42501" });
    for (const query of [
      "SELECT public.workout_initialize_owner($1)",
      "SELECT public.workout_advance_generation() WHERE $1::uuid IS NOT NULL",
    ])
      await expect(operator.pool.query(query, [f.uid])).rejects.toMatchObject({
        code: "42501",
      });
    for (const owner of [generationOwner, cleanupOwner])
      expect(await membership(owner)).toMatchObject({
        member: false,
        usage: false,
        can_set: false,
      });
    expect(await snapshot()).toEqual(before);
    expect(
      await cleanupWorkoutReceipts(operator.db, { ownerId: f.uid, batch: 1 }),
    ).toEqual({ ok: true, data: { removed: 1 } });
    const after = await snapshot();
    expect(after.receipts).toHaveLength(before.receipts.length - 1);
    expect(after.sessions).toEqual(before.sessions);
    expect(after.slots).toEqual(before.slots);
    expect(after.generations).toEqual(before.generations);
  });

  it("J1 original column UPDATE(state,version) reproduction is rejected despite real direct cancellation capability", async () => {
    await f.pool.query(
      `GRANT UPDATE(state,version) ON public.workout_session TO "${role}"`,
    );
    try {
      expect(
        (
          await operator.pool.query(
            "SELECT has_table_privilege(current_user,'public.workout_session','INSERT,UPDATE,DELETE,TRUNCATE') table_write,has_any_column_privilege(current_user,'public.workout_session','UPDATE') column_write",
          )
        ).rows[0],
      ).toEqual({ table_write: false, column_write: true });
      const before = await snapshot();
      const c = await operator.pool.connect();
      try {
        await c.query("BEGIN");
        expect(
          (
            await c.query(
              "UPDATE public.workout_session SET state='CANCELLED',version=version+1 WHERE id=$1 RETURNING state,version",
              [sessionId],
            )
          ).rows,
        ).toEqual([{ state: "CANCELLED", version: 2 }]);
        expect(
          (
            await c.query(
              "SELECT count(*)::integer n FROM workout_mutation_receipt WHERE operation='CANCEL'",
            )
          ).rows[0].n,
        ).toBe(0);
      } finally {
        await c.query("ROLLBACK");
        c.release();
      }
      expect(await snapshot()).toEqual(before);
      await rejected();
    } finally {
      await f.pool.query(
        `REVOKE UPDATE(state,version) ON public.workout_session FROM "${role}"`,
      );
    }
  });

  for (const [table, columns] of tables) {
    for (const privilege of ["INSERT", "UPDATE", "DELETE", "TRUNCATE"] as const)
      it(`rejects effective table ${privilege} on ${table}`, async () => {
        await f.pool.query(
          `GRANT ${privilege} ON public.${table} TO "${role}"`,
        );
        try {
          expect(
            (
              await operator.pool.query(
                "SELECT has_table_privilege(current_user,$1,$2) allowed",
                [`public.${table}`, privilege],
              )
            ).rows[0].allowed,
          ).toBe(true);
          await rejected();
        } finally {
          await f.pool.query(
            `REVOKE ${privilege} ON public.${table} FROM "${role}"`,
          );
        }
      });
    for (const privilege of ["INSERT", "UPDATE"] as const)
      it(`rejects effective column ${privilege} on ${table}`, async () => {
        await f.pool.query(
          `GRANT ${privilege}(${columns}) ON public.${table} TO "${role}"`,
        );
        try {
          expect(
            (
              await operator.pool.query(
                "SELECT has_table_privilege(current_user,$1,$2) table_write,has_any_column_privilege(current_user,$1,$2) column_write",
                [`public.${table}`, privilege],
              )
            ).rows[0],
          ).toEqual({ table_write: false, column_write: true });
          await rejected();
        } finally {
          await f.pool.query(
            `REVOKE ${privilege}(${columns}) ON public.${table} FROM "${role}"`,
          );
        }
      });
  }

  for (const source of ["inheritance", "PUBLIC"] as const)
    for (const grant of [
      "UPDATE",
      "UPDATE(state,version)",
      "INSERT(state)",
    ] as const)
      it(`rejects ${grant} obtained through ${source}`, async () => {
        const grantee = source === "PUBLIC" ? "PUBLIC" : `"${bridge}"`;
        await f.pool.query(
          `GRANT ${grant} ON public.workout_session TO ${grantee}`,
        );
        if (source === "inheritance")
          await f.pool.query(
            `GRANT "${bridge}" TO "${role}" WITH INHERIT TRUE,SET TRUE`,
          );
        try {
          const privilege = grant.startsWith("INSERT") ? "INSERT" : "UPDATE";
          expect(
            (
              await operator.pool.query(
                "SELECT has_any_column_privilege(current_user,'public.workout_session',$1) allowed",
                [privilege],
              )
            ).rows[0].allowed,
          ).toBe(true);
          if (source === "inheritance")
            expect(await membership(bridge)).toMatchObject({
              member: true,
              usage: true,
            });
          await rejected();
        } finally {
          if (source === "inheritance")
            await f.pool.query(`REVOKE "${bridge}" FROM "${role}"`);
          await f.pool.query(
            `REVOKE ${grant} ON public.workout_session FROM ${grantee}`,
          );
        }
      });

  it("J2 original non-inherited generation-owner membership is rejected despite SET ROLE advancement capability", async () => {
    await f.pool.query(
      `GRANT "${generationOwner}" TO "${role}" WITH INHERIT FALSE,SET TRUE`,
    );
    try {
      expect(await membership(generationOwner)).toEqual({
        member: true,
        usage: false,
        can_set: true,
        initializer: false,
      });
      const before = await snapshot();
      const c = await operator.pool.connect();
      try {
        await c.query("BEGIN");
        await c.query(`SET LOCAL ROLE "${generationOwner}"`);
        const advanced = (
          await c.query(
            "UPDATE workout_owner_state SET start_generation=start_generation+1 WHERE owner_id=$1 RETURNING start_generation::text generation",
            [f.uid],
          )
        ).rows[0].generation;
        const original = before.generations.find(
          (r: { owner_id: string }) => r.owner_id === f.uid,
        ).start_generation;
        expect(BigInt(advanced)).toBe(BigInt(original) + 1n);
      } finally {
        await c.query("ROLLBACK");
        c.release();
      }
      expect(await snapshot()).toEqual(before);
      await rejected();
    } finally {
      await f.pool.query(`REVOKE "${generationOwner}" FROM "${role}"`);
    }
  });

  for (const kind of ["cleanup", "generation"] as const)
    for (const inherit of [false, true])
      it(`rejects direct ${kind}-owner membership, inherit=${inherit}`, async () => {
        const owner = kind === "cleanup" ? cleanupOwner : generationOwner;
        await f.pool.query(
          `GRANT "${owner}" TO "${role}" WITH INHERIT ${inherit ? "TRUE" : "FALSE"},SET TRUE`,
        );
        try {
          expect(await membership(owner)).toMatchObject({
            member: true,
            usage: inherit,
            can_set: true,
          });
          await rejected();
        } finally {
          await f.pool.query(`REVOKE "${owner}" FROM "${role}"`);
        }
      });

  for (const kind of ["cleanup", "generation"] as const)
    it(`rejects ${kind}-owner membership even without USAGE or SET authority`, async () => {
      const owner = kind === "cleanup" ? cleanupOwner : generationOwner;
      await f.pool.query(
        `GRANT "${owner}" TO "${role}" WITH INHERIT FALSE,SET FALSE`,
      );
      try {
        expect(await membership(owner)).toMatchObject({
          member: true,
          usage: false,
          can_set: false,
        });
        await rejected();
      } finally {
        await f.pool.query(`REVOKE "${owner}" FROM "${role}"`);
      }
    });

  for (const kind of ["cleanup", "generation"] as const)
    it(`rejects transitive ${kind}-owner membership without inherited privileges`, async () => {
      const owner = kind === "cleanup" ? cleanupOwner : generationOwner;
      await f.pool.query(
        `GRANT "${owner}" TO "${bridge}" WITH INHERIT FALSE,SET TRUE`,
      );
      await f.pool.query(
        `GRANT "${bridge}" TO "${role}" WITH INHERIT FALSE,SET TRUE`,
      );
      try {
        expect(await membership(owner)).toMatchObject({
          member: true,
          usage: false,
          can_set: true,
          initializer: false,
        });
        await rejected();
      } finally {
        await f.pool.query(`REVOKE "${bridge}" FROM "${role}"`);
        await f.pool.query(`REVOKE "${owner}" FROM "${bridge}"`);
      }
    });

  for (const kind of ["cleanup", "generation"] as const)
    it(`rejects an already assumed ${kind} owner`, async () => {
      const owner = kind === "cleanup" ? cleanupOwner : generationOwner;
      await f.pool.query(
        `GRANT "${owner}" TO "${role}" WITH INHERIT FALSE,SET TRUE`,
      );
      const c = await operator.pool.connect();
      try {
        await c.query(`SET ROLE "${owner}"`);
        expect(
          (await c.query("SELECT current_user,session_user")).rows[0],
        ).toEqual({ current_user: owner, session_user: role });
        await rejected(drizzle(c) as unknown as Database);
      } finally {
        await c.query("RESET ROLE");
        c.release();
        await f.pool.query(`REVOKE "${owner}" FROM "${role}"`);
      }
    });

  it("legitimate cleanup remains bounded and usable after all adversarial grants are revoked", async () => {
    const before = await snapshot();
    expect(
      await cleanupWorkoutReceipts(operator.db, { ownerId: f.uid, batch: 1 }),
    ).toEqual({ ok: true, data: { removed: 1 } });
    expect(
      await cleanupWorkoutReceipts(operator.db, {
        ownerId: f.uid,
        batch: 1000,
      }),
    ).toEqual({ ok: true, data: { removed: 2 } });
    expect(
      await cleanupWorkoutReceipts(operator.db, { ownerId: f.uid, batch: 1 }),
    ).toEqual({ ok: true, data: { removed: 0 } });
    const after = await snapshot();
    expect(after.sessions).toEqual(before.sessions);
    expect(after.slots).toEqual(before.slots);
    expect(after.generations).toEqual(before.generations);
    expect(after.receipts).toHaveLength(1);
    expect(after.receipts[0].operation).toBe("START");
  });
});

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
