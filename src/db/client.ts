import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { randomUUID } from "node:crypto";
import * as schema from "@/db/schema/identity";
import * as catalogSchema from "@/db/schema/exercises";
import { backendEnvironment } from "@/server/config/env";
import { logSecurity } from "@/server/logging/security";

export function createDatabase(connectionString: string) {
  const pool = new pg.Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 20_000,
  });
  pool.on("error", () =>
    logSecurity({
      requestId: randomUUID(),
      operation: "db.connection",
      status: "failed",
      category: "dependency",
    }),
  );
  return {
    db: drizzle(pool, { schema: { ...schema, ...catalogSchema } }),
    pool,
  };
}
export type Database = ReturnType<typeof createDatabase>["db"];
export type IdentityTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];
export type IdentityDatabase = Database | IdentityTransaction;
let runtime: ReturnType<typeof createDatabase> | undefined;
export function database(): Database {
  runtime ??= createDatabase(backendEnvironment().DATABASE_URL);
  return runtime.db;
}
