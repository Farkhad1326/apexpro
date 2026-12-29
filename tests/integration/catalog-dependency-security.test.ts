import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { expect, it } from "vitest";
import {
  committedTemplate,
  historicalMigrations,
  integrityFixture,
  persisted,
  rawTemplate,
  type IntegrityFixture,
} from "./program-integrity-fixture";
import { publicProgram } from "@/features/programs/server/service";

async function runtime(
  f: IntegrityFixture,
  work: (c: PoolClient) => Promise<void>,
) {
  const role = `apexpro_test_dependency_${randomUUID().replaceAll("-", "")}`;
  const c = await f.pool.connect();
  try {
    await c.query(
      `CREATE ROLE "${role}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`,
    );
    await c.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await c.query(`GRANT SELECT ON ALL TABLES IN SCHEMA public TO "${role}"`);
    await c.query(
      `GRANT INSERT,UPDATE,DELETE ON public.exercise, public.exercise_translation, public.exercise_muscle, public.exercise_equipment, public.training_program, public.program_revision, public.program_day, public.planned_exercise, public.template_publication TO "${role}"`,
    );
    const database = new URL(f.url).pathname.slice(1);
    await c.query(`GRANT TEMP ON DATABASE "${database}" TO "${role}"`);
    await c.query(`SET ROLE "${role}"`);
    expect(
      (
        await c.query(
          "SELECT has_database_privilege(current_user,current_database(),'TEMP') AS temp, has_schema_privilege(current_user,'public','CREATE') AS ddl, has_table_privilege(current_user,'public.exercise','UPDATE') AS dml, has_table_privilege(current_user,'public.exercise','TRUNCATE') AS truncate, (SELECT relowner=(SELECT oid FROM pg_roles WHERE rolname=current_user) FROM pg_class WHERE oid='public.exercise'::regclass) AS owner, rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls FROM pg_roles WHERE rolname=current_user",
        )
      ).rows[0],
    ).toEqual({
      temp: true,
      ddl: false,
      dml: true,
      truncate: false,
      owner: false,
      rolsuper: false,
      rolcreatedb: false,
      rolcreaterole: false,
      rolreplication: false,
      rolbypassrls: false,
    });
    await work(c);
  } finally {
    await c.query("ROLLBACK");
    await c.query("RESET ROLE");
    await c.query(`DROP OWNED BY "${role}"`);
    await c.query(`DROP ROLE "${role}"`);
    c.release();
  }
}

async function shadow(c: PoolClient, eid: string) {
  await c.query(
    "CREATE TEMP TABLE exercise AS SELECT * FROM public.exercise WHERE id=$1",
    [eid],
  );
  await c.query("UPDATE pg_temp.exercise SET status='draft'");
}

it("reproduces 0014 catalog republication and relationship lock shadowing with ordinary DML/TEMP", async () => {
  const old = historicalMigrations(14);
  const f = await integrityFixture(old.folder);
  try {
    const plan = f.plan(),
      eid = Object.values(plan.snapshots)[0]!.exerciseId;
    await f.pool.query(
      "UPDATE public.exercise SET status='archived' WHERE id=$1",
      [eid],
    );
    await runtime(f, async (c) => {
      await shadow(c, eid);
      const blocker = await f.pool.connect();
      try {
        await blocker.query("BEGIN");
        await blocker.query(
          "SELECT id FROM public.exercise WHERE id=$1 FOR UPDATE",
          [eid],
        );
        // No FK key change: an existing relationship edit must synchronize its parent.
        await c.query(
          "UPDATE public.exercise_translation SET description=description WHERE exercise_id=$1",
          [eid],
        );
        await blocker.query("ROLLBACK");
        await c.query(
          "UPDATE public.exercise SET status='published',provenance='' WHERE id=$1",
          [eid],
        );
        expect(
          (
            await f.pool.query(
              "SELECT status,provenance FROM public.exercise WHERE id=$1",
              [eid],
            )
          ).rows,
        ).toEqual([{ status: "published", provenance: "" }]);
        // Demonstrate the credible S5 dependency: status/version alone formerly trusted this row.
        const ref = await committedTemplate(f, plan);
        expect(await publicProgram(f.db, `integrity-${ref.pid}`)).toMatchObject(
          { ok: true, data: { id: ref.pid } },
        );
      } finally {
        await blocker.query("ROLLBACK");
        blocker.release();
      }
    });
  } finally {
    await f.close();
    old.close();
  }
});

for (const value of ["infinity", "-infinity"]) {
  it(`reproduces 0014 ${value} publication timestamp serialization failure`, async () => {
    const old = historicalMigrations(14);
    const f = await integrityFixture(old.folder);
    try {
      const ref = await committedTemplate(f);
      await f.pool.query(
        "UPDATE template_publication SET published_at=$2 WHERE program_id=$1",
        [ref.pid, value],
      );
      expect(
        (
          await f.pool.query(
            "SELECT published_at::text AS value FROM template_publication WHERE program_id=$1",
            [ref.pid],
          )
        ).rows,
      ).toEqual([{ value }]);
      expect(await publicProgram(f.db, `integrity-${ref.pid}`)).toMatchObject({
        ok: false,
        error: { code: "DEPENDENCY_UNAVAILABLE" },
      });
    } finally {
      await f.close();
      old.close();
    }
  });
}

it("rejects shadowed invalid republication, retains the real row and protects S5 canonical publication", async () => {
  const f = await integrityFixture();
  try {
    const plan = f.plan(),
      eid = Object.values(plan.snapshots)[0]!.exerciseId;
    await f.pool.query(
      "UPDATE public.exercise SET status='archived' WHERE id=$1",
      [eid],
    );
    const before = (
      await f.pool.query(
        "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
        [eid],
      )
    ).rows;
    await runtime(f, async (c) => {
      await shadow(c, eid);
      await expect(
        c.query(
          "UPDATE public.exercise SET status='published',provenance='' WHERE id=$1",
          [eid],
        ),
      ).rejects.toMatchObject({
        code: "23514",
        message: "Incomplete exercise publication",
      });
      expect(
        (
          await f.pool.query(
            "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
            [eid],
          )
        ).rows,
      ).toEqual(before);
      // Misleading temp publication status cannot make the archived canonical row eligible.
      await c.query("UPDATE pg_temp.exercise SET status='published'");
      await c.query("BEGIN");
      const ref = await rawTemplate(c, f, plan);
      await expect(c.query("COMMIT")).rejects.toMatchObject({
        code: "23514",
        message: "Publication canonical snapshot ineligible",
      });
      await c.query("ROLLBACK");
      expect(await persisted(f, ref.pid)).toEqual([]);
      // Even an atomic attempted invalid republication + S5 publication cannot commit.
      await c.query("UPDATE pg_temp.exercise SET status='draft'");
      await c.query("BEGIN");
      await c.query(
        "UPDATE public.exercise SET status='published',provenance='' WHERE id=$1",
        [eid],
      );
      const invalid = await rawTemplate(c, f, plan);
      await expect(c.query("COMMIT")).rejects.toMatchObject({
        code: "23514",
        message: "Incomplete exercise publication",
      });
      await c.query("ROLLBACK");
      expect(await persisted(f, invalid.pid)).toEqual([]);
      expect(
        (
          await f.pool.query(
            "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
            [eid],
          )
        ).rows,
      ).toEqual(before);
      // Ordinary valid republication still works in the same shadowing session.
      await c.query(
        "UPDATE public.exercise SET status='published' WHERE id=$1",
        [eid],
      );
      await c.query("BEGIN");
      const valid = await rawTemplate(c, f, plan);
      await c.query("COMMIT");
      expect(await publicProgram(f.db, `integrity-${valid.pid}`)).toMatchObject(
        { ok: true, data: { id: valid.pid } },
      );
    });
  } finally {
    await f.close();
  }
});

it("locks the real catalog parent in both connection orders despite a temporary exercise", async () => {
  const f = await integrityFixture();
  try {
    const eid = Object.values(f.plan().snapshots)[0]!.exerciseId;
    const before = (
      await f.pool.query(
        "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
        [eid],
      )
    ).rows;
    await runtime(f, async (c) => {
      await shadow(c, eid);
      const b = await f.pool.connect();
      try {
        await b.query("BEGIN");
        await b.query("SELECT id FROM public.exercise WHERE id=$1 FOR UPDATE", [
          eid,
        ]);
        await expect(
          c.query(
            "UPDATE public.exercise_translation SET description=description WHERE exercise_id=$1",
            [eid],
          ),
        ).rejects.toMatchObject({
          code: "55P03",
          message: expect.stringContaining(
            'could not obtain lock on row in relation "exercise"',
          ),
        });
        await b.query("ROLLBACK");
        await c.query("BEGIN");
        await c.query(
          "UPDATE public.exercise_translation SET description=description WHERE exercise_id=$1",
          [eid],
        );
        await b.query("BEGIN");
        await expect(
          b.query(
            "SELECT id FROM public.exercise WHERE id=$1 FOR UPDATE NOWAIT",
            [eid],
          ),
        ).rejects.toMatchObject({ code: "55P03" });
        await b.query("ROLLBACK");
        await c.query("COMMIT");
        expect(
          (
            await f.pool.query(
              "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
              [eid],
            )
          ).rows,
        ).toEqual(before);
      } finally {
        await b.query("ROLLBACK");
        b.release();
      }
    });
  } finally {
    await f.close();
  }
});

for (const value of ["infinity", "-infinity"]) {
  it(`rejects ${value} publication inserts and updates specifically, preserving valid detail serialization`, async () => {
    const f = await integrityFixture();
    try {
      await runtime(f, async (c) => {
        await c.query("BEGIN");
        const draft = await rawTemplate(c, f, f.plan(), { publish: false });
        await c.query("COMMIT");
        const draftBefore = await persisted(f, draft.pid);
        await c.query("BEGIN");
        await c.query(
          "UPDATE training_program SET status='published' WHERE id=$1",
          [draft.pid],
        );
        await expect(
          c.query(
            "INSERT INTO template_publication(program_id,revision_id,reviewed_by,published_at) VALUES ($1,$2,$3,$4)",
            [draft.pid, draft.rid, f.uid, value],
          ),
        ).rejects.toMatchObject({
          code: "23514",
          constraint: "publication_timestamp_finite",
        });
        await c.query("ROLLBACK");
        expect(await persisted(f, draft.pid)).toEqual(draftBefore);
        // Same complete fixture and SQL, with only the timestamp made finite.
        const finite = "2026-10-10T08:30:00.000Z";
        await c.query("BEGIN");
        await c.query(
          "UPDATE training_program SET status='published' WHERE id=$1",
          [draft.pid],
        );
        await c.query(
          "INSERT INTO template_publication(program_id,revision_id,reviewed_by,published_at) VALUES ($1,$2,$3,$4)",
          [draft.pid, draft.rid, f.uid, finite],
        );
        await c.query("COMMIT");
        const ref = draft;
        await c.query(
          "UPDATE template_publication SET published_at=$2 WHERE program_id=$1",
          [ref.pid, finite],
        );
        const before = await persisted(f, ref.pid);
        await expect(
          c.query(
            "UPDATE template_publication SET published_at=$2 WHERE program_id=$1",
            [ref.pid, value],
          ),
        ).rejects.toMatchObject({
          code: "23514",
          constraint: "publication_timestamp_finite",
        });
        expect(await persisted(f, ref.pid)).toEqual(before);
        const detail = await publicProgram(f.db, `integrity-${ref.pid}`);
        expect(detail).toMatchObject({
          ok: true,
          data: { id: ref.pid, publishedAt: finite },
        });
        expect(() => JSON.stringify(detail)).not.toThrow();
      });
    } finally {
      await f.close();
    }
  });

  it(`rolls back the entire 0015 upgrade on preexisting ${value} without silently changing data`, async () => {
    const old = historicalMigrations(14);
    const f = await integrityFixture(old.folder);
    try {
      const ref = await committedTemplate(f);
      await f.pool.query(
        "UPDATE template_publication SET published_at=$2 WHERE program_id=$1",
        [ref.pid, value],
      );
      const before = await persisted(f, ref.pid);
      await expect(
        migrate(f.db, { migrationsFolder: "./drizzle" }),
      ).rejects.toMatchObject({
        cause: { code: "23514", constraint: "publication_timestamp_finite" },
      });
      expect(await persisted(f, ref.pid)).toEqual(before);
      expect(
        (
          await f.pool.query(
            "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
          )
        ).rows[0].n,
      ).toBe(15);
      expect(
        (
          await f.pool.query(
            "SELECT proconfig FROM pg_proc WHERE oid='public.enforce_exercise_publication()'::regprocedure",
          )
        ).rows[0].proconfig,
      ).toBeNull();
      // Explicit test-operator correction only in this disposable database, then retry.
      await f.pool.query(
        "UPDATE template_publication SET published_at='2026-10-10T08:30:00Z' WHERE program_id=$1",
        [ref.pid],
      );
      await migrate(f.db, { migrationsFolder: "./drizzle" });
      expect(await publicProgram(f.db, `integrity-${ref.pid}`)).toMatchObject({
        ok: true,
        data: { publishedAt: "2026-10-10T08:30:00.000Z" },
      });
    } finally {
      await f.close();
      old.close();
    }
  });
}

it("upgrades valid applied-0014 content without drift and preserves invoker function ownership", async () => {
  const old = historicalMigrations(14);
  const f = await integrityFixture(old.folder);
  try {
    const ref = await committedTemplate(f),
      before = await persisted(f, ref.pid);
    const functions = [
      "protect_catalog_relationship",
      "enforce_exercise_publication",
      "protect_catalog_taxonomy",
      "meaningful_exercise_text",
      "valid_exercise_source",
    ];
    const ownership = async () =>
      (
        await f.pool.query(
          "SELECT proname,proowner,prosecdef,prosrc FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=ANY($1) ORDER BY proname",
          [functions],
        )
      ).rows;
    const original = await ownership();
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    expect(await ownership()).toEqual(original);
    for (const fn of original) expect(fn.prosecdef).toBe(false);
    const paths = (
      await f.pool.query(
        "SELECT proconfig FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=ANY($1)",
        [functions],
      )
    ).rows;
    expect(paths).toHaveLength(5);
    for (const row of paths)
      expect(row.proconfig).toEqual([
        "search_path=pg_catalog, public, pg_temp",
      ]);
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(19);
    expect(await persisted(f, ref.pid)).toEqual(before);
    expect(await publicProgram(f.db, `integrity-${ref.pid}`)).toMatchObject({
      ok: true,
      data: { id: ref.pid },
    });
  } finally {
    await f.close();
    old.close();
  }
});

it("rejects misleading temporary translations when validating real published catalog content", async () => {
  const f = await integrityFixture();
  try {
    const eid = Object.values(f.plan().snapshots)[0]!.exerciseId;
    const before = (
      await f.pool.query(
        "SELECT to_jsonb(t) AS row FROM public.exercise_translation t WHERE exercise_id=$1 ORDER BY locale",
        [eid],
      )
    ).rows;
    await runtime(f, async (c) => {
      await c.query(
        "CREATE TEMP TABLE exercise_translation AS SELECT * FROM public.exercise_translation WHERE exercise_id=$1",
        [eid],
      );
      await expect(
        c.query(
          "UPDATE public.exercise_translation SET approved=false WHERE exercise_id=$1 AND locale='az'",
          [eid],
        ),
      ).rejects.toMatchObject({
        code: "23514",
        message: "Incomplete exercise publication",
      });
      expect(
        (
          await f.pool.query(
            "SELECT to_jsonb(t) AS row FROM public.exercise_translation t WHERE exercise_id=$1 ORDER BY locale",
            [eid],
          )
        ).rows,
      ).toEqual(before);
    });
  } finally {
    await f.close();
  }
});

it("refuses an 0014 shadow-corrupted catalog upgrade transaction without partial migration changes", async () => {
  const old = historicalMigrations(14);
  const f = await integrityFixture(old.folder);
  try {
    const eid = Object.values(f.plan().snapshots)[0]!.exerciseId;
    await f.pool.query(
      "UPDATE public.exercise SET status='archived' WHERE id=$1",
      [eid],
    );
    await runtime(f, async (c) => {
      await shadow(c, eid);
      await c.query(
        "UPDATE public.exercise SET status='published',provenance='' WHERE id=$1",
        [eid],
      );
    });
    const before = (
      await f.pool.query(
        "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
        [eid],
      )
    ).rows;
    await expect(
      migrate(f.db, { migrationsFolder: "./drizzle" }),
    ).rejects.toMatchObject({
      cause: { code: "23514", message: "Incomplete exercise publication" },
    });
    expect(
      (
        await f.pool.query(
          "SELECT to_jsonb(e) AS row FROM public.exercise e WHERE id=$1",
          [eid],
        )
      ).rows,
    ).toEqual(before);
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(15);
    expect(
      (
        await f.pool.query(
          "SELECT proconfig FROM pg_proc WHERE oid='public.protect_catalog_relationship()'::regprocedure",
        )
      ).rows[0].proconfig,
    ).toBeNull();
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM pg_constraint WHERE conname='publication_timestamp_finite'",
        )
      ).rows[0].n,
    ).toBe(0);
  } finally {
    await f.close();
    old.close();
  }
});
