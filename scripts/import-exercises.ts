import { createDatabase } from "@/db/client";
import { migrationDatabaseUrl } from "@/server/config/env";
import { resolveActor } from "@/server/auth/actor";
import { importCandidates } from "@/features/exercises/server/service";
import { initialExercises } from "@/features/exercises/domain/initial-content";
import { z } from "zod";

// Explicit connection and real staff session; no role or MFA bypass.
const args = process.argv.slice(2);
const [userId, sessionId] = args.filter((a) => !a.startsWith("--"));
if (
  !z.uuid().safeParse(userId).success ||
  !z.uuid().safeParse(sessionId).success ||
  args.some(
    (a) => a.startsWith("--") && !["--apply", "--dry-run"].includes(a),
  ) ||
  (args.includes("--apply") && args.includes("--dry-run"))
) {
  console.error(
    "Usage: npm run exercises:import -- USER_UUID SESSION_UUID [--dry-run|--apply]",
  );
  process.exitCode = 1;
} else {
  const { db, pool } = createDatabase(migrationDatabaseUrl());
  try {
    const actor = await resolveActor(db, async () => ({
      userId: userId!,
      sessionId: sessionId!,
    }));
    const result = await importCandidates(
      db,
      actor,
      initialExercises,
      !args.includes("--apply"),
    );
    console.log(JSON.stringify(result));
    if (!result.ok) process.exitCode = 1;
  } catch {
    console.error(
      "Exercise import unavailable; no raw database diagnostics are exposed.",
    );
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
