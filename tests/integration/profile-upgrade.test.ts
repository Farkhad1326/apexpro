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
import { isolatedCatalogDatabase } from "./catalog-database";

it("preserves applied 0009 and fails 0010 safely on invalid existing metadata", async () => {
  const folder = mkdtempSync(join(tmpdir(), "apexpro-profile-upgrade-"));
  mkdirSync(join(folder, "meta"));
  const journal = JSON.parse(
    readFileSync("drizzle/meta/_journal.json", "utf8"),
  ) as { entries: { idx: number; tag: string }[] };
  journal.entries = journal.entries.filter((entry) => entry.idx <= 9);
  writeFileSync(join(folder, "meta", "_journal.json"), JSON.stringify(journal));
  for (const entry of journal.entries)
    copyFileSync(`drizzle/${entry.tag}.sql`, join(folder, `${entry.tag}.sql`));
  const fixture = await isolatedCatalogDatabase(folder);
  try {
    const owner = (
      await fixture.pool.query(
        "INSERT INTO auth_user (name,email,email_verified) VALUES ('Upgrade','metadata@example.com',true) RETURNING id",
      )
    ).rows[0].id;
    // Reproduce the original direct-SQL limitation under unchanged 0009.
    const invalid = (
      await fixture.pool.query(
        "INSERT INTO anthropometric_observation (user_id,type,value,unit,observed_at,created_at,updated_at) VALUES ($1,'weight',80,'kg','1901-01-01','infinity','infinity') RETURNING id",
        [owner],
      )
    ).rows[0].id;
    await expect(
      migrate(fixture.db, { migrationsFolder: "./drizzle" }),
    ).rejects.toThrow();
    expect(
      (
        await fixture.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(10);
    expect(
      (
        await fixture.pool.query(
          "SELECT created_at::text FROM anthropometric_observation WHERE id=$1",
          [invalid],
        )
      ).rows[0].created_at,
    ).toBe("infinity");
    // Explicit test-fixture correction; migration itself never rewrites data.
    await fixture.pool.query(
      "UPDATE anthropometric_observation SET created_at='2020-01-01', updated_at='2020-01-01' WHERE id=$1",
      [invalid],
    );
    await migrate(fixture.db, { migrationsFolder: "./drizzle" });
    await migrate(fixture.db, { migrationsFolder: "./drizzle" });
    expect(
      (
        await fixture.pool.query(
          "SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations",
        )
      ).rows[0].n,
    ).toBe(
      JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")).entries
        .length,
    );
    await expect(
      fixture.pool.query(
        "UPDATE anthropometric_observation SET updated_at='infinity' WHERE id=$1",
        [invalid],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    expect(
      (
        await fixture.pool.query(
          "SELECT value,observed_at::text FROM anthropometric_observation WHERE id=$1",
          [invalid],
        )
      ).rows[0],
    ).toMatchObject({ value: "80", observed_at: "1901-01-01 00:00:00+00" });
  } finally {
    await fixture.close();
    rmSync(folder, { recursive: true });
  }
});
