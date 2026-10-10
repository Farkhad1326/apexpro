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
it("upgrades Stage 4 without altering existing identities, exercise candidates or fitness preferences", async () => {
  const folder = mkdtempSync(join(tmpdir(), "apexpro-program-upgrade-"));
  mkdirSync(join(folder, "meta"));
  const journal = JSON.parse(
    readFileSync("drizzle/meta/_journal.json", "utf8"),
  ) as { entries: { idx: number; tag: string }[] };
  journal.entries = journal.entries.filter((e) => e.idx <= 10);
  writeFileSync(join(folder, "meta", "_journal.json"), JSON.stringify(journal));
  for (const e of journal.entries)
    copyFileSync(`drizzle/${e.tag}.sql`, join(folder, `${e.tag}.sql`));
  const f = await isolatedCatalogDatabase(folder);
  try {
    const u = (
      await f.pool.query(
        "INSERT INTO auth_user(name,email,email_verified) VALUES ('Upgrade','program-upgrade@example.com',true) RETURNING *",
      )
    ).rows[0];
    const p = (
      await f.pool.query(
        "INSERT INTO fitness_profile(user_id,objective) VALUES ($1,'strength') RETURNING *",
        [u.id],
      )
    ).rows[0];
    const e = (
      await f.pool.query(
        "INSERT INTO exercise(code,slug,tracking,resistance,movement,mechanics,laterality,updated_by) VALUES ('upgrade-exercise','upgrade-exercise','reps','bodyweight','squat','multi_joint','bilateral',$1) RETURNING *",
        [u.id],
      )
    ).rows[0];
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    await migrate(f.db, { migrationsFolder: "./drizzle" });
    expect(
      (await f.pool.query("SELECT * FROM auth_user WHERE id=$1", [u.id]))
        .rows[0],
    ).toEqual(u);
    expect(
      (
        await f.pool.query("SELECT * FROM fitness_profile WHERE user_id=$1", [
          u.id,
        ])
      ).rows[0],
    ).toEqual(p);
    expect(
      (await f.pool.query("SELECT * FROM exercise WHERE id=$1", [e.id]))
        .rows[0],
    ).toEqual(e);
    expect(
      (await f.pool.query("SELECT count(*)::int AS n FROM training_program"))
        .rows[0].n,
    ).toBe(0);
  } finally {
    await f.close();
    rmSync(folder, { recursive: true });
  }
});
