import { defineConfig } from "drizzle-kit";
import { migrationDatabaseUrl } from "@/server/config/env";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/identity.ts",
  out: "./drizzle",
  // Generation/check need no connection. Migration commands validate separately.
  ...(process.argv.includes("migrate")
    ? { dbCredentials: { url: migrationDatabaseUrl() } }
    : {}),
  strict: true,
});
