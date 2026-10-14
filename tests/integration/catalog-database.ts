import { randomUUID } from "node:crypto";
import pg from "pg";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "@/db/client";
import { assertSafeTestDatabase } from "@/lib/database-safety";
import { env } from "@/server/config/env";
import { provisionWorkoutOwners } from "./workout-provision";

export async function isolatedCatalogDatabase(migrationsFolder = "./drizzle") {
  const base = assertSafeTestDatabase(
    env.DATABASE_TEST_URL,
    env.DATABASE_URL,
    env.DATABASE_DIRECT_URL,
  );
  const name = `apexpro_test_${randomUUID().replaceAll("-", "")}`;
  const url = new URL(base);
  url.pathname = `/${name}`;
  const admin = new pg.Pool({ connectionString: base, max: 1 });
  const { db, pool } = createDatabase(assertSafeTestDatabase(url.href));
  await admin.query(`CREATE DATABASE "${name}"`);
  const dropWorkoutOwners = await provisionWorkoutOwners(admin, name);
  const close = async () => {
    await pool.end();
    await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
    await dropWorkoutOwners();
    await admin.end();
  };
  try {
    const tables = await pool.query(
      "SELECT count(*)::int AS count FROM pg_tables WHERE schemaname = 'public'",
    );
    if (tables.rows[0]?.count !== 0)
      throw new Error("Test database was not empty");
    await migrate(db, { migrationsFolder });
    await migrate(db, { migrationsFolder });
    return { db, pool, url: url.href, close };
  } catch (error) {
    await close();
    throw error;
  }
}
