import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { expect, it } from "vitest";
import { user } from "@/db/schema/identity";
import { isolatedCatalogDatabase } from "./catalog-database";

it("upgrades an applied 0007 chain and rolls back rather than accepting legacy invalid publications", async () => {
  const folder = mkdtempSync(join(tmpdir(), "apexpro-migrations-"));
  mkdirSync(join(folder, "meta"));
  const journal = JSON.parse(
    readFileSync("drizzle/meta/_journal.json", "utf8"),
  ) as { entries: { idx: number; tag: string }[] };
  journal.entries = journal.entries.filter((entry) => entry.idx <= 7);
  writeFileSync(join(folder, "meta", "_journal.json"), JSON.stringify(journal));
  for (const entry of journal.entries)
    copyFileSync(`drizzle/${entry.tag}.sql`, join(folder, `${entry.tag}.sql`));
  const fixture = await isolatedCatalogDatabase(folder);
  try {
    const [editor] = await fixture.db
      .insert(user)
      .values({
        name: "Upgrade fixture",
        email: "upgrade@example.com",
        emailVerified: true,
      })
      .returning();
    const created = await fixture.pool.query(
      "INSERT INTO exercise (code, slug, tracking, resistance, movement, mechanics, laterality, provenance, sources, updated_by) VALUES ('upgrade-example', 'upgrade-example', 'reps', 'bodyweight', 'squat', 'multi_joint', 'bilateral', 'Isolated test editorial review', ARRAY['https://'], $1) RETURNING id",
      [editor!.id],
    );
    const id = created.rows[0].id as string;
    await fixture.pool.query(
      "INSERT INTO exercise_translation (exercise_id, locale, name, description, instructions, cautions, approved) SELECT $1, locale, 'Upgrade example', 'Description', ARRAY['Step one', 'Step two'], 'Caution', true FROM unnest(ARRAY['az','en']) locale",
      [id],
    );
    await fixture.pool.query(
      "INSERT INTO exercise_muscle VALUES ($1, 'quadriceps', 'primary')",
      [id],
    );
    await fixture.pool.query(
      "INSERT INTO exercise_equipment VALUES ($1, 'dumbbell', 0)",
      [id],
    );
    await fixture.pool.query(
      "UPDATE exercise SET status = 'published', editorial_approved = true, reviewed_by = updated_by, reviewed_at = now(), first_published_at = now() WHERE id = $1",
      [id],
    );
    // Preserve a real reproduction of the historical taxonomy bypass. Each
    // autocommit mutation succeeds under 0007; restore it before testing upgrade.
    for (const [table, code] of [
      ["muscle_translation", "quadriceps"],
      ["equipment_translation", "dumbbell"],
    ]) {
      const original = await fixture.pool.query(
        `SELECT label FROM ${table} WHERE code = $1 AND locale = 'az'`,
        [code],
      );
      await fixture.pool.query(
        `UPDATE ${table} SET label = '' WHERE code = $1 AND locale = 'az'`,
        [code],
      );
      expect(
        (
          await fixture.pool.query(
            `SELECT label FROM ${table} WHERE code = $1 AND locale = 'az'`,
            [code],
          )
        ).rows,
      ).toEqual([{ label: "" }]);
      expect(
        (
          await fixture.pool.query(
            "SELECT status FROM exercise WHERE id = $1",
            [id],
          )
        ).rows,
      ).toEqual([{ status: "published" }]);
      await fixture.pool.query(
        `DELETE FROM ${table} WHERE code = $1 AND locale = 'az'`,
        [code],
      );
      expect(
        (
          await fixture.pool.query(
            `SELECT label FROM ${table} WHERE code = $1 AND locale = 'az'`,
            [code],
          )
        ).rows,
      ).toEqual([]);
      await fixture.pool.query(
        `INSERT INTO ${table} (code, locale, label) VALUES ($1, 'az', $2)`,
        [code, original.rows[0].label],
      );
    }
    await expect(
      migrate(fixture.db, { migrationsFolder: "./drizzle" }),
    ).rejects.toThrow();
    expect(
      (
        await fixture.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows,
    ).toEqual([{ n: 8 }]);
    expect(
      (
        await fixture.pool.query(
          "SELECT to_regprocedure('valid_exercise_source(text)')::text AS function",
        )
      ).rows,
    ).toEqual([{ function: null }]);
    await fixture.pool.query(
      "UPDATE exercise SET sources = ARRAY['https://example.com/reference'] WHERE id = $1",
      [id],
    );
    await migrate(fixture.db, { migrationsFolder: "./drizzle" });
    await migrate(fixture.db, { migrationsFolder: "./drizzle" });
    expect(
      (
        await fixture.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows,
    ).toEqual([
      {
        n: (
          JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as {
            entries: unknown[];
          }
        ).entries.length,
      },
    ]);
    expect(
      (
        await fixture.pool.query(
          "SELECT id, status FROM exercise WHERE id = $1",
          [id],
        )
      ).rows,
    ).toEqual([{ id, status: "published" }]);
    await expect(
      fixture.pool.query(
        "UPDATE exercise SET sources = ARRAY['https://'] WHERE id = $1",
        [id],
      ),
    ).rejects.toMatchObject({ code: "23514" });
  } finally {
    await fixture.close();
    rmSync(folder, { recursive: true });
  }
});
