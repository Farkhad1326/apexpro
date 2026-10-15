import { randomUUID } from "node:crypto";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { expect, it } from "vitest";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { planInput } from "@/features/programs/domain/contracts";
import {
  committedTemplate,
  historicalMigrations,
  integrityFixture,
  persisted,
} from "./program-integrity-fixture";

it.each([
  {
    name: "A: completed with pending slots",
    state: "COMPLETED",
    statuses: ["PENDING", "PENDING", "PENDING"],
    acknowledged: false,
    valid: false,
    mode: "reps",
  },
  {
    name: "B: completed with only skipped slots",
    state: "COMPLETED",
    statuses: ["SKIPPED", "SKIPPED", "SKIPPED"],
    acknowledged: true,
    valid: false,
    mode: "reps",
  },
  {
    name: "C: completed without skipped acknowledgement",
    state: "COMPLETED",
    statuses: ["COMPLETED", "SKIPPED", "COMPLETED"],
    acknowledged: false,
    valid: false,
    mode: "reps",
  },
  {
    name: "D: completed with an explicit zero-repetition attempt",
    state: "COMPLETED",
    statuses: ["COMPLETED", "SKIPPED", "SKIPPED"],
    acknowledged: true,
    valid: true,
    mode: "reps",
  },
  {
    name: "D: completed with an explicit zero-distance attempt",
    state: "COMPLETED",
    statuses: ["COMPLETED", "SKIPPED", "SKIPPED"],
    acknowledged: true,
    valid: true,
    mode: "distance_duration",
  },
  {
    name: "D: completed without skips needs no acknowledgement",
    state: "COMPLETED",
    statuses: ["COMPLETED", "COMPLETED", "COMPLETED"],
    acknowledged: false,
    valid: true,
    mode: "reps",
  },
  {
    name: "E: cancelled retains pending and saved results",
    state: "CANCELLED",
    statuses: ["COMPLETED", "PENDING", "SKIPPED"],
    acknowledged: false,
    valid: true,
    mode: "reps",
  },
] as const)(
  "audits applied 0016 terminal readiness — $name",
  async (testCase) => {
    const old = historicalMigrations(16),
      f = await integrityFixture(old.folder);
    try {
      const plan = f.plan(testCase.mode),
        saved = await saveProgram(f.db, f.actor, null, planInput(plan));
      if (!saved.ok) throw new Error("Fixture save failed");
      const active = await transitionProgram(
        f.db,
        f.actor,
        saved.data,
        "activate",
      );
      if (!active.ok) throw new Error("Fixture activation failed");
      const rid = (
        await f.pool.query(
          "SELECT id FROM program_revision WHERE program_id=$1 AND version=$2",
          [active.data.id, active.data.version],
        )
      ).rows[0].id;
      const id = randomUUID(),
        day = plan.days[0]!,
        entry = day.exercises[0]!;
      // Seed historical data before 0017, without disabling or bypassing installed guards.
      await f.pool.query(
        "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,1)",
        [f.uid],
      );
      await f.pool.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation,state,sets_initialized,ended_at,skipped_sets_acknowledged) VALUES($1,$2,$3,$4,$5,0,$6,true,now(),$7)",
        [
          id,
          f.uid,
          active.data.id,
          rid,
          day.id,
          testCase.state,
          testCase.acknowledged,
        ],
      );
      for (const [index, status] of testCase.statuses.entries()) {
        const completed = status === "COMPLETED",
          distance = testCase.mode === "distance_duration";
        await f.pool.query(
          "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count,status,reps,distance_meters,duration_seconds) VALUES($1,$2,$3,$4,$5,$6,$7,3,$8,$9,$10,$11)",
          [
            f.uid,
            id,
            rid,
            day.id,
            entry.id,
            index + 1,
            testCase.mode,
            status,
            completed && !distance ? 0 : null,
            completed && distance ? "0" : null,
            completed && distance ? 1 : null,
          ],
        );
      }
      const data = async () =>
        (
          await f.pool.query(
            "SELECT (SELECT jsonb_agg(to_jsonb(p) ORDER BY id) FROM workout_session p) sessions,(SELECT jsonb_agg(to_jsonb(s) ORDER BY session_id,planned_entry_id,set_ordinal) FROM workout_session_set s) sets,(SELECT jsonb_agg(to_jsonb(o) ORDER BY owner_id) FROM workout_owner_state o) owners,(SELECT jsonb_agg(to_jsonb(r) ORDER BY owner_id,request_id) FROM workout_mutation_receipt r) receipts",
          )
        ).rows;
      const installation = async () =>
        (
          await f.pool.query(
            "SELECT (SELECT jsonb_agg(jsonb_build_array(p.oid,p.proowner,p.proacl,pg_get_functiondef(p.oid)) ORDER BY p.oid) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind='f') functions,(SELECT jsonb_agg(jsonb_build_array(t.oid,pg_get_triggerdef(t.oid)) ORDER BY t.oid) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relname LIKE 'workout_%') triggers,(SELECT jsonb_agg(jsonb_build_array(c.oid,c.relacl) ORDER BY c.oid) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') grants,(SELECT jsonb_agg(jsonb_build_array(a.attrelid,a.attnum,a.attacl) ORDER BY a.attrelid,a.attnum) FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND a.attnum>0) column_grants",
          )
        ).rows;
      const before = await data(),
        source = await persisted(f, active.data.id),
        installed = await installation(),
        schemaGrants = await f.pool.query(
          "SELECT nspacl FROM pg_namespace WHERE nspname='public'",
        );
      if (!testCase.valid) {
        await expect(
          migrate(f.db, { migrationsFolder: "./drizzle" }),
        ).rejects.toMatchObject({
          cause: {
            code: "23514",
            message: "Invalid preexisting workout completion",
          },
        });
        expect(await installation()).toEqual(installed);
        expect(
          (
            await f.pool.query(
              "SELECT nspacl FROM pg_namespace WHERE nspname='public'",
            )
          ).rows,
        ).toEqual(schemaGrants.rows);
      } else {
        await migrate(f.db, { migrationsFolder: "./drizzle" });
        const installedOnce = await installation();
        await migrate(f.db, { migrationsFolder: "./drizzle" });
        expect(await installation()).toEqual(installedOnce);
        expect(
          (
            await f.pool.query(
              "SELECT tgname FROM pg_trigger WHERE NOT tgisinternal AND tgname LIKE 'workout_%' ORDER BY tgname",
            )
          ).rows.map((r) => r.tgname),
        ).toEqual([
          "workout_child_guard",
          "workout_generation_delete",
          "workout_generation_insert",
          "workout_initialized",
          "workout_owner_no_truncate",
          "workout_owner_protected",
          "workout_parent_guard",
          "workout_parent_no_truncate",
          "workout_receipt_consistent",
          "workout_receipt_no_truncate",
          "workout_receipt_protected",
          "workout_results_version",
          "workout_set_no_truncate",
        ]);
        expect(
          (
            await f.pool.query(
              "SELECT count(*)::int n FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND proname LIKE 'workout_%'",
            )
          ).rows[0].n,
        ).toBe(11);
      }
      expect(
        (
          await f.pool.query(
            "SELECT count(*)::int n FROM drizzle.__drizzle_migrations",
          )
        ).rows[0].n,
      ).toBe(testCase.valid ? 18 : 17);
      expect(await data()).toEqual(before);
      expect(await persisted(f, active.data.id)).toEqual(source);
    } finally {
      await f.close();
      old.close();
    }
  },
);

it("upgrades applied 0015 twice preserving sealed Stage 5 records and guards", async () => {
  const old = historicalMigrations(15),
    f = await integrityFixture(old.folder);
  try {
    const ref = await committedTemplate(f),
      before = await persisted(f, ref.pid);
    const guards = await f.pool.query(
      "SELECT proname,pg_get_functiondef(oid) body FROM pg_proc WHERE proname LIKE 'program_%' ORDER BY proname",
    );
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(18);
    expect(await persisted(f, ref.pid)).toEqual(before);
    expect(
      (
        await f.pool.query(
          "SELECT proname,pg_get_functiondef(oid) body FROM pg_proc WHERE proname LIKE 'program_%' ORDER BY proname",
        )
      ).rows,
    ).toEqual(guards.rows);
    await expect(
      f.pool.query("DELETE FROM program_revision WHERE id=$1", [ref.rid]),
    ).rejects.toMatchObject({ code: "23514" });
  } finally {
    await f.close();
    old.close();
  }
});

it("cleans expired minimal deletion evidence through a separate restricted caller without resetting generation", async () => {
  const old = historicalMigrations(16),
    f = await integrityFixture(old.folder);
  const request = randomUUID(),
    target = randomUUID(),
    caller = `apexpro_test_cleanup_${randomUUID().replaceAll("-", "")}`;
  try {
    // Historical seed before guards: do not disable triggers or rewrite an immutable receipt.
    await f.pool.query(
      "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,2)",
      [f.uid],
    );
    await f.pool.query(
      "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,created_at,retain_until) VALUES($1,$2,'DELETE',$3,$4,'DELETED',2,clock_timestamp()-interval '2 days'-interval '1 hour',clock_timestamp()-interval '2 days'+interval '1 hour',clock_timestamp()-interval '2 days',clock_timestamp()-interval '1 day')",
      [f.uid, request, target, "a".repeat(64)],
    );
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    const c = await f.pool.connect();
    try {
      await c.query(
        `CREATE ROLE "${caller}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
      );
      await c.query(`GRANT USAGE ON SCHEMA public TO "${caller}"`);
      await c.query(
        `GRANT EXECUTE ON FUNCTION workout_cleanup_receipts(uuid,integer) TO "${caller}"`,
      );
      await c.query(`SET ROLE "${caller}"`);
      await expect(
        c.query("DELETE FROM workout_mutation_receipt"),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        c.query("SELECT workout_initialize_owner($1)", [f.uid]),
      ).rejects.toMatchObject({ code: "42501" });
      expect(
        (await c.query("SELECT workout_cleanup_receipts($1,1) n", [f.uid]))
          .rows[0].n,
      ).toBe(1);
      expect(
        (await c.query("SELECT workout_cleanup_receipts($1,1) n", [f.uid]))
          .rows[0].n,
      ).toBe(0);
      await c.query("RESET ROLE");
      expect(
        (
          await c.query(
            "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
            [f.uid],
          )
        ).rows[0].start_generation,
      ).toBe("2");
      expect(
        (
          await c.query(
            "SELECT * FROM workout_mutation_receipt WHERE request_id=$1",
            [request],
          )
        ).rows,
      ).toEqual([]);
      await expect(
        c.query(
          "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,0)",
          [randomUUID(), f.uid, randomUUID(), randomUUID(), randomUUID()],
        ),
      ).rejects.toMatchObject({
        code: "23514",
        message: "Stale or exhausted workout generation",
      });
    } finally {
      await c.query("RESET ROLE");
      await c.query(`DROP OWNED BY "${caller}"`);
      await c.query(`DROP ROLE "${caller}"`);
      c.release();
    }
  } finally {
    await f.close();
    old.close();
  }
});

it("rejects unsafe configured owners and atomically rolls back an applied 0015 upgrade", async () => {
  const old = historicalMigrations(15),
    f = await integrityFixture(old.folder);
  try {
    // Use a pinned client so migration sees the deliberately unsafe LOGIN owner.
    const c = await f.pool.connect();
    try {
      await c.query("SET apexpro.workout_owner_role TO 'apexpro_test'");
      const { drizzle } = await import("drizzle-orm/node-postgres");
      await expect(
        migrate(drizzle(c), { migrationsFolder: "./drizzle" }),
      ).rejects.toMatchObject({
        cause: { message: "Unsafe workout function owner" },
      });
      expect(
        (
          await c.query(
            "SELECT count(*)::int n FROM drizzle.__drizzle_migrations",
          )
        ).rows[0].n,
      ).toBe(16);
      expect(
        (await c.query("SELECT to_regclass('public.workout_session') t"))
          .rows[0].t,
      ).toBeNull();
    } finally {
      c.release();
    }
  } finally {
    await f.close();
    old.close();
  }
});

it("fails safely at BIGINT generation exhaustion without Number conversion", async () => {
  const old = historicalMigrations(16),
    f = await integrityFixture(old.folder);
  try {
    const p = f.plan(),
      saved = await saveProgram(f.db, f.actor, null, planInput(p));
    if (!saved.ok) throw new Error("Fixture save failed");
    const active = await transitionProgram(
      f.db,
      f.actor,
      saved.data,
      "activate",
    );
    if (!active.ok) throw new Error("Fixture activation failed");
    const rid = (
      await f.pool.query(
        "SELECT id FROM program_revision WHERE program_id=$1 AND version=$2",
        [active.data.id, active.data.version],
      )
    ).rows[0].id;
    await f.pool.query(
      "INSERT INTO workout_owner_state(owner_id,start_generation) VALUES($1,$2)",
      [f.uid, "9223372036854775806"],
    );
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    const id = randomUUID(),
      c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      await c.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
        [id, f.uid, active.data.id, rid, p.days[0]!.id, "9223372036854775806"],
      );
      const entry = p.days[0]!.exercises[0]!;
      await c.query(
        "INSERT INTO workout_session_set(owner_id,session_id,revision_id,day_id,planned_entry_id,set_ordinal,tracking,planned_set_count) SELECT $1,$2,$3,$4,$5,n,'reps',3 FROM generate_series(1,3) n",
        [f.uid, id, rid, p.days[0]!.id, entry.id],
      );
      await c.query(
        "UPDATE workout_session SET sets_initialized=true WHERE id=$1",
        [id],
      );
      await c.query(
        "UPDATE workout_session SET state='CANCELLED',version=version+1 WHERE id=$1",
        [id],
      );
      await c.query("COMMIT");
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
    await expect(
      f.pool.query(
        "INSERT INTO workout_session(id,owner_id,program_id,revision_id,day_id,start_generation) VALUES($1,$2,$3,$4,$5,$6)",
        [
          randomUUID(),
          f.uid,
          active.data.id,
          rid,
          p.days[0]!.id,
          "9223372036854775807",
        ],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    expect(
      (
        await f.pool.query(
          "SELECT start_generation FROM workout_owner_state WHERE owner_id=$1",
          [f.uid],
        )
      ).rows[0].start_generation,
    ).toBe("9223372036854775807");
    await expect(
      f.pool.query("DELETE FROM workout_session WHERE id=$1", [id]),
    ).rejects.toMatchObject({ code: "23514" });
    await expect(
      f.pool.query(
        "INSERT INTO workout_mutation_receipt(owner_id,request_id,operation,target_session_id,request_digest,outcome,generation_after,ticket_issued_at,ticket_expires_at,retain_until) VALUES($1,$2,'DELETE',$3,$4,'DELETED',$5,clock_timestamp()-interval '1 second',clock_timestamp()+interval '1 hour',clock_timestamp()+interval '1 day')",
        [f.uid, randomUUID(), id, "a".repeat(64), "9223372036854775807"],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    expect(
      (
        await f.pool.query("SELECT state FROM workout_session WHERE id=$1", [
          id,
        ])
      ).rows,
    ).toEqual([{ state: "CANCELLED" }]);
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int n FROM workout_session_set WHERE session_id=$1",
          [id],
        )
      ).rows[0].n,
    ).toBe(3);
  } finally {
    await f.close();
    old.close();
  }
});
