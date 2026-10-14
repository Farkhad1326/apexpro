import { migrate } from "drizzle-orm/node-postgres/migrator";
import { expect, it } from "vitest";
import {
  committedTemplate,
  historicalMigrations,
  integrityFixture,
  persisted,
  rawTemplate,
} from "./program-integrity-fixture";

it("reproduces all three original SQL bypasses on isolated 0013 databases", async () => {
  const old = historicalMigrations(13);
  const f = await integrityFixture(old.folder);
  try {
    const a = await committedTemplate(f),
      b = await committedTemplate(f);
    const beforeA = await persisted(f, a.pid);
    // Row DELETE guards are bypassed by a permitted TRUNCATE on leaf content.
    expect(
      (
        await f.pool.query(
          "SELECT has_table_privilege(current_user,'planned_exercise','TRUNCATE') AS allowed",
        )
      ).rows[0].allowed,
    ).toBe(true);
    await f.pool.query("TRUNCATE planned_exercise");
    const [lost] = await persisted(f, a.pid);
    expect(lost.entries).toBeNull();
    expect(lost.revisions).toEqual(beforeA[0].revisions);
    expect(lost.publication).toEqual(beforeA[0].publication);
    // DELETE previously enqueued no validation of the old published parent.
    await f.pool.query("DELETE FROM template_publication WHERE program_id=$1", [
      a.pid,
    ]);
    const [orphan] = await persisted(f, a.pid);
    expect(orphan.program.status).toBe("published");
    expect(orphan.publication).toBeNull();
    // Reassignment checked NEW only, even when OLD remained published.
    const c = await f.pool.connect();
    let target: Awaited<ReturnType<typeof rawTemplate>>;
    try {
      await c.query("BEGIN");
      target = await rawTemplate(c, f, f.plan(), { publish: false });
      await c.query(
        "UPDATE training_program SET status='published' WHERE id=$1",
        [target.pid],
      );
      await c.query(
        "UPDATE template_publication SET program_id=$2,revision_id=$3 WHERE program_id=$1",
        [b.pid, target.pid, target.rid],
      );
      await c.query("COMMIT");
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
    expect((await persisted(f, b.pid))[0]).toMatchObject({
      program: { status: "published" },
      publication: null,
    });
    expect((await persisted(f, target!.pid))[0].publication.revision_id).toBe(
      target!.rid,
    );
    // Complete editorial/review metadata, but no training days: previously valid SQL.
    const empty = f.plan();
    empty.days = [];
    const incomplete = await committedTemplate(f, empty);
    expect((await persisted(f, incomplete.pid))[0]).toMatchObject({
      program: { status: "published" },
      days: null,
      entries: null,
      publication: { revision_id: incomplete.rid },
    });
    await expect(
      migrate(f.db, { migrationsFolder: "./drizzle" }),
    ).rejects.toMatchObject({
      cause: { code: "23514", message: "Missing publication" },
    });
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(14);
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM pg_trigger WHERE tgname='planned_no_truncate'",
        )
      ).rows[0].n,
    ).toBe(0);
  } finally {
    await f.close();
    old.close();
  }
});

it("refuses to upgrade an applied-0013 structurally incomplete publication and rolls back the migration", async () => {
  const old = historicalMigrations(13);
  const f = await integrityFixture(old.folder);
  try {
    const p = f.plan();
    p.days = [];
    const ref = await committedTemplate(f, p);
    const before = await persisted(f, ref.pid);
    await expect(
      migrate(f.db, { migrationsFolder: "./drizzle" }),
    ).rejects.toMatchObject({
      cause: {
        code: "23514",
        message: "Publication requires nonempty bilingual days",
      },
    });
    expect(await persisted(f, ref.pid)).toEqual(before);
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(14);
    expect(
      (
        await f.pool.query(
          "SELECT to_regprocedure('program_publication_ready(uuid,boolean)') AS fn",
        )
      ).rows[0].fn,
    ).toBeNull();
  } finally {
    await f.close();
    old.close();
  }
});

it("upgrades valid applied-0013 data without changing immutable content, publication or lifecycle metadata", async () => {
  const old = historicalMigrations(13);
  const f = await integrityFixture(old.folder);
  try {
    const ref = await committedTemplate(f);
    const before = await persisted(f, ref.pid);
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    expect(
      (
        await f.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(18);
    expect(await persisted(f, ref.pid)).toEqual(before);
    await expect(
      f.pool.query("DELETE FROM template_publication WHERE program_id=$1", [
        ref.pid,
      ]),
    ).rejects.toMatchObject({ code: "23514", message: "Missing publication" });
    await expect(
      f.pool.query("TRUNCATE planned_exercise CASCADE"),
    ).rejects.toMatchObject({
      code: "23514",
      message: "Protected program structures cannot be truncated",
    });
    expect(await persisted(f, ref.pid)).toEqual(before);
  } finally {
    await f.close();
    old.close();
  }
});
