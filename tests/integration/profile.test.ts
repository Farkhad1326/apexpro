import { sessionFixtureClock } from "./session-fixture";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { session, user, userRole } from "@/db/schema/identity";
import {
  availableEquipment,
  fitnessProfile,
  observation,
} from "@/db/schema/profile";
import { resolveActor } from "@/server/auth/actor";
import type { Actor, Role } from "@/lib/identity";
import { emptyProfile } from "@/features/profile/domain/contracts";
import {
  deleteObservation,
  getHistory,
  getObservation,
  getProfile,
  saveObservation,
  saveProfile,
} from "@/features/profile/server/service";
import { isolatedCatalogDatabase } from "./catalog-database";
let fixture: Awaited<ReturnType<typeof isolatedCatalogDatabase>>;
let owner: Actor;
let other: Actor;
let admin: Actor;
let superadmin: Actor;
async function identity(role: Role = "USER") {
  const [record] = await fixture.db
    .insert(user)
    .values({
      name: "Private isolated fixture",
      email: `${randomUUID()}@example.com`,
      emailVerified: true,
    })
    .returning();
  if (role !== "USER")
    await fixture.db.insert(userRole).values({ userId: record!.id, role });
  const clock = sessionFixtureClock();
  const [s] = await fixture.db
    .insert(session)
    .values({
      userId: record!.id,
      token: randomUUID(),
      ...clock,
    })
    .returning();
  const actor = await resolveActor(
    fixture.db,
    async () => ({
      userId: record!.id,
      sessionId: s!.id,
    }),
    clock.createdAt,
  );
  if (!actor) throw new Error("Fixture actor missing");
  return actor;
}
const input = (value = "80") => ({
  type: "weight",
  value,
  unit: "kg",
  observedAt: "2020-05-01T12:00:00Z",
  method: "unspecified",
});
async function add(actor = owner, value = "80") {
  const result = await saveObservation(fixture.db, actor, input(value));
  if (!result.ok) throw new Error("Fixture observation failed");
  return { id: result.data.id, version: result.data.version };
}
beforeAll(async () => {
  fixture = await isolatedCatalogDatabase();
  owner = await identity();
  other = await identity();
  admin = await identity("ADMIN");
  superadmin = await identity("SUPERADMIN");
});
afterAll(async () => {
  await fixture?.close();
});
it("migrates the complete fresh chain with three new tables and indexes", async () => {
  const result = await fixture.pool.query(
    "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename IN ('fitness_profile','profile_equipment','anthropometric_observation')",
  );
  expect(result.rows).toHaveLength(3);
  expect(
    (
      await fixture.pool.query(
        "SELECT indexname FROM pg_indexes WHERE indexname='observation_owner_date_idx'",
      )
    ).rows,
  ).toHaveLength(1);
});
it("creates and updates a partial profile, with one profile per user", async () => {
  expect(await saveProfile(fixture.db, owner, 0, emptyProfile)).toMatchObject({
    ok: true,
    data: { version: 1 },
  });
  expect(await saveProfile(fixture.db, owner, 0, emptyProfile)).toMatchObject({
    ok: false,
    error: { code: "CONFLICT" },
  });
  expect(
    await saveProfile(fixture.db, owner, 1, {
      ...emptyProfile,
      objective: "strength",
      equipment: ["dumbbell"],
    }),
  ).toMatchObject({ ok: true, data: { version: 2 } });
  expect(await getProfile(fixture.db, owner, "az")).toMatchObject({
    ok: true,
    data: {
      profile: {
        objective: "strength",
        equipment: ["dumbbell"],
        experience: null,
      },
    },
  });
  expect(
    await fixture.db
      .select()
      .from(fitnessProfile)
      .where(eq(fitnessProfile.userId, owner.userId)),
  ).toHaveLength(1);
});
it("rejects forged profile owners and nonexistent equipment without modifying persisted preferences", async () => {
  for (const fields of [
    { userId: other.userId },
    { equipment: ["missing-equipment"] },
  ])
    expect(
      (await saveProfile(fixture.db, owner, 2, { ...emptyProfile, ...fields }))
        .ok,
    ).toBe(false);
  expect(await getProfile(fixture.db, owner, "en")).toMatchObject({
    ok: true,
    data: { profile: { version: 2, equipment: ["dumbbell"] } },
  });
});
it("serializes simultaneous conflicting profile edits with one successful writer", async () => {
  const results = await Promise.all([
    saveProfile(fixture.db, owner, 2, {
      ...emptyProfile,
      objective: "strength",
    }),
    saveProfile(fixture.db, owner, 2, {
      ...emptyProfile,
      objective: "endurance",
    }),
  ]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(
    results.filter((r) => !r.ok && r.error.code === "CONFLICT"),
  ).toHaveLength(1);
  expect(await getProfile(fixture.db, owner, "en")).toMatchObject({
    ok: true,
    data: { profile: { version: 3 } },
  });
});
it("keeps equipment foreign keys and profile uniqueness authoritative in PostgreSQL", async () => {
  await expect(
    fixture.db
      .insert(availableEquipment)
      .values({ userId: owner.userId, equipmentCode: "missing" }),
  ).rejects.toThrow();
  await expect(
    fixture.db.insert(fitnessProfile).values({ userId: owner.userId }),
  ).rejects.toThrow();
  await expect(
    fixture.db.insert(fitnessProfile).values({ userId: randomUUID() }),
  ).rejects.toThrow();
});
it("persists same-day and identical-time observations independently in stable chronological order", async () => {
  const a = await add();
  const b = await add();
  const old = await saveObservation(fixture.db, owner, {
    ...input(),
    observedAt: "2019-01-01T00:00:00Z",
  });
  expect(old.ok).toBe(true);
  const history = await getHistory(fixture.db, owner);
  expect(history.ok).toBe(true);
  if (!history.ok) return;
  expect(history.data.items.slice(0, 2).map((r) => r.id)).toEqual(
    [a.id, b.id].sort().reverse(),
  );
  expect(history.data.items[2]!.observedAt).toBe("2019-01-01T00:00:00.000Z");
  expect(
    history.data.items[0]!.createdAt > history.data.items[0]!.observedAt,
  ).toBe(true);
  expect(JSON.stringify(history)).not.toContain(owner.userId);
});
it("stores imperial conversion as exact canonical decimal and never converts display preferences into data", async () => {
  const result = await saveObservation(fixture.db, owner, {
    ...input("100"),
    unit: "lb",
  });
  if (!result.ok) throw new Error("Conversion failed");
  expect(result.data.value).toBe("45.359237");
  expect(result.data.unit).toBe("kg");
  await saveProfile(fixture.db, owner, 3, {
    ...emptyProfile,
    units: "imperial",
  });
  expect(await getObservation(fixture.db, owner, result.data.id)).toMatchObject(
    { ok: true, data: { value: "45.359237" } },
  );
});
it("explicitly corrects one observation and rejects stale edits and deletion", async () => {
  const target = await add();
  expect(
    await saveObservation(fixture.db, owner, input("81"), target),
  ).toMatchObject({ ok: true, data: { version: 2, value: "81.000000" } });
  expect(
    await saveObservation(fixture.db, owner, input("82"), target),
  ).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  expect(await deleteObservation(fixture.db, owner, target)).toMatchObject({
    ok: false,
    error: { code: "CONFLICT" },
  });
  expect(await getObservation(fixture.db, owner, target.id)).toMatchObject({
    ok: true,
    data: { value: "81.000000" },
  });
  expect(
    (await deleteObservation(fixture.db, owner, { ...target, version: 2 })).ok,
  ).toBe(true);
  expect(await getObservation(fixture.db, owner, target.id)).toMatchObject({
    ok: false,
    error: { code: "NOT_FOUND" },
  });
  expect(
    await deleteObservation(fixture.db, owner, { ...target, version: 2 }),
  ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
});
it("prevents simultaneous edit/delete from silently succeeding twice", async () => {
  const target = await add();
  const results = await Promise.all([
    saveObservation(fixture.db, owner, input("90"), target),
    deleteObservation(fixture.db, owner, target),
  ]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(
    results.filter(
      (r) => !r.ok && ["CONFLICT", "NOT_FOUND"].includes(r.error.code),
    ),
  ).toHaveLength(1);
});
it.each(["other", "admin", "superadmin"] as const)(
  "denies %s access to an unrelated owner's observation",
  async (role) => {
    const actor = { other, admin, superadmin }[role];
    const target = await add();
    expect(await getObservation(fixture.db, actor, target.id)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(
      await saveObservation(fixture.db, actor, input("120"), target),
    ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await deleteObservation(fixture.db, actor, target)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await getHistory(fixture.db, actor)).toMatchObject({
      ok: true,
      data: { items: [] },
    });
    expect(await getProfile(fixture.db, actor, "en")).toMatchObject({
      ok: true,
      data: { profile: null },
    });
    expect(await getObservation(fixture.db, owner, target.id)).toMatchObject({
      ok: true,
      data: { value: "80.000000" },
    });
  },
);
it("lets staff manage only their own personal data without staff MFA requirements", async () => {
  const target = await add(admin);
  expect((await getObservation(fixture.db, admin, target.id)).ok).toBe(true);
  await deleteObservation(fixture.db, admin, target);
});
it("rejects a forged Actor owner paired with another account's real session", async () => {
  expect(
    await getHistory(fixture.db, { ...owner, userId: other.userId }),
  ).toMatchObject({ ok: false, error: { code: "UNAUTHENTICATED" } });
});
it("rechecks revocation after a queued mutation acquires the identity lock", async () => {
  const actor = await identity();
  const client = await fixture.pool.connect();
  let pending: ReturnType<typeof saveObservation> | undefined;
  try {
    await client.query("BEGIN");
    const blocker = await client.query("SELECT pg_backend_pid() AS pid");
    await client.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [
      actor.userId,
    ]);
    pending = saveObservation(fixture.db, actor, input());
    // Observe the actual PostgreSQL wait graph before revoking, not elapsed time.
    let queued = false;
    for (let i = 0; i < 200; i++) {
      const waiters = await fixture.pool.query(
        "SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))",
        [blocker.rows[0].pid],
      );
      if (waiters.rowCount) {
        queued = true;
        break;
      }
    }
    expect(queued).toBe(true);
    await client.query("DELETE FROM auth_session WHERE id=$1", [
      actor.sessionId,
    ]);
    await client.query("COMMIT");
    expect(await pending).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(
      await fixture.db
        .select()
        .from(observation)
        .where(eq(observation.userId, actor.userId)),
    ).toHaveLength(0);
  } finally {
    await client.query("ROLLBACK");
    client.release();
    await pending;
  }
});
it("rejects forged measurement owners instead of mass assigning", async () => {
  expect(
    await saveObservation(fixture.db, owner, {
      ...input(),
      userId: other.userId,
    }),
  ).toMatchObject({ ok: false, error: { code: "VALIDATION_FAILED" } });
});
it("denies all anonymous reads and mutations", async () => {
  const target = await add();
  for (const result of await Promise.all([
    getProfile(fixture.db, null, "en"),
    saveProfile(fixture.db, null, 0, emptyProfile),
    getHistory(fixture.db, null),
    getObservation(fixture.db, null, target.id),
    saveObservation(fixture.db, null, input()),
    deleteObservation(fixture.db, null, target),
  ]))
    expect(result).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
});
it.each(["revoked", "suspended", "expired", "unverified"])(
  "revalidates %s identities even with a previously valid Actor",
  async (state) => {
    const actor = await identity();
    const target = await add(actor);
    if (state === "revoked")
      await fixture.db.delete(session).where(eq(session.id, actor.sessionId));
    if (state === "suspended")
      await fixture.db
        .update(user)
        .set({ status: "SUSPENDED" })
        .where(eq(user.id, actor.userId));
    if (state === "unverified")
      await fixture.db
        .update(user)
        .set({ emailVerified: false })
        .where(eq(user.id, actor.userId));
    if (state === "expired")
      await fixture.db
        .update(session)
        .set({ expiresAt: new Date(0) })
        .where(eq(session.id, actor.sessionId));
    for (const result of await Promise.all([
      getHistory(fixture.db, actor),
      getObservation(fixture.db, actor, target.id),
      saveObservation(fixture.db, actor, input()),
      deleteObservation(fixture.db, actor, target),
      saveProfile(fixture.db, actor, 0, emptyProfile),
    ]))
      expect(result).toMatchObject({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
  },
);
it("rolls back preference and equipment changes atomically on a database failure", async () => {
  const actor = await identity();
  await saveProfile(fixture.db, actor, 0, emptyProfile);
  await fixture.pool.query(
    "CREATE FUNCTION test_profile_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'isolated failure'; END $$; CREATE TRIGGER test_profile_failure BEFORE INSERT ON profile_equipment FOR EACH ROW EXECUTE FUNCTION test_profile_failure()",
  );
  try {
    expect(
      await saveProfile(fixture.db, actor, 1, {
        ...emptyProfile,
        objective: "strength",
        equipment: ["dumbbell"],
      }),
    ).toMatchObject({ ok: false, error: { code: "DEPENDENCY_UNAVAILABLE" } });
    expect(await getProfile(fixture.db, actor, "en")).toMatchObject({
      ok: true,
      data: { profile: { objective: null, version: 1, equipment: [] } },
    });
  } finally {
    await fixture.pool.query(
      "DROP TRIGGER test_profile_failure ON profile_equipment; DROP FUNCTION test_profile_failure()",
    );
  }
});
it("bounds history pages and enforces owner predicates on every page", async () => {
  const actor = await identity();
  for (let i = 0; i < 22; i++) await add(actor, String(50 + i));
  const first = await getHistory(fixture.db, actor, 1);
  const second = await getHistory(fixture.db, actor, 2);
  if (!first.ok || !second.ok) throw new Error("History failed");
  expect(first.data.items).toHaveLength(20);
  expect(first.data.hasNext).toBe(true);
  expect(second.data.items).toHaveLength(2);
  expect(second.data.hasNext).toBe(false);
  expect(
    new Set([...first.data.items, ...second.data.items].map((r) => r.id)).size,
  ).toBe(22);
  expect((await getHistory(fixture.db, actor, 0)).ok).toBe(false);
});
it.each([
  { value: "0" },
  { value: "NaN" },
  { value: "80.1234567" },
  { unit: "lb" },
  { type: "height" as const, unit: "kg" },
  { method: "bia" as const },
  { observedAt: new Date("2100-01-01") },
])("database rejects invalid canonical rows %j", async (change) => {
  const target = await add();
  await expect(
    fixture.db
      .update(observation)
      .set(change)
      .where(
        and(
          eq(observation.id, target.id),
          eq(observation.userId, owner.userId),
        ),
      ),
  ).rejects.toThrow();
});
it.each([
  ["infinity", "infinity"],
  ["-infinity", "2020-01-01"],
  ["2020-01-01", "infinity"],
  ["2020-01-01", "-infinity"],
  ["2022-01-01", "2021-01-01"],
])("SQL rejects creation/update metadata %s / %s", async (created, updated) => {
  await expect(
    fixture.pool.query(
      "INSERT INTO anthropometric_observation (user_id, type, value, unit, observed_at, created_at, updated_at) VALUES ($1, 'weight', 80, 'kg', '1901-01-01', $2, $3)",
      [owner.userId, created, updated],
    ),
  ).rejects.toMatchObject({ code: "23514" });
});
it("SQL defaults and application corrections preserve metadata order and backdates", async () => {
  const result = await fixture.pool.query(
    "INSERT INTO anthropometric_observation (user_id, type, value, unit, observed_at) VALUES ($1, 'weight', 80, 'kg', '1901-01-01') RETURNING id, created_at = updated_at AS ordered",
    [owner.userId],
  );
  expect(result.rows[0].ordered).toBe(true);
  const changed = await saveObservation(fixture.db, owner, input(), {
    id: result.rows[0].id,
    version: 1,
  });
  expect(changed.ok, JSON.stringify(changed)).toBe(true);
  expect(
    (
      await fixture.pool.query(
        "SELECT bool_and(isfinite(created_at) AND isfinite(updated_at) AND created_at <= updated_at) AS valid FROM anthropometric_observation",
      )
    ).rows[0].valid,
  ).toBe(true);
});
