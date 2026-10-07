import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "@/db/client";
import { migrationDatabaseUrl } from "@/server/config/env";

const { db, pool } = createDatabase(migrationDatabaseUrl());
try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.info("Migrations applied.");
} catch {
  console.error(
    "Migration failed; inspect database connectivity and migration history securely.",
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
