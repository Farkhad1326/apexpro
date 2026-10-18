import {
  cleanupInput,
  cleanupWorkoutReceipts,
} from "@/features/workouts/server/cleanup";
import { createDatabase } from "@/db/client";
import { workoutCleanupDatabaseUrl } from "@/server/config/env";

const [apply, ownerId, batch = "100", ...extra] = process.argv.slice(2);
const input = cleanupInput.safeParse({
  ownerId,
  batch: /^[1-9][0-9]{0,3}$/.test(batch) ? Number(batch) : 0,
});
if (apply !== "--apply" || extra.length || !input.success) {
  console.error(
    "Usage: npm run workouts:cleanup -- --apply OWNER_UUID [BATCH_1_TO_1000]",
  );
  process.exitCode = 1;
} else {
  let connection: ReturnType<typeof createDatabase> | undefined;
  try {
    connection = createDatabase(workoutCleanupDatabaseUrl());
    const result = await cleanupWorkoutReceipts(connection.db, input.data);
    console.info(JSON.stringify(result));
    if (!result.ok) process.exitCode = 1;
  } catch {
    console.error(
      "Workout receipt cleanup unavailable; verify operational configuration securely.",
    );
    process.exitCode = 1;
  } finally {
    await connection?.pool.end();
  }
}
