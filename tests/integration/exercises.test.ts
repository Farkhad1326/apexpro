import { sessionFixtureClock } from "./session-fixture";
import { randomUUID } from "node:crypto";
import { sourceReferenceSchema } from "@/features/exercises/domain/source-reference";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  exercise,
  exerciseEquipment,
  exerciseMuscle,
  exerciseTranslation,
} from "@/db/schema/exercises";
import { session, user, userRole } from "@/db/schema/identity";
import { resolveActor } from "@/server/auth/actor";
import type { Actor } from "@/lib/identity";
import { initialExercises } from "@/features/exercises/domain/initial-content";
import {
  emptyExercise,
  type ExerciseInput,
} from "@/features/exercises/domain/catalog";
import {
  adminExercise,
  adminExercises,
  createDraft,
  editExercise,
  importCandidates,
  publicExercise,
  publicExercises,
  transitionExercise,
} from "@/features/exercises/server/service";
import { isolatedCatalogDatabase } from "./catalog-database";

let fixture: Awaited<ReturnType<typeof isolatedCatalogDatabase>>;
let staff: Actor;
let ordinary: Actor;
const approved = (code = `test-${randomUUID()}`): ExerciseInput => {
  const input = structuredClone(initialExercises[0]!);
  input.code = input.slug = code;
  input.editorialApproved =
    input.translations.az.approved =
    input.translations.en.approved =
      true;
  return input;
};
async function identity(admin: boolean) {
  const [record] = await fixture.db
    .insert(user)
    .values({
      name: "Isolated fixture",
      email: `${randomUUID()}@example.com`,
      emailVerified: true,
      twoFactorEnabled: admin,
    })
    .returning();
  if (!record) throw new Error("Missing user");
  if (admin)
    await fixture.db
      .insert(userRole)
      .values({ userId: record.id, role: "ADMIN" });
  const clock = sessionFixtureClock();
  const [s] = await fixture.db
    .insert(session)
    .values({
      userId: record.id,
      token: randomUUID(),
      ...clock,
      mfaVerifiedAt: admin ? clock.createdAt : null,
    })
    .returning();
  const actor = await resolveActor(
    fixture.db,
    async () => ({
      userId: record.id,
      sessionId: s!.id,
    }),
    clock.createdAt,
  );
  if (!actor) throw new Error("Missing Actor");
  return actor;
}
async function draft(input = approved()) {
  const result = await createDraft(fixture.db, staff, input);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error("Draft creation failed");
  return { id: result.data.id, version: 1 };
}
beforeAll(async () => {
  fixture = await isolatedCatalogDatabase();
  staff = await identity(true);
  ordinary = await identity(false);
});
afterAll(async () => {
  await fixture?.close();
});

async function rejectedSql(query: string, values: unknown[] = []) {
  const client = await fixture.pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(query, values);
    await client.query("SET CONSTRAINTS ALL IMMEDIATE");
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

async function publishedIntegrityFixture() {
  const input = approved();
  input.resistance = "external";
  input.tracking = "load_reps";
  input.equipment = [["dumbbell"]];
  input.muscles = [
    { code: "quadriceps", role: "primary" },
    { code: "hamstrings", role: "primary" },
  ];
  const target = await draft(input);
  expect(
    (await transitionExercise(fixture.db, staff, target, "publish")).ok,
  ).toBe(true);
  return target;
}

describe("real PostgreSQL exercise workflows", () => {
  it("migrates an empty database twice and seeds bilingual taxonomy without exercises", async () => {
    expect(
      (
        await fixture.pool.query(
          "SELECT count(*)::int AS n FROM muscle_translation",
        )
      ).rows[0]?.n,
    ).toBe(38);
    expect(await fixture.db.select().from(exercise)).toHaveLength(0);
  });
  it("denies anonymous and ordinary callers and ignores forged permission fields", async () => {
    expect(await createDraft(fixture.db, null, approved())).toMatchObject({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    const forged = {
      ...ordinary,
      roles: ["SUPERADMIN"] as const,
      permissions: ["exercises.write"] as const,
      mfaVerifiedAt: new Date(),
    };
    expect(await createDraft(fixture.db, forged, approved())).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
    expect((await adminExercises(fixture.db, ordinary, 1)).ok).toBe(false);
  });
  it("requires fresh database MFA, active status and current roles for each operation", async () => {
    const actor = await identity(true);
    await fixture.db
      .update(session)
      .set({ mfaVerifiedAt: new Date(Date.now() - 16 * 60000) })
      .where(eq(session.id, actor.sessionId));
    expect((await createDraft(fixture.db, actor, approved())).ok).toBe(false);
    await fixture.db
      .update(session)
      .set({ mfaVerifiedAt: new Date() })
      .where(eq(session.id, actor.sessionId));
    await fixture.db
      .delete(userRole)
      .where(
        and(eq(userRole.userId, actor.userId), eq(userRole.role, "ADMIN")),
      );
    expect((await createDraft(fixture.db, actor, approved())).ok).toBe(false);
    await fixture.db
      .update(user)
      .set({ status: "SUSPENDED" })
      .where(eq(user.id, actor.userId));
    expect((await adminExercises(fixture.db, actor, 1)).ok).toBe(false);
  });
  it("creates incomplete drafts and keeps them out of all public reads", async () => {
    const target = await draft({
      ...emptyExercise(),
      code: "incomplete",
      slug: "incomplete",
    });
    expect(await publicExercise(fixture.db, "en", "incomplete")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(
      await transitionExercise(fixture.db, staff, target, "validate"),
    ).toMatchObject({
      ok: true,
      data: { issues: ["translations", "muscles", "provenance", "editorial"] },
    });
    expect(
      (await transitionExercise(fixture.db, staff, target, "publish")).ok,
    ).toBe(false);
    expect(
      await publicExercises(fixture.db, "az", { q: "incomplete" }),
    ).toMatchObject({ ok: true, data: { total: 0 } });
  });
  it("publishes both locales and exposes only allowlisted public fields", async () => {
    const target = await draft(approved("public-squat"));
    expect(
      (await transitionExercise(fixture.db, staff, target, "publish")).ok,
    ).toBe(true);
    const azResult = await publicExercise(fixture.db, "az", "public-squat");
    const enResult = await publicExercise(fixture.db, "en", "public-squat");
    if (!azResult.ok || !enResult.ok)
      throw new Error("Expected published exercise");
    const az = azResult.data;
    const en = enResult.data;
    expect(az.name).toBe("Bədən çəkisi ilə çömbəlmə");
    expect(en.muscles).toHaveLength(3);
    for (const key of [
      "provenance",
      "reviewedBy",
      "updatedBy",
      "editorialApproved",
      "version",
    ])
      expect(en).not.toHaveProperty(key);
    expect((await adminExercise(fixture.db, ordinary, target.id)).ok).toBe(
      false,
    );
  });
  it("saves all metadata, translations and AND/OR equipment atomically", async () => {
    const input = approved("equipment-example");
    input.resistance = "external";
    input.tracking = "load_reps";
    input.equipment = [["dumbbell"], ["pull-up-bar", "resistance-band"]];
    input.optionalEquipment = ["mat"];
    const target = await draft(input);
    expect(
      (await transitionExercise(fixture.db, staff, target, "publish")).ok,
    ).toBe(true);
    const equipmentExercise = await publicExercise(
      fixture.db,
      "en",
      input.slug,
    );
    expect(
      equipmentExercise.ok ? equipmentExercise.data.equipment : null,
    ).toHaveLength(4);
    expect(
      await publicExercises(fixture.db, "en", { equipment: "mat" }),
    ).toMatchObject({ ok: true, data: { total: 0 } });
    expect(
      await publicExercises(fixture.db, "en", { equipment: "resistance-band" }),
    ).toMatchObject({ ok: true, data: { total: 1 } });
    const changed = {
      ...input,
      translations: {
        ...input.translations,
        en: { ...input.translations.en, name: "Renamed exercise" },
      },
    };
    expect(
      (
        await editExercise(
          fixture.db,
          staff,
          { ...target, version: 2 },
          changed,
        )
      ).ok,
    ).toBe(true);
    expect(await publicExercise(fixture.db, "en", input.slug)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await adminExercise(fixture.db, staff, target.id)).toMatchObject({
      ok: true,
      data: {
        status: "draft",
        version: 3,
        input: { translations: { en: { name: "Renamed exercise" } } },
      },
    });
  });
  it("archives without changing identity and freezes slugs after publication", async () => {
    const input = approved("archive-example");
    const target = await draft(input);
    await transitionExercise(fixture.db, staff, target, "publish");
    expect(
      (
        await editExercise(
          fixture.db,
          staff,
          { ...target, version: 2 },
          { ...input, slug: "new-slug" },
        )
      ).ok,
    ).toBe(false);
    expect(
      (
        await transitionExercise(
          fixture.db,
          staff,
          { ...target, version: 2 },
          "archive",
        )
      ).ok,
    ).toBe(true);
    expect(await publicExercise(fixture.db, "az", input.slug)).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await adminExercise(fixture.db, staff, target.id)).toMatchObject({
      ok: true,
      data: { id: target.id, status: "archived", input: { code: input.code } },
    });
    await expect(
      fixture.db.delete(exercise).where(eq(exercise.id, target.id)),
    ).rejects.toThrow();
    await expect(
      fixture.db
        .update(exercise)
        .set({ code: "new-code" })
        .where(eq(exercise.id, target.id)),
    ).rejects.toThrow();
  });
  it("rejects stale and competing admin mutations", async () => {
    const target = await draft();
    const results = await Promise.all([
      editExercise(fixture.db, staff, target, approved()),
      editExercise(fixture.db, staff, target, approved()),
    ]);
    // First use the original immutable code to make both inputs otherwise valid.
    expect(results.every((r) => !r.ok)).toBe(true);
    const row = await adminExercise(fixture.db, staff, target.id);
    if (!row.ok) throw new Error("Missing draft");
    const otherStaff = await identity(true);
    const valid = await Promise.all([
      editExercise(fixture.db, staff, target, row.data.input),
      editExercise(fixture.db, otherStaff, target, row.data.input),
    ]);
    expect(valid.filter((r) => r.ok)).toHaveLength(1);
    expect(valid.find((r) => !r.ok)).toMatchObject({
      error: { code: "CONFLICT" },
    });
  });
  it("searches Azerbaijani dotted and dotless I with locale-correct case folding", async () => {
    const input = approved("az-case-folding");
    input.translations.az.name = "İZOMETRİK IŞIQ sınağı";
    await transitionExercise(fixture.db, staff, await draft(input), "publish");
    expect(
      await publicExercises(fixture.db, "az", { q: "izometrik ışıq" }),
    ).toMatchObject({ ok: true, data: { total: 1 } });
    expect(
      await publicExercises(fixture.db, "az", { q: "İzometrik Işıq" }),
    ).toMatchObject({ ok: true, data: { total: 1 } });
  });
  it("enforces FK, uniqueness, locale and deferred publication invariants", async () => {
    const input = approved("constraints");
    const target = await draft(input);
    expect(await createDraft(fixture.db, staff, input)).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    await expect(
      fixture.db.insert(exerciseMuscle).values({
        exerciseId: target.id,
        muscleCode: "unknown",
        role: "primary",
      }),
    ).rejects.toThrow();
    await expect(
      fixture.pool.query(
        "UPDATE exercise_translation SET locale = 'fr' WHERE exercise_id = $1 AND locale = 'en'",
        [target.id],
      ),
    ).rejects.toThrow();
    await transitionExercise(fixture.db, staff, target, "publish");
    await expect(
      fixture.db
        .delete(exerciseTranslation)
        .where(
          and(
            eq(exerciseTranslation.exerciseId, target.id),
            eq(exerciseTranslation.locale, "en"),
          ),
        ),
    ).rejects.toThrow();
    await expect(
      fixture.db
        .delete(exerciseMuscle)
        .where(eq(exerciseMuscle.exerciseId, target.id)),
    ).rejects.toThrow();
  });
  it("rolls back failed relationship replacement rather than partially updating metadata", async () => {
    const input = approved("rollback-example");
    const target = await draft(input);
    await fixture.pool.query(
      "ALTER TABLE exercise_equipment ADD CONSTRAINT test_equipment_reject CHECK (equipment_code <> 'mat') NOT VALID",
    );
    try {
      expect(
        (
          await editExercise(fixture.db, staff, target, {
            ...input,
            optionalEquipment: ["mat"],
          })
        ).ok,
      ).toBe(false);
    } finally {
      await fixture.pool.query(
        "ALTER TABLE exercise_equipment DROP CONSTRAINT test_equipment_reject",
      );
    }
    expect(await adminExercise(fixture.db, staff, target.id)).toMatchObject({
      ok: true,
      data: { version: 1, input: { optionalEquipment: [] } },
    });
    expect(
      await fixture.db
        .select()
        .from(exerciseEquipment)
        .where(eq(exerciseEquipment.exerciseId, target.id)),
    ).toHaveLength(0);
  });
  it("bounds pagination, combines localized filters and treats wildcard/injection text literally", async () => {
    for (let i = 0; i < 14; i++) {
      const input = approved(`page-${i}`);
      input.translations.en.name = `Pagination ${String(i).padStart(2, "0")}`;
      input.translations.az.name = `Səhifələmə ${i}`;
      await transitionExercise(
        fixture.db,
        staff,
        await draft(input),
        "publish",
      );
    }
    const first = await publicExercises(fixture.db, "en", {
      q: "pAgInAtIoN",
      muscle: "quadriceps",
      tracking: "reps",
    });
    expect(first).toMatchObject({ ok: true, data: { total: 14 } });
    if (!first.ok) throw new Error("Search failed");
    expect(first.data.items).toHaveLength(12);
    const second = await publicExercises(fixture.db, "en", {
      q: "Pagination",
      page: 2,
    });
    if (!second.ok) throw new Error("Search failed");
    expect(second.data.items).toHaveLength(2);
    expect(
      second.data.items.some((item) =>
        first.data.items.some((a) => a.id === item.id),
      ),
    ).toBe(false);
    for (const q of ["%", "_", "' OR 1=1 --", "\\"])
      expect(await publicExercises(fixture.db, "en", { q })).toMatchObject({
        ok: true,
        data: { total: 0 },
      });
    expect((await publicExercises(fixture.db, "az", { page: 0 })).ok).toBe(
      false,
    );
  });
  it("imports deterministically with dry-run, duplicate rejection and no automatic publication", async () => {
    expect(
      await importCandidates(fixture.db, staff, initialExercises),
    ).toMatchObject({ ok: true, data: { dryRun: true } });
    expect(await publicExercise(fixture.db, "en", "push-up")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(
      await fixture.db
        .select()
        .from(exercise)
        .where(eq(exercise.code, "push-up")),
    ).toHaveLength(0);
    expect(
      (await importCandidates(fixture.db, staff, initialExercises, false)).ok,
    ).toBe(true);
    const again = await importCandidates(
      fixture.db,
      staff,
      initialExercises,
      false,
    );
    if (!again.ok) throw new Error("Idempotent import failed");
    expect(again.data.plan.every((p) => p.outcome === "existing")).toBe(true);
    expect(
      (
        await importCandidates(
          fixture.db,
          staff,
          [initialExercises[0], initialExercises[0]],
          false,
        )
      ).ok,
    ).toBe(false);
    expect(
      (await importCandidates(fixture.db, ordinary, initialExercises, false))
        .ok,
    ).toBe(false);
    expect(await publicExercise(fixture.db, "az", "push-up")).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("publication integrity remediation", () => {
  it.each(["exercise_translation", "exercise_muscle", "exercise_equipment"])(
    "rejects ownership reassignment in %s",
    async (table) => {
      const source = await publishedIntegrityFixture();
      const destination = await draft();
      await fixture.pool.query(
        "DELETE FROM exercise_translation WHERE exercise_id = $1;",
        [destination.id],
      );
      await fixture.pool.query(
        "DELETE FROM exercise_muscle WHERE exercise_id = $1",
        [destination.id],
      );
      await expect(
        rejectedSql(
          `UPDATE ${table} SET exercise_id = $1 WHERE exercise_id = $2`,
          [destination.id, source.id],
        ),
      ).rejects.toMatchObject({ code: "23514" });
    },
  );
  it.each(["muscle_translation", "equipment_translation"])(
    "protects taxonomy deletion and invalid updates in %s",
    async (table) => {
      await publishedIntegrityFixture();
      const code = table === "muscle_translation" ? "quadriceps" : "dumbbell";
      for (const query of [
        `DELETE FROM ${table} WHERE code = $1 AND locale = 'az'`,
        `UPDATE ${table} SET label = E' \\t\\n' WHERE code = $1 AND locale = 'az'`,
        `UPDATE ${table} SET code = 'mat' WHERE code = $1 AND locale = 'az'`,
      ])
        await expect(rejectedSql(query, [code])).rejects.toThrow();
    },
  );
  it.each([
    "exercise_translation",
    "exercise_muscle",
    "exercise_equipment",
    "muscle_translation",
    "equipment_translation",
  ])("rejects TRUNCATE of %s", async (table) => {
    await expect(rejectedSql(`TRUNCATE ${table}`)).rejects.toMatchObject({
      code: "23514",
    });
  });
  it.each([null, "", " ", "\t\n", "\u00a0", "\ufeff", "\v"])(
    "rejects invalid instruction element %j",
    async (value) => {
      const target = await publishedIntegrityFixture();
      await expect(
        rejectedSql(
          "UPDATE exercise_translation SET instructions = ARRAY['Valid step', $2]::text[] WHERE exercise_id = $1",
          [target.id, value],
        ),
      ).rejects.toMatchObject({ code: "23514" });
    },
  );
  it.each([
    null,
    "",
    "https://",
    "https:///path",
    "https://bad host/path",
    "https://example.com:99999",
    "https://example.com/%zz",
  ])("rejects invalid source %j", async (value) => {
    const target = await publishedIntegrityFixture();
    await expect(
      rejectedSql(
        "UPDATE exercise SET sources = ARRAY[$2]::text[] WHERE id = $1",
        [target.id, value],
      ),
    ).rejects.toMatchObject({ code: "23514" });
  });
  it.each([false, true])(
    "serializes two independent primary-muscle removals (immediate=%s)",
    async (immediate) => {
      const target = await publishedIntegrityFixture();
      const a = await fixture.pool.connect();
      const b = await fixture.pool.connect();
      try {
        await a.query("BEGIN");
        await a.query("SET LOCAL statement_timeout = '2s'");
        await b.query("BEGIN");
        await b.query("SET LOCAL statement_timeout = '2s'");
        if (immediate) {
          await a.query("SET CONSTRAINTS ALL IMMEDIATE");
          await b.query("SET CONSTRAINTS ALL IMMEDIATE");
        }
        await a.query(
          "DELETE FROM exercise_muscle WHERE exercise_id = $1 AND muscle_code = 'quadriceps'",
          [target.id],
        );
        // Fail-fast parent serialization must reject B before A releases its lock.
        await expect(
          b.query(
            "DELETE FROM exercise_muscle WHERE exercise_id = $1 AND muscle_code = 'hamstrings'",
            [target.id],
          ),
        ).rejects.toMatchObject({ code: "55P03" });
        await b.query("ROLLBACK");
        await a.query("COMMIT");
        await expect(
          b.query(
            "DELETE FROM exercise_muscle WHERE exercise_id = $1 AND muscle_code = 'hamstrings'",
            [target.id],
          ),
        ).rejects.toMatchObject({ code: "23514" });
        const state = await fixture.pool.query(
          "SELECT status, (SELECT count(*)::int FROM exercise_muscle WHERE exercise_id = exercise.id AND role = 'primary') AS primaries FROM exercise WHERE id = $1",
          [target.id],
        );
        expect(state.rows).toEqual([{ status: "published", primaries: 1 }]);
      } finally {
        await a.query("ROLLBACK");
        await b.query("ROLLBACK");
        a.release();
        b.release();
      }
    },
  );
});

describe("publication synchronization boundaries", () => {
  it.each(["repeatable read", "serializable"])(
    "aborts a stale %s writer after a committed removal",
    async (isolation) => {
      const target = await publishedIntegrityFixture();
      const stale = await fixture.pool.connect();
      try {
        await stale.query(`BEGIN ISOLATION LEVEL ${isolation}`);
        await stale.query(
          "SELECT * FROM exercise_muscle WHERE exercise_id = $1",
          [target.id],
        );
        await fixture.pool.query(
          "DELETE FROM exercise_muscle WHERE exercise_id = $1 AND muscle_code = 'quadriceps'",
          [target.id],
        );
        await expect(
          stale.query(
            "DELETE FROM exercise_muscle WHERE exercise_id = $1 AND muscle_code = 'hamstrings'",
            [target.id],
          ),
        ).rejects.toMatchObject({ code: "40001" });
      } finally {
        await stale.query("ROLLBACK");
        stale.release();
      }
      expect(
        (
          await fixture.pool.query(
            "SELECT muscle_code FROM exercise_muscle WHERE exercise_id = $1 AND role = 'primary'",
            [target.id],
          )
        ).rows,
      ).toEqual([{ muscle_code: "hamstrings" }]);
    },
  );
  it.each([
    [
      "exercise_translation",
      "INSERT INTO exercise_translation (exercise_id, locale) VALUES ($1, 'az')",
    ],
    [
      "exercise_translation",
      "UPDATE exercise_translation SET name = 'Changed' WHERE exercise_id = $1 AND locale = 'en'",
    ],
    [
      "exercise_translation",
      "DELETE FROM exercise_translation WHERE exercise_id = $1 AND locale = 'en'",
    ],
    [
      "exercise_muscle",
      "INSERT INTO exercise_muscle VALUES ($1, 'triceps-brachii', 'secondary')",
    ],
    [
      "exercise_muscle",
      "UPDATE exercise_muscle SET role = 'secondary' WHERE exercise_id = $1",
    ],
    ["exercise_muscle", "DELETE FROM exercise_muscle WHERE exercise_id = $1"],
    [
      "exercise_equipment",
      "INSERT INTO exercise_equipment VALUES ($1, 'mat', 0)",
    ],
    [
      "exercise_equipment",
      "UPDATE exercise_equipment SET configuration = 0 WHERE exercise_id = $1",
    ],
    [
      "exercise_equipment",
      "DELETE FROM exercise_equipment WHERE exercise_id = $1",
    ],
  ])("synchronizes every mutation in %s: %s", async (_table, query) => {
    const target = await publishedIntegrityFixture();
    const a = await fixture.pool.connect();
    const b = await fixture.pool.connect();
    try {
      await a.query("BEGIN");
      await a.query("SET LOCAL statement_timeout = '2s'");
      await b.query("BEGIN");
      await b.query("SET LOCAL statement_timeout = '2s'");
      await a.query(
        "UPDATE exercise_translation SET description = 'Committed valid edit' WHERE exercise_id = $1 AND locale = 'az'",
        [target.id],
      );
      await expect(b.query(query, [target.id])).rejects.toMatchObject({
        code: "55P03",
      });
      await b.query("ROLLBACK");
      await a.query("COMMIT");
      expect(
        (
          await fixture.pool.query(
            "SELECT description FROM exercise_translation WHERE exercise_id = $1 AND locale = 'az'",
            [target.id],
          )
        ).rows,
      ).toEqual([{ description: "Committed valid edit" }]);
      expect(
        (
          await fixture.pool.query(
            "SELECT status FROM exercise WHERE id = $1",
            [target.id],
          )
        ).rows,
      ).toEqual([{ status: "published" }]);
    } finally {
      await a.query("ROLLBACK");
      await b.query("ROLLBACK");
      a.release();
      b.release();
    }
  });
  it("permits unrelated parents and fails fast on reversed multi-parent order", async () => {
    const x = await publishedIntegrityFixture();
    const y = await publishedIntegrityFixture();
    const a = await fixture.pool.connect();
    const b = await fixture.pool.connect();
    const query =
      "UPDATE exercise_translation SET description = $2 WHERE exercise_id = $1 AND locale = $3";
    try {
      await a.query("BEGIN");
      await a.query("SET LOCAL statement_timeout = '2s'");
      await b.query("BEGIN");
      await b.query("SET LOCAL statement_timeout = '2s'");
      await a.query(query, [x.id, "First parent edit", "az"]);
      await b.query(query, [y.id, "Second parent edit", "az"]);
      await expect(
        b.query(query, [x.id, "Cross edit", "en"]),
      ).rejects.toMatchObject({
        code: "55P03",
      });
      await b.query("ROLLBACK");
      await a.query(query, [y.id, "Cross parent edit", "az"]);
      await a.query("COMMIT");
      await b.query(query, [y.id, "Second committed edit", "az"]);
      expect(
        (
          await fixture.pool.query(
            "SELECT description FROM exercise_translation WHERE exercise_id = $1 AND locale = 'az'",
            [x.id],
          )
        ).rows,
      ).toEqual([{ description: "First parent edit" }]);
      expect(
        (
          await fixture.pool.query(
            "SELECT description FROM exercise_translation WHERE exercise_id = $1 AND locale = 'az'",
            [y.id],
          )
        ).rows,
      ).toEqual([{ description: "Second committed edit" }]);
    } finally {
      await a.query("ROLLBACK");
      await b.query("ROLLBACK");
      a.release();
      b.release();
    }
  });
  it.each(["muscle", "equipment", "exercise"])(
    "rejects cascading TRUNCATE through %s",
    async (table) => {
      await expect(
        rejectedSql(`TRUNCATE ${table} CASCADE`),
      ).rejects.toMatchObject({ code: "23514" });
    },
  );
  it("preserves draft editing, deferred relationship replacement and valid taxonomy label corrections", async () => {
    const target = await draft();
    await fixture.pool.query(
      "DELETE FROM exercise_translation WHERE exercise_id = $1",
      [target.id],
    );
    expect(
      (
        await fixture.pool.query("SELECT status FROM exercise WHERE id = $1", [
          target.id,
        ])
      ).rows,
    ).toEqual([{ status: "draft" }]);
    const published = await publishedIntegrityFixture();
    const client = await fixture.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM exercise_muscle WHERE exercise_id = $1", [
        published.id,
      ]);
      await client.query(
        "INSERT INTO exercise_muscle VALUES ($1, 'quadriceps', 'primary')",
        [published.id],
      );
      await client.query(
        "UPDATE muscle_translation SET label = label || ' corrected' WHERE code = 'quadriceps'",
      );
      await client.query("COMMIT");
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
    const stored = await fixture.pool.query(
      "SELECT slug FROM exercise WHERE id = $1",
      [published.id],
    );
    const storedPublic = await publicExercise(
      fixture.db,
      "en",
      stored.rows[0].slug,
    );
    expect(storedPublic.ok ? storedPublic.data.muscles : null).toHaveLength(1);
  });
  it("revalidates malformed persisted draft sources on service and direct SQL publication", async () => {
    const target = await draft();
    await fixture.pool.query(
      "UPDATE exercise SET sources = ARRAY[NULL]::text[] WHERE id = $1",
      [target.id],
    );
    expect(
      await transitionExercise(fixture.db, staff, target, "publish"),
    ).toMatchObject({ ok: false, error: { code: "VALIDATION_FAILED" } });
    await expect(
      rejectedSql(
        "UPDATE exercise SET status = 'published', reviewed_by = updated_by, reviewed_at = now(), first_published_at = now() WHERE id = $1",
        [target.id],
      ),
    ).rejects.toMatchObject({ code: "23514" });
    expect(
      (
        await fixture.pool.query(
          "SELECT status, sources FROM exercise WHERE id = $1",
          [target.id],
        )
      ).rows,
    ).toEqual([{ status: "draft", sources: [null] }]);
  });
});

describe("stored reference grammar", () => {
  it("keeps SQL and application URL acceptance aligned across malformed and valid URI forms", async () => {
    for (const value of [
      null,
      "https://",
      "https:///path",
      "https://example.com/\n",
      "https://bad host/path",
      "https://user:pass@example.com",
      "https://example.com/%zz",
      "https://example.com\\evil",
      "https://example.com:0",
      "https://example.com:65536",
      "https://example.com:65535/a%20b",
      "https://example.com",
      "https://xn--bcher-kva.de/reference",
      `https://${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.com`,
    ]) {
      const stored = await fixture.pool.query(
        "SELECT valid_exercise_source($1) AS valid",
        [value],
      );
      expect(stored.rows[0].valid, String(value)).toBe(
        sourceReferenceSchema.safeParse(value).success,
      );
    }
  });
  it.each([
    "ARRAY[['Step one','Step two']]::text[]",
    "array_fill('Step'::text, ARRAY[21])",
    "ARRAY['Step', repeat('x', 1001)]",
  ])("rejects malformed instruction shape or bounds: %s", async (value) => {
    const target = await publishedIntegrityFixture();
    await expect(
      rejectedSql(
        `UPDATE exercise_translation SET instructions = ${value} WHERE exercise_id = $1`,
        [target.id],
      ),
    ).rejects.toMatchObject({ code: "23514" });
  });
  it("allows taxonomy corrections concurrently but rejects destructive mutation independently of the parent lock", async () => {
    const target = await publishedIntegrityFixture();
    const a = await fixture.pool.connect();
    const b = await fixture.pool.connect();
    try {
      await a.query("BEGIN");
      await b.query("BEGIN");
      await b.query("SET LOCAL statement_timeout = '2s'");
      await a.query(
        "DELETE FROM exercise_muscle WHERE exercise_id = $1 AND muscle_code = 'hamstrings'",
        [target.id],
      );
      await b.query(
        "UPDATE muscle_translation SET label = label || ' reviewed' WHERE code = 'quadriceps'",
      );
      await b.query("COMMIT");
      await expect(
        b.query("DELETE FROM muscle_translation WHERE code = 'quadriceps'"),
      ).rejects.toMatchObject({ code: "23514" });
      await a.query("COMMIT");
      expect(
        (
          await fixture.pool.query(
            "SELECT count(*)::int AS n FROM muscle_translation WHERE code = 'quadriceps'",
          )
        ).rows,
      ).toEqual([{ n: 2 }]);
      expect(
        (
          await fixture.pool.query(
            "SELECT status FROM exercise WHERE id = $1",
            [target.id],
          )
        ).rows,
      ).toEqual([{ status: "published" }]);
    } finally {
      await a.query("ROLLBACK");
      await b.query("ROLLBACK");
      a.release();
      b.release();
    }
  });
});

it("matches JavaScript trim for stored localized text including vertical tabs", async () => {
  for (const value of [
    null,
    "",
    "v",
    "\v",
    "\t\n",
    "\u00a0",
    "\ufeff",
    "\u1680",
    "\u2000",
    "\u2028",
    "\u2029",
    "\u3000",
    " text ",
  ]) {
    const result = await fixture.pool.query(
      "SELECT meaningful_exercise_text($1) AS valid",
      [value],
    );
    expect(result.rows[0].valid, String(value)).toBe(
      value !== null && value.trim().length > 0,
    );
  }
});
