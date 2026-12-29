import { sessionFixtureClock } from "./session-fixture";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { user, session, userRole } from "@/db/schema/identity";
import {
  trainingProgram,
  programRevision,
  programDay,
  plannedExercise,
} from "@/db/schema/programs";
import type { Actor, Role } from "@/lib/identity";
import { resolveActor } from "@/server/auth/actor";
import { initialExercises } from "@/features/exercises/domain/initial-content";
import {
  createDraft,
  editExercise,
  transitionExercise,
} from "@/features/exercises/server/service";
import {
  emptyPlan,
  emptyPrescription,
  planInput,
  type Plan,
} from "@/features/programs/domain/contracts";
import {
  copyProgram,
  program,
  programs,
  publicProgram,
  publicPrograms,
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { isolatedCatalogDatabase } from "./catalog-database";
import { hydrate, writeRevision } from "@/features/programs/server/repository";
let f: Awaited<ReturnType<typeof isolatedCatalogDatabase>>;
let owner: Actor, other: Actor, staff: Actor, superadmin: Actor;
let exerciseId: string;
async function identity(role: Role = "USER", mfa = false) {
  const [u] = await f.db
    .insert(user)
    .values({
      name: "Isolated program fixture",
      email: `${randomUUID()}@example.com`,
      emailVerified: true,
      twoFactorEnabled: mfa,
    })
    .returning();
  if (role !== "USER")
    await f.db.insert(userRole).values({ userId: u!.id, role });
  const clock = sessionFixtureClock();
  const [s] = await f.db
    .insert(session)
    .values({
      userId: u!.id,
      token: randomUUID(),
      ...clock,
      mfaVerifiedAt: mfa ? clock.createdAt : null,
    })
    .returning();
  const a = await resolveActor(
    f.db,
    async () => ({
      userId: u!.id,
      sessionId: s!.id,
    }),
    clock.createdAt,
  );
  if (!a) throw new Error("Missing fixture actor");
  return a;
}
const input = (): Plan => ({
  ...emptyPlan(),
  title: "Personal fixture",
  days: [
    {
      id: randomUUID(),
      name: "Full body",
      nameAz: "Bütün bədən",
      exercises: [
        {
          id: randomUUID(),
          exerciseId,
          prescription: {
            ...emptyPrescription(),
            sets: 3,
            repsMin: 6,
            repsMax: 10,
          },
        },
      ],
    },
  ],
});
const reviewed = (): Plan => {
  const p = input();
  p.objective = "general_fitness";
  p.provenance =
    "ISOLATED TEST FIXTURE ONLY; this is not real scientific or linguistic editorial approval.";
  for (const locale of ["az", "en"] as const)
    p.translations[locale] = {
      name: "Isolated template",
      description:
        "Example isolated test content demonstrating planned routines and persistence only.",
      audience: "Disposable automated testing accounts only.",
      limitations:
        "Not reviewed production advice; no exercise suitability or result guarantees.",
      reviewNotes:
        "ISOLATED AUTOMATED FIXTURE: language fields, canonical references, tracking semantics and unsupported claims checked solely for testing, not actual editorial approval.",
    };
  return p;
};
async function create(editorial = false, p = editorial ? reviewed() : input()) {
  const r = await saveProgram(
    f.db,
    editorial ? staff : owner,
    null,
    p,
    editorial,
    editorial ? `fixture-${randomUUID()}` : null,
  );
  expect(r.ok).toBe(true);
  if (!r.ok) throw new Error(r.error.code);
  return r.data;
}
beforeAll(async () => {
  f = await isolatedCatalogDatabase();
  owner = await identity();
  other = await identity();
  staff = await identity("ADMIN", true);
  superadmin = await identity("SUPERADMIN", true);
  const e = structuredClone(initialExercises[0]!);
  e.editorialApproved =
    e.translations.az.approved =
    e.translations.en.approved =
      true;
  const r = await createDraft(f.db, staff, e);
  if (!r.ok) throw new Error("Exercise fixture");
  exerciseId = r.data.id;
  expect(
    (
      await transitionExercise(
        f.db,
        staff,
        { id: exerciseId, version: 1 },
        "publish",
      )
    ).ok,
  ).toBe(true);
});
afterAll(async () => {
  await f?.close();
});
it("commits a complete sealed revision through the raw repository boundary", async () => {
  await f.db.transaction(async (tx) => {
    const id = randomUUID();
    await tx.insert(trainingProgram).values({
      id,
      kind: "personal",
      ownerId: owner.userId,
      authorId: owner.userId,
    });
    const p = await hydrate(tx, input());
    if (!p) throw new Error("Invalid fixture");
    await writeRevision(tx, id, 1, owner.userId, p);
  });
});
it("reproduces the version-three personal Goblet Squat activation after reload", async () => {
  const fixture = structuredClone(
    initialExercises.find((e) => e.slug === "goblet-squat")!,
  );
  fixture.editorialApproved =
    fixture.translations.az.approved =
    fixture.translations.en.approved =
      true;
  const draft = await createDraft(f.db, staff, fixture);
  if (!draft.ok) throw new Error("Goblet fixture");
  for (const version of [1, 2]) {
    const edited = await editExercise(
      f.db,
      staff,
      { id: draft.data.id, version },
      fixture,
    );
    if (!edited.ok) throw new Error("Goblet fixture edit");
  }
  const published = await transitionExercise(
    f.db,
    staff,
    { id: draft.data.id, version: 3 },
    "publish",
  );
  if (!published.ok) throw new Error("Goblet publication");
  const p: Plan = {
    ...emptyPlan(),
    title: "APEXPRO PPL — Manual QA",
    objective: "hypertrophy",
  };
  let ref = await create(false, p);
  p.days = [{ id: randomUUID(), name: "Legs A", nameAz: "", exercises: [] }];
  const day = await saveProgram(f.db, owner, ref, p);
  if (!day.ok) throw new Error("day save");
  ref = day.data;
  const prescription = {
    ...emptyPrescription(),
    sets: 3,
    repsMin: 8,
    repsMax: 12,
    load: 16,
    loadUnit: "kg" as const,
    restSeconds: 120,
    targetRir: 2,
  };
  p.days[0]!.exercises.push({
    id: randomUUID(),
    exerciseId: draft.data.id,
    prescription,
  });
  const saved = await saveProgram(f.db, owner, ref, p);
  if (!saved.ok) throw new Error("prescription save");
  expect(saved.data.version).toBe(3);
  const reloaded = await program(f.db, owner, saved.data.id);
  if (!reloaded.ok) throw new Error("reload");
  expect(Object.values(reloaded.data.plan.snapshots)).toMatchObject([
    { version: 4, tracking: "load_reps" },
  ]);
  expect(reloaded.data.publishedRevisionId).toBeNull();
  expect(reloaded.data.sourceRevisionId).toBeNull();
  expect(
    await transitionProgram(
      f.db,
      owner,
      { ...saved.data, version: 2 },
      "activate",
    ),
  ).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
  expect(
    await transitionProgram(f.db, other, saved.data, "activate"),
  ).toMatchObject({ ok: false, error: { code: "NOT_FOUND" } });
  const result = await transitionProgram(
    f.db,
    owner,
    { id: reloaded.data.id, version: reloaded.data.version },
    "activate",
  );
  expect(result).toMatchObject({ ok: true });
  const persisted = await program(f.db, owner, saved.data.id);
  if (!persisted.ok) throw new Error("persisted read");
  expect(persisted.data.status).toBe("active");
  expect(persisted.data.plan.days[0]!.exercises[0]!.prescription).toEqual(
    prescription,
  );
  const revisions = await f.db
    .select()
    .from(programRevision)
    .where(eq(programRevision.programId, saved.data.id));
  expect(revisions).toHaveLength(4);
  expect(
    revisions.every(
      (r) => r.sealed && r.reviewedBy === null && r.reviewedAt === null,
    ),
  ).toBe(true);
  // Vary one dimension at a time from the reloaded QA prescription.
  for (const variation of [
    "no-load",
    "lb",
    "bilingual-day",
    "initial-draft",
  ] as const) {
    const variant = structuredClone(p);
    const entry = variant.days[0]!.exercises[0]!;
    if (variation === "no-load") {
      entry.prescription.load = null;
      entry.prescription.loadUnit = null;
    }
    if (variation === "lb") entry.prescription.loadUnit = "lb";
    if (variation === "bilingual-day") variant.days[0]!.nameAz = "Ayaqlar A";
    let target = await create(false, variant);
    if (variation !== "initial-draft") {
      for (const version of [1, 2]) {
        const savedVariant = await saveProgram(
          f.db,
          owner,
          { ...target, version },
          variant,
        );
        if (!savedVariant.ok) throw new Error("variation save");
        target = savedVariant.data;
      }
    }
    const active = await transitionProgram(f.db, owner, target, "activate");
    expect(active, variation).toMatchObject({ ok: true });
    const stored = await program(f.db, owner, target.id);
    if (!stored.ok) throw new Error("variation read");
    expect(stored.data.status, variation).toBe("active");
    expect(stored.data.plan.days[0]!.exercises[0]!.prescription).toEqual(
      entry.prescription,
    );
  }
});
it("returns precise personal activation reasons without editorial requirements", async () => {
  for (const reason of ["noDays", "emptyDay", "incompleteTargets"] as const) {
    const plan = input();
    if (reason === "noDays") plan.days = [];
    if (reason === "emptyDay") plan.days[0]!.exercises = [];
    if (reason === "incompleteTargets")
      plan.days[0]!.exercises[0]!.prescription.sets = null;
    const ref = await create(false, plan);
    expect(await transitionProgram(f.db, owner, ref, "activate")).toMatchObject(
      {
        ok: false,
        error: {
          code: "VALIDATION_FAILED",
          fieldErrors: { [reason]: ["invalid"] },
        },
      },
    );
    const stored = await program(f.db, owner, ref.id);
    expect(stored).toMatchObject({
      ok: true,
      data: { status: "draft", version: 1 },
    });
  }
});
it("persists a nested plan and denies anonymous, foreign owner and staff private reads", async () => {
  const ref = await create();
  const r = await program(f.db, owner, ref.id);
  expect(r.ok).toBe(true);
  if (r.ok)
    expect(r.data.plan.days[0]!.exercises[0]!.prescription.repsMax).toBe(10);
  for (const a of [null, other, staff, superadmin]) {
    expect((await program(f.db, a, ref.id)).ok).toBe(false);
    expect((await saveProgram(f.db, a, ref, input())).ok).toBe(false);
    expect((await copyProgram(f.db, a, ref)).ok).toBe(false);
    for (const operation of ["activate", "archive"] as const)
      expect(await transitionProgram(f.db, a, ref, operation)).toMatchObject({
        ok: false,
        error: { code: a ? "NOT_FOUND" : "UNAUTHENTICATED" },
      });
  }
  expect(await program(f.db, owner, ref.id)).toMatchObject({
    ok: true,
    data: { status: "draft", version: 1 },
  });
  expect(
    await f.db
      .select()
      .from(programRevision)
      .where(eq(programRevision.programId, ref.id)),
  ).toHaveLength(1);
});
it("allows incomplete drafts, requires complete activation and returns edited active plans to draft", async () => {
  const p = { ...emptyPlan(), title: "Empty" };
  const ref = await create(false, p);
  expect((await transitionProgram(f.db, owner, ref, "activate")).ok).toBe(
    false,
  );
  const saved = await saveProgram(f.db, owner, ref, input());
  if (!saved.ok) throw new Error("save");
  const active = await transitionProgram(f.db, owner, saved.data, "activate");
  if (!active.ok) throw new Error("activate");
  const edit = await saveProgram(f.db, owner, active.data, input());
  expect(edit.ok).toBe(true);
  const row = await program(f.db, owner, ref.id);
  if (!row.ok) throw new Error("read");
  expect(row.data.status).toBe("draft");
});
it("rejects lost updates and preserves the single winning plan atomically", async () => {
  const ref = await create();
  const results = await Promise.all([
    saveProgram(f.db, owner, ref, { ...input(), title: "Winner A" }),
    saveProgram(f.db, owner, ref, { ...input(), title: "Winner B" }),
  ]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(
    results.filter((r) => !r.ok && r.error.code === "CONFLICT"),
  ).toHaveLength(1);
  const row = await program(f.db, owner, ref.id);
  if (!row.ok) throw new Error("read");
  expect(row.data.version).toBe(2);
  expect(row.data.plan.days).toHaveLength(1);
});
it("rejects missing/unpublished exercises and incompatible tracking without writing partial revisions", async () => {
  const ref = await create();
  const p = input();
  p.days[0]!.exercises[0]!.exerciseId = randomUUID();
  expect((await saveProgram(f.db, owner, ref, p)).ok).toBe(false);
  const invalid = input();
  invalid.days[0]!.exercises[0]!.prescription.durationSeconds = 5;
  expect((await saveProgram(f.db, owner, ref, invalid)).ok).toBe(false);
  const rows = await f.db
    .select()
    .from(programRevision)
    .where(eq(programRevision.programId, ref.id));
  expect(rows).toHaveLength(1);
});
it("duplicates into independent identities and permits multiple active programs", async () => {
  const ref = await create();
  const copied = await copyProgram(f.db, owner, ref);
  if (!copied.ok) throw new Error("copy");
  const a = await program(f.db, owner, ref.id),
    b = await program(f.db, owner, copied.data.id);
  if (!a.ok || !b.ok) throw new Error("read");
  expect(b.data.plan.days[0]!.id).not.toBe(a.data.plan.days[0]!.id);
  expect(
    (
      await saveProgram(f.db, owner, copied.data, {
        ...planInput(b.data.plan),
        title: "Independent",
      })
    ).ok,
  ).toBe(true);
  expect((await transitionProgram(f.db, owner, ref, "activate")).ok).toBe(true);
  expect(
    (
      await transitionProgram(
        f.db,
        owner,
        { ...copied.data, version: 2 },
        "activate",
      )
    ).ok,
  ).toBe(true);
});
it("requires trusted staff and fresh MFA; unreviewed templates stay hidden", async () => {
  const noMfa = await identity("ADMIN");
  for (const actor of [
    owner,
    null,
    noMfa,
    {
      ...owner,
      permissions: staff.permissions,
      roles: staff.roles,
      mfaVerifiedAt: new Date(),
    },
  ])
    expect(
      (
        await saveProgram(
          f.db,
          actor,
          null,
          reviewed(),
          true,
          `test-${randomUUID()}`,
        )
      ).ok,
    ).toBe(false);
  const ref = await create(true, input());
  expect((await transitionProgram(f.db, staff, ref, "publish", true)).ok).toBe(
    false,
  );
  const validation = await transitionProgram(
    f.db,
    staff,
    ref,
    "validate",
    true,
  );
  expect(validation.ok && validation.data.issues).toContain("translations");
  const r = await program(f.db, staff, ref.id, true);
  if (!r.ok) throw new Error("read");
  expect(await publicProgram(f.db, r.data.slug!)).toMatchObject({
    ok: false,
    error: { code: "NOT_FOUND" },
  });
});
it("publishes immutable snapshots, stages edits separately and preserves adopted copies and provenance", async () => {
  const ref = await create(true);
  const published = await transitionProgram(f.db, staff, ref, "publish", true);
  if (!published.ok) throw new Error("publish");
  const admin = await program(f.db, staff, ref.id, true);
  if (!admin.ok) throw new Error("read");
  const pubResult = await publicProgram(f.db, admin.data.slug!);
  if (!pubResult.ok) throw new Error("public");
  const pub = pubResult.data;
  const adopted = await copyProgram(
    f.db,
    other,
    { id: ref.id, version: pub.version },
    true,
  );
  if (!adopted.ok) throw new Error("adopt");
  const staged = reviewed();
  staged.title = staged.translations.en.name = "Staged new name";
  const edit = await saveProgram(f.db, staff, published.data, staged, true);
  expect(edit.ok).toBe(true);
  const stagedPublic = await publicProgram(f.db, admin.data.slug!);
  expect(
    stagedPublic.ok ? stagedPublic.data.plan.translations.en.name : null,
  ).toBe("Isolated template");
  if (!edit.ok) throw new Error("edit");
  expect(
    (await transitionProgram(f.db, staff, edit.data, "publish", true)).ok,
  ).toBe(true);
  const copy = await program(f.db, other, adopted.data.id);
  if (!copy.ok) throw new Error("copy read");
  expect(copy.data.sourceRevisionId).toBe(pub.revisionId);
  expect(copy.data.plan.title).toBe("Personal fixture");
  await expect(
    f.db
      .update(programRevision)
      .set({ title: "Mutated" })
      .where(eq(programRevision.id, pub.revisionId)),
  ).rejects.toThrow();
  await expect(
    f.db
      .update(programDay)
      .set({ name: "Mutated" })
      .where(eq(programDay.revisionId, pub.revisionId)),
  ).rejects.toThrow();
  await expect(
    f.db
      .delete(plannedExercise)
      .where(eq(plannedExercise.revisionId, pub.revisionId)),
  ).rejects.toThrow();
  expect((await publicPrograms(f.db, "az", { q: "Staged" })).ok).toBe(true);
});
it("archival withdraws the template without changing existing adopted programs", async () => {
  const ref = await create(true);
  const pub = await transitionProgram(f.db, staff, ref, "publish", true);
  if (!pub.ok) throw new Error("publish");
  const copied = await copyProgram(f.db, owner, pub.data, true);
  if (!copied.ok) throw new Error("adopt");
  const archived = await transitionProgram(
    f.db,
    staff,
    pub.data,
    "archive",
    true,
  );
  expect(archived.ok).toBe(true);
  expect((await copyProgram(f.db, owner, pub.data, true)).ok).toBe(false);
  expect((await program(f.db, owner, copied.data.id)).ok).toBe(true);
});
it("serializes concurrent staff publication and commits exactly one reviewed public revision", async () => {
  const ref = await create(true);
  const results = await Promise.all([
    transitionProgram(f.db, staff, ref, "publish", true),
    transitionProgram(f.db, superadmin, ref, "publish", true),
  ]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(
    results.filter((r) => !r.ok && r.error.code === "CONFLICT"),
  ).toHaveLength(1);
  const row = await program(f.db, staff, ref.id, true);
  if (!row.ok) throw new Error("read");
  const published = await publicProgram(f.db, row.data.slug!);
  expect(published.ok ? published.data.version : null).toBe(2);
  expect(row.data.version).toBe(2);
});
it("retains archived exercise references but denies new selection and activation", async () => {
  const ref = await create();
  const row = await program(f.db, owner, ref.id);
  if (!row.ok) throw new Error("read");
  expect(
    (
      await transitionExercise(
        f.db,
        staff,
        { id: exerciseId, version: 2 },
        "archive",
      )
    ).ok,
  ).toBe(true);
  expect((await saveProgram(f.db, owner, null, input())).ok).toBe(false);
  const saved = await saveProgram(f.db, owner, ref, planInput(row.data.plan));
  expect(saved.ok).toBe(true);
  const retained = await program(f.db, owner, ref.id);
  if (!retained.ok) throw new Error("read");
  expect(Object.values(retained.data.plan.availability)).toEqual([false]);
  if (saved.ok)
    expect(
      await transitionProgram(f.db, owner, saved.data, "activate"),
    ).toMatchObject({
      ok: false,
      error: {
        code: "VALIDATION_FAILED",
        fieldErrors: { unavailable: ["invalid"] },
      },
    });
});
it("denies revoked sessions even with stale trusted Actor references", async () => {
  const a = await identity();
  await f.db.delete(session).where(eq(session.id, a.sessionId));
  expect(
    (await saveProgram(f.db, a, null, { ...emptyPlan(), title: "Denied" })).ok,
  ).toBe(false);
  expect((await programs(f.db, a)).ok).toBe(false);
});
it("rechecks session revocation after a queued program mutation acquires the identity lock", async () => {
  const actor = await identity();
  const client = await f.pool.connect();
  let pending: ReturnType<typeof saveProgram> | undefined;
  try {
    await client.query("BEGIN");
    const blocker = await client.query("SELECT pg_backend_pid() AS pid");
    await client.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [
      actor.userId,
    ]);
    pending = saveProgram(f.db, actor, null, {
      ...emptyPlan(),
      title: "Must not persist",
    });
    let queued = false;
    for (let i = 0; i < 200; i++) {
      const waiters = await f.pool.query(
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
      await f.db
        .select()
        .from(trainingProgram)
        .where(eq(trainingProgram.ownerId, actor.userId)),
    ).toHaveLength(0);
  } finally {
    await client.query("ROLLBACK");
    client.release();
    await pending;
  }
});
it("rolls back invalid nested writes and rejects foreign revision/day combinations at the database boundary", async () => {
  const ref = await create(false, { ...emptyPlan(), title: "Atomic rollback" });
  const foreignDay = randomUUID();
  await create(false, {
    ...emptyPlan(),
    title: "Genuinely different revision",
    days: [
      { id: foreignDay, name: "Foreign valid day", nameAz: "", exercises: [] },
    ],
  });
  expect(
    await f.db.select().from(programDay).where(eq(programDay.id, foreignDay)),
  ).toHaveLength(1);
  for (const invalid of ["bounds", "foreign-day", "order"] as const) {
    await expect(
      f.db.transaction(async (tx) => {
        await tx
          .update(trainingProgram)
          .set({ version: 2 })
          .where(eq(trainingProgram.id, ref.id));
        const [r] = await tx
          .insert(programRevision)
          .values({
            programId: ref.id,
            version: 2,
            title: "Invalid transaction",
            description: "",
            translations: emptyPlan().translations,
            provenance: "",
            createdBy: owner.userId,
          })
          .returning();
        const dayId = randomUUID();
        await tx.insert(programDay).values({
          revisionId: r!.id,
          id: dayId,
          position: 0,
          name: "Day",
          nameAz: "",
        });
        if (invalid === "order")
          await tx.insert(programDay).values({
            revisionId: r!.id,
            id: randomUUID(),
            position: 0,
            name: "Duplicate order",
            nameAz: "",
          });
        else
          await tx.insert(plannedExercise).values({
            revisionId: r!.id,
            dayId: invalid === "foreign-day" ? foreignDay : dayId,
            id: randomUUID(),
            position: 0,
            exerciseId,
            exerciseVersion: 2,
            tracking: "reps",
            names: { az: "Fixture", en: "Fixture" },
            sets: invalid === "bounds" ? -1 : 3,
          });
      }),
    ).rejects.toMatchObject({
      cause: {
        code:
          invalid === "foreign-day"
            ? "23503"
            : invalid === "order"
              ? "23505"
              : "23514",
        constraint:
          invalid === "foreign-day"
            ? "planned_day_fk"
            : invalid === "order"
              ? "day_order"
              : "planned_bounds",
      },
    });
  }
  const row = await program(f.db, owner, ref.id);
  if (!row.ok) throw new Error("read");
  expect(row.data.version).toBe(1);
  expect(row.data.plan.days).toHaveLength(0);
});
it("enforces head consistency at the PostgreSQL boundary", async () => {
  await expect(
    f.db.insert(trainingProgram).values({
      kind: "personal",
      ownerId: owner.userId,
      authorId: owner.userId,
    }),
  ).rejects.toMatchObject({
    cause: { code: "23514", message: "Missing sealed program head" },
  });
  const rows = await f.db
    .select()
    .from(trainingProgram)
    .where(
      and(
        eq(trainingProgram.kind, "personal"),
        eq(trainingProgram.ownerId, other.userId),
      ),
    );
  expect(rows.length).toBeGreaterThan(0);
});
