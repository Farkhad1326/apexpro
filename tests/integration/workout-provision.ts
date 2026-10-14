import type { Pool } from "pg";

/** Only new UUID-named disposable databases; never runtime/direct provisioning. */
export async function provisionWorkoutOwners(admin: Pool, database: string) {
  if (!/^apexpro_test_[a-f0-9]{32}$/.test(database))
    throw new Error("Unsafe workout provisioning target");
  const owners = [`${database}_wd`, `${database}_wc`];
  for (const role of owners) {
    await admin.query(
      `CREATE ROLE "${role}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
  }
  await admin.query(
    `ALTER DATABASE "${database}" SET apexpro.workout_owner_role TO '${owners[0]}'`,
  );
  await admin.query(
    `ALTER DATABASE "${database}" SET apexpro.workout_cleanup_owner_role TO '${owners[1]}'`,
  );
  return async () => {
    // Call only after this disposable database has been dropped.
    for (const role of owners) await admin.query(`DROP ROLE "${role}"`);
  };
}
