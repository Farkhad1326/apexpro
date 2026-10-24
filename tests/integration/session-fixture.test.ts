import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { isolatedCatalogDatabase } from "./catalog-database";
import { requireFixtureActor, sessionFixtureClock } from "./session-fixture";
import { resolveActor } from "@/server/auth/actor";

let f: Awaited<ReturnType<typeof isolatedCatalogDatabase>>;
let userId: string;
beforeAll(async () => {
  f = await isolatedCatalogDatabase();
  userId = (
    await f.pool.query(
      "INSERT INTO auth_user(name,email,email_verified) VALUES('Session clock fixture',$1,true) RETURNING id",
      [`${randomUUID()}@example.com`],
    )
  ).rows[0].id;
});
afterEach(async () => {
  await f.pool.query(
    "UPDATE auth_user SET status='ACTIVE',email_verified=true WHERE id=$1",
    [userId],
  );
});
afterAll(async () => {
  await f?.close();
});

it("persists the explicit fixture clock across commit and admits at that same instant", async () => {
  const clock = sessionFixtureClock(new Date("2026-01-01T00:00:00.000Z"));
  // Reproduce the observed DB-ahead-of-Node ordering deterministically, without
  // depending on the host clocks or mocking persistence/the production guard.
  const databaseTime = new Date(clock.createdAt.getTime() + 1);
  const c = await f.pool.connect();
  let sessionId: string;
  try {
    await c.query("BEGIN");
    sessionId = (
      await c.query(
        "INSERT INTO auth_session(user_id,token,created_at,expires_at) VALUES($1,$2,$3,$4) RETURNING id",
        [userId, randomUUID(), clock.createdAt, clock.expiresAt],
      )
    ).rows[0].id;
    await c.query("COMMIT");
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
  const reference = { userId, sessionId };
  const persisted = (
    await f.pool.query(
      "SELECT created_at,expires_at FROM auth_session WHERE id=$1",
      [sessionId],
    )
  ).rows[0];
  expect(persisted.created_at).toEqual(clock.createdAt);
  expect(persisted.expires_at).toEqual(clock.expiresAt);
  expect(databaseTime.getTime() - persisted.created_at.getTime()).toBe(1);
  const actor = requireFixtureActor(
    await resolveActor(f.db, async () => reference, clock.createdAt),
    reference,
  );
  expect(actor.authenticatedAt).toEqual(clock.createdAt);

  // The identical row with the old DB-ahead creation timestamp still fails
  // closed: the repair does not add tolerance or disable negative-age checks.
  await f.pool.query("UPDATE auth_session SET created_at=$2 WHERE id=$1", [
    sessionId,
    databaseTime,
  ]);
  expect(
    await resolveActor(f.db, async () => reference, clock.createdAt),
  ).toBeNull();
  await f.pool.query("UPDATE auth_session SET created_at=$2 WHERE id=$1", [
    sessionId,
    clock.createdAt,
  ]);
  expect(
    await resolveActor(f.db, async () => reference, clock.expiresAt),
  ).toBeNull();
  await f.pool.query("UPDATE auth_user SET status='SUSPENDED' WHERE id=$1", [
    userId,
  ]);
  expect(
    await resolveActor(f.db, async () => reference, clock.createdAt),
  ).toBeNull();
  await f.pool.query(
    "UPDATE auth_user SET status='ACTIVE',email_verified=false WHERE id=$1",
    [userId],
  );
  expect(
    await resolveActor(f.db, async () => reference, clock.createdAt),
  ).toBeNull();
});

it("fails the replacement-actor precondition on a missing persisted session", async () => {
  const reference = { userId, sessionId: randomUUID() };
  const actor = await resolveActor(f.db, async () => reference);
  expect(actor).toBeNull();
  expect(() => requireFixtureActor(actor, reference)).toThrow(
    "Fixture actor missing",
  );
});
