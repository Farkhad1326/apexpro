import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { createDatabase } from "@/db/client";
import { user, userRole } from "@/db/schema/identity";
import { backendEnvironment, manualQaEnabled } from "@/server/config/env";
import {
  lockAccountAdministration,
  lockIdentity,
} from "@/server/identity/repository";

// No credentials, verification, sessions or SUPERADMIN assignments are created here.
const [userId, email, confirmation, ...extra] = process.argv.slice(2);
if (
  !manualQaEnabled() ||
  !z.uuid().safeParse(userId).success ||
  !z.email().safeParse(email).success ||
  confirmation !== "--grant-local-qa-admin" ||
  extra.length
) {
  console.error(
    "Development only. Usage: node --env-file=.env.local --conditions=react-server --import=tsx scripts/qa-grant-admin.ts USER_UUID EMAIL --grant-local-qa-admin (NODE_ENV=development)",
  );
  process.exitCode = 1;
} else {
  const { db, pool } = createDatabase(backendEnvironment().DATABASE_URL);
  try {
    await db.transaction(async (tx) => {
      const identity = await tx.execute<{ database: string; tls: boolean }>(sql`
        SELECT current_database() AS database,
          (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS tls
      `);
      if (
        identity.rows[0]?.database !== "apexpro_dev" ||
        !identity.rows[0]?.tls
      )
        throw new Error("Development database identity required");
      await lockAccountAdministration(tx);
      await lockIdentity(tx, userId!);
      const [target] = await tx.select().from(user).where(eq(user.id, userId!));
      if (
        !target ||
        target.email !== email ||
        !target.emailVerified ||
        target.status !== "ACTIVE"
      )
        throw new Error("Verified active target required");
      const assignments = await tx
        .select()
        .from(userRole)
        .where(eq(userRole.userId, userId!));
      if (assignments.some((a) => a.role !== "USER"))
        throw new Error("Target already has staff authority");
      await tx.insert(userRole).values({ userId: userId!, role: "ADMIN" });
    });
    console.log(
      "Explicit local QA ADMIN grant applied to the specified verified account. MFA is still required.",
    );
  } catch {
    console.error(
      "Grant refused or unavailable. No diagnostics or credentials exposed.",
    );
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
