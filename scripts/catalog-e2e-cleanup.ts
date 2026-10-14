import { existsSync, readFileSync, unlinkSync } from "node:fs";
import pg from "pg";
import { env } from "@/server/config/env";
import { assertSafeTestDatabase } from "@/lib/database-safety";

const path = "test-results/catalog-database.json";
if (existsSync(path)) {
  const base = assertSafeTestDatabase(
    env.DATABASE_TEST_URL,
    env.DATABASE_URL,
    env.DATABASE_DIRECT_URL,
  );
  const data: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    !data ||
    typeof data !== "object" ||
    !("name" in data) ||
    typeof data.name !== "string" ||
    !/^apexpro_test_[a-f0-9]{32}$/.test(data.name)
  )
    throw new Error("Unsafe fixture cleanup target refused");
  const target = new URL(base);
  target.pathname = `/${data.name}`;
  assertSafeTestDatabase(
    target.href,
    env.DATABASE_URL,
    env.DATABASE_DIRECT_URL,
  );
  const admin = new pg.Pool({ connectionString: base, max: 1 });
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${data.name}" WITH (FORCE)`);
    for (const suffix of ["wd", "wc"])
      await admin.query(`DROP ROLE IF EXISTS "${data.name}_${suffix}"`);
  } finally {
    await admin.end();
  }
  unlinkSync(path);
  if (existsSync("test-results/catalog-fixture.json"))
    unlinkSync("test-results/catalog-fixture.json");
}
