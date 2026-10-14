import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  integrityFixture,
  type IntegrityFixture,
} from "./program-integrity-fixture";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { planInput, type Tracking } from "@/features/programs/domain/contracts";

let f: IntegrityFixture;
beforeAll(async () => {
  f = await integrityFixture();
});
afterAll(async () => {
  await f?.close();
});

async function source(mode: Tracking = "reps", count = 3, entries = 1) {
  const p = f.plan(mode);
  p.days[0]!.exercises[0]!.prescription.sets = count;
  const first = p.days[0]!.exercises[0]!;
  for (let n = 1; n < entries; n++) {
    const entry = { ...structuredClone(first), id: randomUUID() };
    p.days[0]!.exercises.push(entry);
    p.snapshots[entry.id] = structuredClone(p.snapshots[first.id]!);
    p.availability[entry.id] = true;
  }
  const saved = await saveProgram(f.db, f.actor, null, planInput(p));
  if (!saved.ok) throw new Error("Fixture program save failed");
  const active = await transitionProgram(f.db, f.actor, saved.data, "activate");
  if (!active.ok) throw new Error("Fixture activation failed");
  const r = (
    await f.pool.query(
      "SELECT id FROM program_revision WHERE program_id=$1 AND version=$2",
      [active.data.id, active.data.version],
    )
  ).rows[0];
  return {
    pid: active.data.id,
    rid: r.id as string,
    day: p.days[0]!,
    entry: p.days[0]!.exercises[0]!,
    mode,
  };
}

async function relationalSession(
  c: PoolClient,
  s: Awaited<ReturnType<typeof source>>,
) {
  const g = (
    await c.query("SELECT public.workout_initialize_owner($1) AS g", [f.uid])
  ).rows[0].g as string;
  const id = randomUUID();
  await c.query(
    "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
    [id, f.uid, s.pid, s.rid, s.day.id, g],
  );
  for (const entry of s.day.exercises)
    await c.query(
      "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count) SELECT $1,$2,$3,$4,$5,n,$6,$7 FROM generate_series(1,$7::integer) n",
      [f.uid, id, s.rid, s.day.id, entry.id, s.mode, entry.prescription.sets],
    );
  await c.query(
    "UPDATE public.workout_session SET sets_initialized=true WHERE id=$1",
    [id],
  );
  return id;
}

async function receipt(
  c: PoolClient,
  id: string,
  operation: "START" | "SAVE" | "COMPLETE" | "CANCEL" | "DELETE",
  request = randomUUID(),
) {
  const p = (
    await c.query("SELECT * FROM public.workout_session WHERE id=$1", [id])
  ).rows[0];
  const deleted = operation === "DELETE";
  const g = deleted
    ? BigInt(
        (
          await c.query(
            "SELECT start_generation FROM public.workout_owner_state WHERE owner_id=$1",
            [p.owner_id],
          )
        ).rows[0].start_generation,
      ) + 1n
    : operation === "START"
      ? BigInt(p.start_generation) + 1n
      : null;
  await c.query(
    "INSERT INTO public.workout_mutation_receipt(owner_id,request_id,operation,target_session_id,live_session_id,request_digest,outcome,result_version,result_state,generation_after,ticket_issued_at,ticket_expires_at,retain_until) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,clock_timestamp()-interval '1 second',clock_timestamp()+interval '1 hour',clock_timestamp()+interval '1 hour')",
    [
      p.owner_id,
      request,
      operation,
      id,
      deleted ? null : id,
      "a".repeat(64),
      deleted ? "DELETED" : "APPLIED",
      deleted ? null : p.version,
      deleted ? null : p.state,
      g?.toString() ?? null,
    ],
  );
  return request;
}

async function cancel(c: PoolClient, id: string) {
  await c.query(
    "UPDATE public.workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
    [id],
  );
}

async function remove(c: PoolClient, id: string) {
  const key = await receipt(c, id, "DELETE");
  await c.query("DELETE FROM public.workout_session WHERE id=$1", [id]);
  return key;
}

async function rejected(
  c: PoolClient,
  query: string,
  values: unknown[] = [],
  code = "23514",
) {
  await c.query("SAVEPOINT invalid_write");
  await expect(c.query(query, values)).rejects.toMatchObject({ code });
  await c.query("ROLLBACK TO SAVEPOINT invalid_write");
}

async function runtime(work: (c: PoolClient, role: string) => Promise<void>) {
  const c = await f.pool.connect(),
    role = `apexpro_test_workout_${randomUUID().replaceAll("-", "")}`;
  try {
    await c.query(
      `CREATE ROLE "${role}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    await c.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await c.query(`GRANT SELECT ON ALL TABLES IN SCHEMA public TO "${role}"`);
    await c.query(
      `GRANT UPDATE(id) ON public.auth_user,public.training_program,public.exercise TO "${role}"`,
    );
    await c.query(
      `GRANT INSERT,UPDATE,DELETE ON public.workout_session TO "${role}"`,
    );
    await c.query(
      `GRANT INSERT,UPDATE ON public.workout_session_set TO "${role}"`,
    );
    await c.query(
      `GRANT INSERT ON public.workout_mutation_receipt TO "${role}"`,
    );
    await c.query(
      `GRANT EXECUTE ON FUNCTION public.workout_initialize_owner(uuid) TO "${role}"`,
    );
    await c.query(`SET ROLE "${role}"`);
    await work(c, role);
  } finally {
    await c.query("ROLLBACK");
    await c.query("RESET ROLE");
    await c.query(`DROP OWNED BY "${role}"`);
    await c.query(`DROP ROLE "${role}"`);
    c.release();
  }
}

it("constructs, seals, records and deletes under runtime grants with unexpired receipt cascades", async () => {
  const s = await source();
  await runtime(async (c) => {
    await c.query("BEGIN");
    const before = BigInt(
      (await c.query("SELECT public.workout_initialize_owner($1) g", [f.uid]))
        .rows[0].g,
    );
    const id = await relationalSession(c, s);
    const start = await receipt(c, id, "START");
    await c.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=0 WHERE session_id=$1",
      [id],
    );
    await receipt(c, id, "SAVE");
    expect(
      (await c.query("SELECT version FROM workout_session WHERE id=$1", [id]))
        .rows[0].version,
    ).toBe(2);
    await c.query(
      "UPDATE workout_session SET state='COMPLETED',version=version+1 WHERE id=$1",
      [id],
    );
    await receipt(c, id, "COMPLETE");
    const deleted = await remove(c, id);
    await c.query("SET CONSTRAINTS ALL IMMEDIATE");
    expect(
      (
        await c.query("SELECT * FROM workout_session_set WHERE session_id=$1", [
          id,
        ])
      ).rows,
    ).toEqual([]);
    const remaining = (
      await c.query(
        "SELECT request_id,outcome,live_session_id,result_state,result_version,generation_after,retain_until>=created_at+interval '24 hours' retained FROM workout_mutation_receipt WHERE target_session_id=$1",
        [id],
      )
    ).rows;
    expect(remaining).toEqual([
      {
        request_id: deleted,
        outcome: "DELETED",
        live_session_id: null,
        result_state: null,
        result_version: null,
        generation_after: (before + 2n).toString(),
        retained: true,
      },
    ]);
    expect(
      (
        await c.query(
          "SELECT * FROM workout_mutation_receipt WHERE request_id=$1",
          [start],
        )
      ).rows,
    ).toEqual([]);
    expect(
      (
        await c.query(
          "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
          [f.uid],
        )
      ).rows[0].start_generation,
    ).toBe((before + 2n).toString());
    await rejected(
      c,
      "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
      [randomUUID(), f.uid, s.pid, s.rid, s.day.id, before.toString()],
    );
    await c.query("COMMIT");
  });
});

it("rejects privileged invocation, counter reset, direct child/receipt deletes, DDL and truncate", async () => {
  const s = await source();
  await runtime(async (c, role) => {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await c.query("CREATE TEMP TABLE auth_user(id uuid)");
    await c.query(
      "CREATE TEMP TABLE workout_owner_state(owner_id uuid,start_generation bigint)",
    );
    await c.query("SET LOCAL search_path TO pg_temp, public");
    expect(
      (await c.query("SELECT public.workout_initialize_owner($1) g", [f.uid]))
        .rows[0].g,
    ).toBeDefined();
    expect(
      (await c.query("SELECT * FROM pg_temp.workout_owner_state")).rows,
    ).toEqual([]);
    await c.query("SET LOCAL search_path TO public");
    await c.query("DROP TABLE pg_temp.auth_user,pg_temp.workout_owner_state");
    await receipt(c, id, "START");
    await c.query("CREATE TEMP TABLE changed_sets(session_id uuid)");
    await c.query("INSERT INTO pg_temp.changed_sets VALUES($1)", [
      randomUUID(),
    ]);
    await c.query(
      "UPDATE public.workout_session_set SET status='SKIPPED' WHERE session_id=$1",
      [id],
    );
    expect(
      (
        await c.query(
          "SELECT version FROM public.workout_session WHERE id=$1",
          [id],
        )
      ).rows[0].version,
    ).toBe(2);
    await c.query("DROP TABLE pg_temp.changed_sets");
    for (const query of [
      "UPDATE workout_owner_state SET start_generation=0",
      "DELETE FROM workout_owner_state",
      "DELETE FROM workout_session_set",
      "DELETE FROM workout_mutation_receipt",
      "TRUNCATE workout_session",
      "SELECT public.workout_advance_generation()",
      "SELECT public.workout_cleanup_receipts(NULL,100)",
      "ALTER TABLE workout_session DISABLE TRIGGER workout_parent_guard",
      "CREATE TABLE public.workout_attack(id integer)",
    ])
      await rejected(c, query, [], "42501");
    await rejected(c, "DELETE FROM workout_session WHERE id=$1", [id]);
    // Even a mistakenly broad DML grant cannot reset the guarded counter.
    await c.query("ROLLBACK");
    await c.query("RESET ROLE");
    await c.query(`GRANT UPDATE ON workout_owner_state TO "${role}"`);
    await c.query(`SET ROLE "${role}"`);
    await c.query("BEGIN");
    await rejected(
      c,
      "UPDATE workout_owner_state SET start_generation=start_generation+1 WHERE owner_id=$1",
      [f.uid],
      "42501",
    );
  });
});

it("keeps non-superuser definer ownership, hardened paths, VOLATILE and revoked PUBLIC execute", async () => {
  const funcs = (
    await f.pool.query(
      "SELECT p.proname,p.prosecdef,p.provolatile,p.proconfig,r.rolsuper,r.rolcanlogin,r.rolcreatedb,r.rolcreaterole,r.rolreplication,r.rolbypassrls,r.rolinherit,EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x WHERE x.grantee=0 AND x.privilege_type='EXECUTE') public_execute FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_roles r ON r.oid=p.proowner WHERE n.nspname='public' AND p.proname IN ('workout_initialize_owner','workout_advance_generation','workout_cleanup_receipts') ORDER BY p.proname",
    )
  ).rows;
  expect(funcs).toHaveLength(3);
  for (const row of funcs)
    expect(row).toMatchObject({
      prosecdef: true,
      provolatile: "v",
      proconfig: ["search_path=pg_catalog, public, pg_temp"],
      rolsuper: false,
      rolcanlogin: false,
      rolcreatedb: false,
      rolcreaterole: false,
      rolreplication: false,
      rolbypassrls: false,
      rolinherit: false,
      public_execute: false,
    });
  const acl = (
    await f.pool.query(
      "SELECT p.proname,has_column_privilege(r.rolname,'public.auth_user','id','SELECT') identity_lock_read,has_column_privilege(r.rolname,'public.auth_user','email','SELECT') private_identity_read,has_column_privilege(r.rolname,'public.workout_mutation_receipt','request_digest','SELECT') digest_read,has_table_privilege(r.rolname,'public.workout_owner_state','SELECT') state_read,has_column_privilege(r.rolname,'public.workout_session','id','SELECT') session_read FROM pg_proc p JOIN pg_roles r ON r.oid=p.proowner WHERE p.pronamespace='public'::regnamespace AND p.proname IN ('workout_initialize_owner','workout_cleanup_receipts') ORDER BY p.proname",
    )
  ).rows;
  expect(acl).toEqual([
    {
      proname: "workout_cleanup_receipts",
      identity_lock_read: true,
      private_identity_read: false,
      digest_read: false,
      state_read: false,
      session_read: true,
    },
    {
      proname: "workout_initialize_owner",
      identity_lock_read: true,
      private_identity_read: false,
      digest_read: false,
      state_read: true,
      session_read: false,
    },
  ]);
  expect(
    (
      await f.pool.query(
        "SELECT t.tgname,p.provolatile FROM pg_trigger t JOIN pg_proc p ON p.oid=t.tgfoid WHERE t.tgrelid='public.workout_session_set'::regclass AND t.tgname='workout_results_version' AND (t.tgtype & 16)=16 AND (t.tgtype & 8)=0",
      )
    ).rows,
  ).toEqual([{ tgname: "workout_results_version", provolatile: "v" }]);
});

for (const count of [0, 1, 3, 50] as const)
  it(`increments parent once for ${count} updated slots`, async () => {
    const s = await source("reps", count === 50 ? 50 : 3),
      c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      const id = await relationalSession(c, s);
      await c.query(
        "UPDATE workout_session_set SET status='SKIPPED' WHERE session_id=$1 AND set_ordinal<=$2",
        [id, count],
      );
      expect(
        (await c.query("SELECT version FROM workout_session WHERE id=$1", [id]))
          .rows[0].version,
      ).toBe(count === 0 ? 1 : 2);
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  });

it("rejects incomplete construction at deferred commit and restores generation", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const g = (await c.query("SELECT workout_initialize_owner($1) g", [f.uid]))
      .rows[0].g as string;
    await c.query("SAVEPOINT start_attempt");
    await c.query(
      "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
      [randomUUID(), f.uid, s.pid, s.rid, s.day.id, g],
    );
    await expect(
      c.query("SET CONSTRAINTS ALL IMMEDIATE"),
    ).rejects.toMatchObject({
      code: "23514",
      message: "Incomplete workout slot population",
    });
    await c.query("ROLLBACK TO SAVEPOINT start_attempt");
    expect(
      (
        await c.query(
          "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
          [f.uid],
        )
      ).rows[0].start_generation,
    ).toBe(g);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

it("protects terminal results and completion resolution while allowing pre-terminal corrections", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await rejected(
      c,
      "UPDATE workout_session SET state='COMPLETED',version=version+1 WHERE id=$1",
      [id],
    );
    await c.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=0 WHERE session_id=$1 AND set_ordinal=1",
      [id],
    );
    await c.query(
      "UPDATE workout_session_set SET status='SKIPPED' WHERE session_id=$1 AND set_ordinal>1",
      [id],
    );
    await rejected(
      c,
      "UPDATE workout_session SET state='COMPLETED',version=version+1 WHERE id=$1",
      [id],
    );
    await c.query(
      "UPDATE workout_session SET state='COMPLETED',skipped_sets_acknowledged=true,version=version+1 WHERE id=$1",
      [id],
    );
    await rejected(
      c,
      "UPDATE workout_session_set SET reps=1 WHERE session_id=$1",
      [id],
    );
    await rejected(
      c,
      "UPDATE workout_session SET state='IN_PROGRESS',ended_at=NULL,version=version+1 WHERE id=$1",
      [id],
    );
    await rejected(
      c,
      "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
      [id],
    );
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

it("rejects premature deletion evidence and preserves saved facts on cancellation", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await c.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=12 WHERE session_id=$1",
      [id],
    );
    await receipt(c, id, "SAVE");
    await cancel(c, id);
    await receipt(c, id, "CANCEL");
    expect(
      (
        await c.query(
          "SELECT DISTINCT reps FROM workout_session_set WHERE session_id=$1",
          [id],
        )
      ).rows,
    ).toEqual([{ reps: 12 }]);
    await c.query("SAVEPOINT deletion");
    await receipt(c, id, "DELETE");
    await expect(
      c.query("SET CONSTRAINTS ALL IMMEDIATE"),
    ).rejects.toMatchObject({
      code: "23514",
      message:
        "Deletion receipt requires absent aggregate and advanced generation",
    });
    await c.query("ROLLBACK TO SAVEPOINT deletion");
    await remove(c, id);
    await c.query("SET CONSTRAINTS ALL IMMEDIATE");
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

for (const [field, value] of [
  ["load", "NaN"],
  ["load", "Infinity"],
  ["load", "-Infinity"],
  ["load", "0.0000001"],
  ["load", "2000.000001"],
  ["load", "-0.000001"],
  ["assistance", "NaN"],
  ["assistance", "Infinity"],
  ["assistance", "0.0000001"],
  ["distance_meters", "NaN"],
  ["distance_meters", "Infinity"],
  ["distance_meters", "0.0000001"],
  ["distance_meters", "1000000.000001"],
] as const)
  it(`rejects exact numeric ${field}=${value}`, async () => {
    const mode: Tracking =
      field === "load"
        ? "load_reps"
        : field === "assistance"
          ? "assisted_reps"
          : "distance_duration";
    const s = await source(mode),
      c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      const id = await relationalSession(c, s);
      const base =
        mode === "load_reps"
          ? "reps=0,load=0,load_unit='kg'"
          : mode === "assisted_reps"
            ? "reps=0,assistance=0,load_unit='lb'"
            : "duration_seconds=1,distance_meters=0";
      await c.query(
        `UPDATE workout_session_set SET status='COMPLETED',${base} WHERE session_id=$1`,
        [id],
      );
      await rejected(
        c,
        `UPDATE workout_session_set SET ${field}=$2::numeric WHERE session_id=$1`,
        [id, value],
      );
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  });

it("blocks source/slot reparenting, extra slots and duplicate unfinished sessions", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await rejected(
      c,
      "UPDATE workout_session SET day_id=$2,version=version+1 WHERE id=$1",
      [id, randomUUID()],
    );
    await rejected(
      c,
      "UPDATE workout_session_set SET set_ordinal=4 WHERE session_id=$1",
      [id],
    );
    await rejected(
      c,
      "INSERT INTO workout_session_set SELECT owner_id,session_id,revision_id,day_id,planned_entry_id,4,tracking,planned_set_count,'PENDING',NULL,NULL,NULL,NULL,NULL,NULL,clock_timestamp() FROM workout_session_set WHERE session_id=$1 LIMIT 1",
      [id],
    );
    const g = (
      await c.query(
        "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
        [f.uid],
      )
    ).rows[0].start_generation as string;
    await rejected(
      c,
      "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
      [randomUUID(), f.uid, s.pid, s.rid, s.day.id, g],
      "23505",
    );
    await rejected(
      c,
      "UPDATE program_revision SET title='Changed' WHERE id=$1",
      [s.rid],
    );
    await rejected(c, "DELETE FROM program_revision WHERE id=$1", [s.rid]);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

it("B1 applies and replays fresh migration with four workout tables and MATCH SIMPLE", async () => {
  expect(
    (
      await f.pool.query(
        "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename LIKE 'workout_%' ORDER BY tablename",
      )
    ).rows.map((r) => r.tablename),
  ).toEqual([
    "workout_mutation_receipt",
    "workout_owner_state",
    "workout_session",
    "workout_session_set",
  ]);
  expect(
    (
      await f.pool.query(
        "SELECT confmatchtype FROM pg_constraint WHERE conname='workout_receipt_live_fk'",
      )
    ).rows[0].confmatchtype,
  ).toBe("s");
});

for (const mode of [
  "reps",
  "load_reps",
  "assisted_reps",
  "duration",
  "distance_duration",
] as const) {
  it(`B1 persists exact observations for ${mode} and rejects missing/extra fields`, async () => {
    const s = await source(mode),
      c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      const id = await relationalSession(c, s);
      const values =
        mode === "reps"
          ? [0, null, null, null, null, null]
          : mode === "load_reps"
            ? [0, "16.123456", null, "kg", null, null]
            : mode === "assisted_reps"
              ? [0, null, "16.123456", "lb", null, null]
              : mode === "duration"
                ? [null, null, null, null, 60, null]
                : [null, null, null, null, 60, "0.000000"];
      await c.query(
        "UPDATE workout_session_set SET status='COMPLETED',reps=$2,load=$3,assistance=$4,load_unit=$5,duration_seconds=$6,distance_meters=$7 WHERE session_id=$1",
        [id, ...values],
      );
      expect(
        (
          await c.query(
            "SELECT status,load,assistance,distance_meters FROM workout_session_set WHERE session_id=$1",
            [id],
          )
        ).rows,
      ).toEqual(
        Array.from({ length: 3 }, () => ({
          status: "COMPLETED",
          load: values[1],
          assistance: values[2],
          distance_meters: values[5],
        })),
      );
      const fields = [
        "reps",
        "load",
        "assistance",
        "load_unit",
        "duration_seconds",
        "distance_meters",
      ];
      for (const [i, field] of fields.entries()) {
        await rejected(
          c,
          `UPDATE workout_session_set SET ${field}=$2 WHERE session_id=$1`,
          [id, values[i] === null ? (field === "load_unit" ? "kg" : 1) : null],
        );
      }
      for (const state of ["PENDING", "SKIPPED"])
        await rejected(
          c,
          "UPDATE workout_session_set SET status=$2 WHERE session_id=$1",
          [id, state],
        );
      await c.query("SAVEPOINT invalid");
      await expect(
        c.query(
          "UPDATE workout_session_set SET load_unit='cm' WHERE session_id=$1",
          [id],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      await c.query("ROLLBACK TO SAVEPOINT invalid");
      await c.query("SAVEPOINT missing");
      await expect(
        c.query(
          "UPDATE workout_session_set SET reps=NULL,load=NULL,assistance=NULL,load_unit=NULL,duration_seconds=NULL,distance_meters=NULL WHERE session_id=$1",
          [id],
        ),
      ).rejects.toMatchObject({ code: "23514" });
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  });
}

// Wait for an observed lock edge, never an arbitrary race delay.
async function blocked(waiter: number, holder: number) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const r = await f.pool.query(
      "SELECT $2::integer=ANY(pg_blocking_pids($1)) waiting",
      [waiter, holder],
    );
    if (r.rows[0].waiting) return;
  }
  throw new Error("Expected PostgreSQL lock edge was not observed");
}

it("denies owner-role assumption from an actual restricted LOGIN connection", async () => {
  const role = `apexpro_test_login_${randomUUID().replaceAll("-", "")}`,
    password = randomUUID();
  const url = new URL(f.url);
  url.username = role;
  url.password = password;
  const principal = new pg.Pool({ connectionString: url.href, max: 1 });
  try {
    await f.pool.query(
      `CREATE ROLE "${role}" LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
    await f.pool.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await f.pool.query(
      `GRANT EXECUTE ON FUNCTION public.workout_initialize_owner(uuid) TO "${role}"`,
    );
    expect(
      (await principal.query("SELECT current_user actor,session_user identity"))
        .rows,
    ).toEqual([{ actor: role, identity: role }]);
    const owners = (
      await f.pool.query(
        "SELECT DISTINCT r.rolname FROM pg_proc p JOIN pg_roles r ON r.oid=p.proowner WHERE p.proname IN ('workout_initialize_owner','workout_cleanup_receipts') AND p.pronamespace='public'::regnamespace",
      )
    ).rows;
    for (const owner of owners)
      await expect(
        principal.query(`SET ROLE "${owner.rolname}"`),
      ).rejects.toMatchObject({ code: "42501" });
    expect(
      (
        await principal.query("SELECT public.workout_initialize_owner($1) g", [
          f.uid,
        ])
      ).rows[0].g,
    ).toBeDefined();
    for (const query of [
      "UPDATE public.workout_owner_state SET start_generation=0",
      "SELECT public.workout_cleanup_receipts(NULL,1)",
      "SELECT public.workout_advance_generation()",
      "CREATE TABLE public.workout_login_attack(id integer)",
    ])
      await expect(principal.query(query)).rejects.toMatchObject({
        code: "42501",
      });
  } finally {
    await principal.end();
    await f.pool.query(`DROP OWNED BY "${role}"`);
    await f.pool.query(`DROP ROLE "${role}"`);
  }
});

it("seals the maximum 50-entry day with exactly 2500 pending null slots", async () => {
  const s = await source("reps", 50, 50),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await receipt(c, id, "START");
    await c.query("SET CONSTRAINTS ALL IMMEDIATE");
    expect(
      (
        await c.query(
          "SELECT count(*)::int n,count(reps)::int observations FROM workout_session_set WHERE session_id=$1 AND status='PENDING'",
          [id],
        )
      ).rows,
    ).toEqual([{ n: 2500, observations: 0 }]);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

it("rejects malformed receipts, oversized/future/expired tickets and immutable key reuse", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s),
      key = await receipt(c, id, "START");
    await rejected(
      c,
      "UPDATE workout_mutation_receipt SET request_digest=$2 WHERE request_id=$1",
      [key, "b".repeat(64)],
    );
    await expect(
      c.query(
        "INSERT INTO workout_mutation_receipt SELECT * FROM workout_mutation_receipt WHERE request_id=$1",
        [key],
      ),
    ).rejects.toMatchObject({ code: "23505" });
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
  const d = await f.pool.connect();
  try {
    await d.query("BEGIN");
    const id = await relationalSession(d, s);
    const q =
      "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,live_session_id,request_digest,outcome,result_version,result_state,generation_after,ticket_issued_at,ticket_expires_at,retain_until) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::timestamptz,$12::timestamptz,$12::timestamptz)";
    const p = (
      await d.query(
        "SELECT start_generation FROM workout_session WHERE id=$1",
        [id],
      )
    ).rows[0];
    const now = Date.now(),
      base = [
        f.uid,
        randomUUID(),
        "START",
        id,
        id,
        "a".repeat(64),
        "APPLIED",
        1,
        "IN_PROGRESS",
        (BigInt(p.start_generation) + 1n).toString(),
        new Date(now - 1000),
        new Date(now + 3600000),
      ];
    for (const [index, value] of [
      [4, null],
      [5, "bad"],
      [6, "DELETED"],
      [7, null],
      [9, null],
      [10, new Date(now + 10000)],
      [11, new Date(now - 500)],
      [11, new Date(now + 25 * 3600000)],
    ] as const) {
      const values: unknown[] = [...base];
      values[1] = randomUUID();
      values[index] = value;
      await rejected(d, q, values);
    }
  } finally {
    await d.query("ROLLBACK");
    d.release();
  }
});

it("enforces composite source membership, exact counts and ordinal bounds before sealing", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const g = (await c.query("SELECT workout_initialize_owner($1) g", [f.uid]))
      .rows[0].g;
    for (const values of [
      [randomUUID(), f.competingActor.userId, s.pid, s.rid, s.day.id, "0"],
      [randomUUID(), f.uid, s.pid, s.rid, randomUUID(), g],
      [randomUUID(), f.uid, s.pid, randomUUID(), s.day.id, g],
    ])
      await rejected(
        c,
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
        values,
      );
    const id = randomUUID();
    await c.query(
      "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
      [id, f.uid, s.pid, s.rid, s.day.id, g],
    );
    const q =
      "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count) VALUES($1,$2,$3,$4,$5,$6,$7,$8)";
    const base = [f.uid, id, s.rid, s.day.id, s.entry.id, 1, "reps", 3];
    for (const [index, value, code] of [
      [4, randomUUID(), "23503"],
      [6, "duration", "23503"],
      [7, 2, "23503"],
      [5, 0, "23514"],
      [5, 4, "23514"],
      [3, randomUUID(), "23503"],
    ] as const) {
      const v = [...base];
      v[index] = value;
      await rejected(c, q, v, code);
    }
    await c.query(q, base);
    await rejected(c, q, base, "23505");
    await c.query(
      "UPDATE workout_session SET sets_initialized=true WHERE id=$1",
      [id],
    );
    await expect(
      c.query("SET CONSTRAINTS ALL IMMEDIATE"),
    ).rejects.toMatchObject({ code: "23514" });
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

it("accepts exact maxima and rejects integer limits without rounding or NULL coercion", async () => {
  for (const mode of [
    "reps",
    "load_reps",
    "assisted_reps",
    "duration",
    "distance_duration",
  ] as const) {
    const s = await source(mode),
      c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      const id = await relationalSession(c, s);
      const assignments =
        mode === "reps"
          ? "reps=1000"
          : mode === "load_reps"
            ? "reps=1000,load=2000.000000,load_unit='lb'"
            : mode === "assisted_reps"
              ? "reps=1000,assistance=2000.000000,load_unit='kg'"
              : mode === "duration"
                ? "duration_seconds=86400"
                : "distance_meters=1000000.000000,duration_seconds=86400";
      await c.query(
        `UPDATE workout_session_set SET status='COMPLETED',${assignments} WHERE session_id=$1`,
        [id],
      );
      const field = mode.includes("reps") ? "reps" : "duration_seconds";
      for (const value of field === "reps" ? [-1, 1001] : [0, 86401])
        await rejected(
          c,
          `UPDATE workout_session_set SET ${field}=$2 WHERE session_id=$1`,
          [id, value],
        );
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  }
});

it("rolls back deletion, cascades and generation when a late child guard fails", async () => {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await receipt(c, id, "START");
    await cancel(c, id);
    const g = (
      await c.query(
        "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
        [f.uid],
      )
    ).rows[0].start_generation;
    await c.query(
      "CREATE FUNCTION public.workout_test_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected cascade failure' USING ERRCODE='23514'; END $$",
    );
    await c.query(
      "CREATE TRIGGER zz_test_failure BEFORE DELETE ON workout_session_set FOR EACH ROW EXECUTE FUNCTION workout_test_failure()",
    );
    await c.query("SAVEPOINT deletion_failure");
    await receipt(c, id, "DELETE");
    await expect(
      c.query("DELETE FROM workout_session WHERE id=$1", [id]),
    ).rejects.toMatchObject({
      code: "23514",
      message: "injected cascade failure",
    });
    await c.query("ROLLBACK TO SAVEPOINT deletion_failure");
    expect(
      (
        await c.query(
          "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
          [f.uid],
        )
      ).rows[0].start_generation,
    ).toBe(g);
    expect(
      (
        await c.query(
          "SELECT count(*)::int n FROM workout_session_set WHERE session_id=$1",
          [id],
        )
      ).rows[0].n,
    ).toBe(3);
    expect(
      (
        await c.query(
          "SELECT outcome FROM workout_mutation_receipt WHERE target_session_id=$1",
          [id],
        )
      ).rows,
    ).toEqual([{ outcome: "APPLIED" }]);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

async function committedSession() {
  const s = await source(),
    c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const id = await relationalSession(c, s);
    await receipt(c, id, "START");
    await c.query("COMMIT");
    return id;
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}

async function disposeSession(id: string) {
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const p = (
      await c.query("SELECT state FROM workout_session WHERE id=$1", [id])
    ).rows[0];
    if (p) {
      if (p.state === "IN_PROGRESS") await cancel(c, id);
      await remove(c, id);
    }
    await c.query("COMMIT");
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}

it("serializes competing Start generations on separate identity locks", async () => {
  const s = await source(),
    a = await f.pool.connect(),
    b = await f.pool.connect();
  let id: string | undefined;
  try {
    await a.query("BEGIN");
    const g = (await a.query("SELECT workout_initialize_owner($1) g", [f.uid]))
      .rows[0].g;
    id = await relationalSession(a, s);
    await receipt(a, id, "START");
    await b.query("BEGIN");
    const apid = (await a.query("SELECT pg_backend_pid() p")).rows[0].p;
    const bpid = (await b.query("SELECT pg_backend_pid() p")).rows[0].p;
    const waiting = b.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [
      f.uid,
    ]);
    await blocked(bpid, apid);
    await a.query("COMMIT");
    await waiting;
    await expect(
      b.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), f.uid, s.pid, s.rid, s.day.id, g],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    await b.query("ROLLBACK");
    expect(
      (
        await f.pool.query(
          "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
          [f.uid],
        )
      ).rows[0].start_generation,
    ).toBe((BigInt(g) + 1n).toString());
  } finally {
    await a.query("ROLLBACK");
    await b.query("ROLLBACK");
    a.release();
    b.release();
    if (id) await disposeSession(id);
  }
});

it("fails fast for child-first SQL against a parent-first writer without deadlock", async () => {
  const id = await committedSession(),
    a = await f.pool.connect(),
    b = await f.pool.connect();
  try {
    await a.query("BEGIN");
    await b.query("BEGIN");
    await a.query(
      "SELECT * FROM workout_session_set WHERE session_id=$1 AND set_ordinal=1 FOR UPDATE",
      [id],
    );
    await b.query("SELECT * FROM workout_session WHERE id=$1 FOR UPDATE", [id]);
    const apid = (await a.query("SELECT pg_backend_pid() p")).rows[0].p,
      bpid = (await b.query("SELECT pg_backend_pid() p")).rows[0].p;
    const waiting = b.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=1 WHERE session_id=$1 AND set_ordinal=1",
      [id],
    );
    await blocked(bpid, apid);
    await expect(
      a.query(
        "UPDATE workout_session_set SET status='COMPLETED',reps=2 WHERE session_id=$1 AND set_ordinal=1",
        [id],
      ),
    ).rejects.toMatchObject({ code: "55P03" });
    await a.query("ROLLBACK");
    await waiting;
    await b.query("COMMIT");
    expect(
      (
        await f.pool.query("SELECT version FROM workout_session WHERE id=$1", [
          id,
        ])
      ).rows[0].version,
    ).toBe(2);
  } finally {
    await a.query("ROLLBACK");
    await b.query("ROLLBACK");
    a.release();
    b.release();
    await disposeSession(id);
  }
});

it("keeps sealed context usable after catalog unpublication and source archival while denying new Start", async () => {
  const id = await committedSession(),
    c = await f.pool.connect();
  const p = (
    await f.pool.query(
      "SELECT w.*,t.version program_version,pe.exercise_id FROM workout_session w JOIN training_program t ON t.id=w.program_id JOIN planned_exercise pe ON pe.revision_id=w.revision_id AND pe.day_id=w.day_id WHERE w.id=$1",
      [id],
    )
  ).rows[0];
  const before = (
    await f.pool.query(
      "SELECT to_jsonb(r) body FROM program_revision r WHERE id=$1",
      [p.revision_id],
    )
  ).rows;
  try {
    await c.query("BEGIN");
    await c.query("UPDATE public.exercise SET status='archived' WHERE id=$1", [
      p.exercise_id,
    ]);
    await c.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=1 WHERE session_id=$1",
      [id],
    );
    const g = (
      await c.query(
        "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
        [f.uid],
      )
    ).rows[0].start_generation;
    await rejected(
      c,
      "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
      [randomUUID(), f.uid, p.program_id, p.revision_id, p.day_id, g],
    );
    await c.query("ROLLBACK");
    const archived = await transitionProgram(
      f.db,
      f.actor,
      { id: p.program_id, version: p.program_version },
      "archive",
    );
    expect(archived.ok).toBe(true);
    await c.query("BEGIN");
    await c.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=2 WHERE session_id=$1",
      [id],
    );
    await receipt(c, id, "SAVE");
    const next = (
      await c.query(
        "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
        [f.uid],
      )
    ).rows[0].start_generation;
    await rejected(
      c,
      "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
      [randomUUID(), f.uid, p.program_id, p.revision_id, p.day_id, next],
    );
    await c.query("COMMIT");
    expect(
      (
        await f.pool.query(
          "SELECT to_jsonb(r) body FROM program_revision r WHERE id=$1",
          [p.revision_id],
        )
      ).rows,
    ).toEqual(before);
    expect(
      (
        await f.pool.query(
          "SELECT DISTINCT reps,tracking FROM workout_session_set WHERE session_id=$1",
          [id],
        )
      ).rows,
    ).toEqual([{ reps: 2, tracking: "reps" }]);
  } finally {
    await c.query("ROLLBACK");
    c.release();
    await disposeSession(id);
  }
});

for (const isolation of ["REPEATABLE READ", "SERIALIZABLE"] as const)
  it(`rejects stale ${isolation} result writes after cancellation`, async () => {
    const id = await committedSession(),
      a = await f.pool.connect(),
      b = await f.pool.connect();
    try {
      await a.query(`BEGIN ISOLATION LEVEL ${isolation}`);
      await a.query("SELECT * FROM workout_session WHERE id=$1", [id]);
      await b.query("BEGIN");
      await cancel(b, id);
      await b.query("COMMIT");
      await expect(
        a.query(
          "UPDATE workout_session_set SET status='COMPLETED',reps=1 WHERE session_id=$1",
          [id],
        ),
      ).rejects.toMatchObject({ code: "40001" });
    } finally {
      await a.query("ROLLBACK");
      await b.query("ROLLBACK");
      a.release();
      b.release();
      await disposeSession(id);
    }
  });

it("rechecks the terminal parent after a waiting Save and rejects deleted observations", async () => {
  const id = await committedSession(),
    a = await f.pool.connect(),
    b = await f.pool.connect();
  try {
    await a.query("BEGIN");
    await cancel(a, id);
    await b.query("BEGIN");
    const apid = (await a.query("SELECT pg_backend_pid() p")).rows[0].p,
      bpid = (await b.query("SELECT pg_backend_pid() p")).rows[0].p;
    const waiting = b.query(
      "SELECT * FROM workout_session WHERE id=$1 FOR UPDATE",
      [id],
    );
    await blocked(bpid, apid);
    await a.query("COMMIT");
    await waiting;
    await expect(
      b.query(
        "UPDATE workout_session_set SET status='COMPLETED',reps=1 WHERE session_id=$1",
        [id],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    await b.query("ROLLBACK");
    await a.query("BEGIN");
    await remove(a, id);
    await a.query("COMMIT");
    expect(
      (
        await b.query(
          "UPDATE workout_session_set SET reps=5 WHERE session_id=$1",
          [id],
        )
      ).rowCount,
    ).toBe(0);
    expect(
      (await b.query("SELECT * FROM workout_session WHERE id=$1", [id])).rows,
    ).toEqual([]);
  } finally {
    await a.query("ROLLBACK");
    await b.query("ROLLBACK");
    a.release();
    b.release();
    await disposeSession(id);
  }
});

it("serializes Finish/Delete and Delete/cleanup on the authoritative identity lock", async () => {
  const id = await committedSession(),
    a = await f.pool.connect(),
    b = await f.pool.connect();
  try {
    await a.query("BEGIN");
    await a.query("SELECT workout_initialize_owner($1)", [f.uid]);
    await a.query(
      "UPDATE workout_session_set SET status='COMPLETED',reps=1 WHERE session_id=$1",
      [id],
    );
    await a.query(
      "UPDATE workout_session SET state='COMPLETED',version=version+1 WHERE id=$1",
      [id],
    );
    await receipt(a, id, "COMPLETE");
    await b.query("BEGIN");
    const apid = (await a.query("SELECT pg_backend_pid() p")).rows[0].p,
      bpid = (await b.query("SELECT pg_backend_pid() p")).rows[0].p;
    const waiting = b.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [
      f.uid,
    ]);
    await blocked(bpid, apid);
    await a.query("COMMIT");
    await waiting;
    await remove(b, id);
    await a.query("BEGIN");
    const cleanup = a.query("SELECT workout_cleanup_receipts($1,100) n", [
      f.uid,
    ]);
    await blocked(apid, bpid);
    await b.query("COMMIT");
    expect((await cleanup).rows[0].n).toBe(0);
    await a.query("COMMIT");
    expect(
      (
        await f.pool.query(
          "SELECT outcome FROM workout_mutation_receipt WHERE target_session_id=$1",
          [id],
        )
      ).rows,
    ).toEqual([{ outcome: "DELETED" }]);
  } finally {
    await a.query("ROLLBACK");
    await b.query("ROLLBACK");
    a.release();
    b.release();
    await disposeSession(id);
  }
});
