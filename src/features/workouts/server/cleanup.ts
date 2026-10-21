import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db/client";
import { failure, success, type Result } from "@/lib/result";
import { workoutFailure } from "@/features/workouts/server/diagnostics";

export const cleanupInput = z.strictObject({
  ownerId: z.uuid().toLowerCase(),
  batch: z.number().int().min(1).max(1000),
});

/** Operational only: deliberately absent from Server Actions and the runtime DB singleton. */
export async function cleanupWorkoutReceipts(
  db: Database,
  raw: unknown,
): Promise<Result<{ removed: number }>> {
  const input = cleanupInput.safeParse(raw);
  if (!input.success) return failure("VALIDATION_FAILED");
  const requestId = randomUUID();
  try {
    return await db.transaction(async (tx) => {
      const role = await tx.execute<{ allowed: boolean }>(sql`
        SELECT (current_user=session_user AND r.rolcanlogin AND NOT r.rolsuper
          AND NOT r.rolcreatedb AND NOT r.rolcreaterole AND NOT r.rolreplication
          AND NOT r.rolbypassrls
          -- MEMBER includes non-inherited and transitive SET ROLE authority.
          AND NOT pg_has_role(current_user,cleanup_owner.oid,'MEMBER')
          AND NOT pg_has_role(current_user,initializer_owner.oid,'MEMBER')
          AND NOT pg_has_role(current_user,generation_owner.oid,'MEMBER')
          AND NOT has_schema_privilege(current_user,'public','CREATE')
          AND has_function_privilege(current_user,p.oid,'EXECUTE')
          AND NOT has_function_privilege(current_user,i.oid,'EXECUTE')
          AND NOT has_table_privilege(current_user,'public.workout_session','INSERT,UPDATE,DELETE,TRUNCATE')
          AND NOT has_table_privilege(current_user,'public.workout_session_set','INSERT,UPDATE,DELETE,TRUNCATE')
          AND NOT has_table_privilege(current_user,'public.workout_owner_state','INSERT,UPDATE,DELETE,TRUNCATE')
          AND NOT has_table_privilege(current_user,'public.workout_mutation_receipt','INSERT,UPDATE,DELETE,TRUNCATE')
          -- Table inquiries do not detect column-only grants. These inquiries
          -- include effective inherited and PUBLIC privileges, without denying SELECT.
          AND NOT has_any_column_privilege(current_user,'public.workout_session','INSERT,UPDATE')
          AND NOT has_any_column_privilege(current_user,'public.workout_session_set','INSERT,UPDATE')
          AND NOT has_any_column_privilege(current_user,'public.workout_owner_state','INSERT,UPDATE')
          AND NOT has_any_column_privilege(current_user,'public.workout_mutation_receipt','INSERT,UPDATE')) AS allowed
        FROM pg_catalog.pg_roles r JOIN pg_catalog.pg_proc p
          ON p.oid=pg_catalog.to_regprocedure('public.workout_cleanup_receipts(uuid,integer)')
        JOIN pg_catalog.pg_proc i
          ON i.oid=pg_catalog.to_regprocedure('public.workout_initialize_owner(uuid)')
        JOIN pg_catalog.pg_proc g
          ON g.oid=pg_catalog.to_regprocedure('public.workout_advance_generation()')
        JOIN pg_catalog.pg_roles cleanup_owner ON cleanup_owner.oid=p.proowner
        JOIN pg_catalog.pg_roles initializer_owner ON initializer_owner.oid=i.proowner
        JOIN pg_catalog.pg_roles generation_owner ON generation_owner.oid=g.proowner
        WHERE r.rolname=current_user
      `);
      if (role.rows[0]?.allowed !== true) return failure("FORBIDDEN");
      const result = await tx.execute<{ removed: number }>(sql`
        SELECT public.workout_cleanup_receipts(${input.data.ownerId}::uuid,${input.data.batch}::integer) AS removed
      `);
      const removed = result.rows[0]?.removed;
      if (
        !Number.isInteger(removed) ||
        removed! < 0 ||
        removed! > input.data.batch
      )
        throw new Error("Invalid cleanup count");
      return success({ removed: removed! });
    });
  } catch (error) {
    return workoutFailure(error, "workouts.cleanup", requestId);
  }
}
