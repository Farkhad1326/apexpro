import { sessionFixtureClock, requireFixtureActor } from "./session-fixture";
import { randomUUID } from "node:crypto";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PoolClient } from "pg";
import { isolatedCatalogDatabase } from "./catalog-database";
import { initialExercises } from "@/features/exercises/domain/initial-content";
import {
  createDraft,
  transitionExercise,
} from "@/features/exercises/server/service";
import { resolveActor } from "@/server/auth/actor";
import {
  emptyPlan,
  emptyPrescription,
  type StoredPlan,
  type Tracking,
} from "@/features/programs/domain/contracts";

export function historicalMigrations(last: number) {
  const folder = mkdtempSync(join(tmpdir(), "apexpro-program-integrity-"));
  mkdirSync(join(folder, "meta"));
  const journal = JSON.parse(
    readFileSync("drizzle/meta/_journal.json", "utf8"),
  ) as { entries: { idx: number; tag: string }[] };
  journal.entries = journal.entries.filter((e) => e.idx <= last);
  writeFileSync(join(folder, "meta/_journal.json"), JSON.stringify(journal));
  for (const e of journal.entries)
    copyFileSync(`drizzle/${e.tag}.sql`, join(folder, `${e.tag}.sql`));
  return {
    folder,
    close: () => rmSync(folder, { recursive: true, force: true }),
  };
}

async function staffIdentity(
  f: Awaited<ReturnType<typeof isolatedCatalogDatabase>>,
) {
  const uid = (
    await f.pool.query(
      "INSERT INTO auth_user(name,email,email_verified,two_factor_enabled) VALUES ('Isolated integrity fixture',$1,true,true) RETURNING id",
      [`${randomUUID()}@example.com`],
    )
  ).rows[0].id as string;
  await f.pool.query(
    "INSERT INTO user_role(user_id,role) VALUES ($1,'ADMIN')",
    [uid],
  );
  const clock = sessionFixtureClock();
  const sid = (
    await f.pool.query(
      "INSERT INTO auth_session(user_id,token,created_at,expires_at,mfa_verified_at) VALUES ($1,$2,$3,$4,$3) RETURNING id",
      [uid, randomUUID(), clock.createdAt, clock.expiresAt],
    )
  ).rows[0].id as string;
  const reference = { userId: uid, sessionId: sid };
  return requireFixtureActor(
    await resolveActor(f.db, async () => reference, clock.createdAt),
    reference,
  );
}

export async function integrityFixture(folder?: string) {
  const f = await isolatedCatalogDatabase(folder);
  try {
    const actor = await staffIdentity(f),
      competingActor = await staffIdentity(f);
    const uid = actor.userId;
    const snapshots: Partial<
      Record<Tracking, StoredPlan["snapshots"][string]>
    > = {};
    for (const mode of [
      "reps",
      "load_reps",
      "assisted_reps",
      "duration",
      "distance_duration",
    ] as const) {
      const e = structuredClone(
        initialExercises.find((e) => e.tracking === mode) ??
          initialExercises[0]!,
      );
      e.code = e.slug = `integrity-${randomUUID()}`;
      e.tracking = mode;
      e.editorialApproved =
        e.translations.az.approved =
        e.translations.en.approved =
          true;
      const draft = await createDraft(f.db, actor, e);
      if (!draft.ok)
        throw new Error(`Fixture exercise ${mode}: ${draft.error.code}`);
      const pub = await transitionExercise(
        f.db,
        actor,
        { id: draft.data.id, version: 1 },
        "publish",
      );
      if (!pub.ok)
        throw new Error(`Fixture publication ${mode}: ${pub.error.code}`);
      snapshots[mode] = {
        exerciseId: draft.data.id,
        version: 2,
        tracking: mode,
        names: { az: e.translations.az.name, en: e.translations.en.name },
      };
    }
    const plan = (mode: Tracking = "reps"): StoredPlan => {
      const entry = randomUUID();
      const repetitions = ["reps", "load_reps", "assisted_reps"].includes(mode);
      const t = {
        name: "Isolated test template",
        description:
          "Disposable PostgreSQL testing fixture; no real editorial approval or advice.",
        audience: "Isolated automated testing accounts only.",
        limitations:
          "No real scientific, medical or linguistic acceptance is claimed.",
        reviewNotes:
          "AUTOMATED FIXTURE ONLY: these fields demonstrate integrity and persistence; they cannot establish scientific expertise, research quality or actual linguistic approval.",
      };
      return {
        ...emptyPlan(),
        title: "Integrity fixture",
        objective: "general_fitness",
        provenance:
          "Isolated database integrity fixture only; not scientific or editorial approval.",
        translations: { az: { ...t }, en: { ...t } },
        days: [
          {
            id: randomUUID(),
            name: "Test day",
            nameAz: "Sınaq günü",
            exercises: [
              {
                id: entry,
                exerciseId: snapshots[mode]!.exerciseId,
                prescription: {
                  ...emptyPrescription(),
                  sets: 3,
                  repsMin: repetitions ? 6 : null,
                  repsMax: repetitions ? 10 : null,
                  durationSeconds: repetitions ? null : 60,
                  distanceMeters: mode === "distance_duration" ? 100 : null,
                },
              },
            ],
          },
        ],
        snapshots: { [entry]: structuredClone(snapshots[mode]!) },
        availability: { [entry]: true },
      };
    };
    return { ...f, uid, actor, competingActor, plan };
  } catch (error) {
    await f.close();
    throw error;
  }
}
export type IntegrityFixture = Awaited<ReturnType<typeof integrityFixture>>;

// Ordinary raw SQL only. Sealing happens after all nested inserts.
export async function rawTemplate(
  c: PoolClient,
  f: IntegrityFixture,
  p = f.plan(),
  options: {
    sealed?: boolean;
    reviewed?: boolean;
    reviewTime?: boolean;
    publish?: boolean;
    pid?: string;
    version?: number;
  } = {},
) {
  const pid = options.pid ?? randomUUID(),
    rid = randomUUID(),
    version = options.version ?? 1;
  if (!options.pid)
    await c.query(
      "INSERT INTO training_program(id,kind,author_id,slug) VALUES ($1,'template',$2,$3)",
      [pid, f.uid, `integrity-${pid}`],
    );
  else
    await c.query("UPDATE training_program SET version=$2 WHERE id=$1", [
      pid,
      version,
    ]);
  await c.query(
    "INSERT INTO program_revision(id,program_id,version,title,description,objective,translations,provenance,created_by,reviewed_by,reviewed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
    [
      rid,
      pid,
      version,
      p.title,
      p.description,
      p.objective,
      p.translations,
      p.provenance,
      f.uid,
      options.reviewed === false ? null : f.uid,
      options.reviewTime === false ? null : new Date(),
    ],
  );
  for (const [di, d] of p.days.entries()) {
    await c.query(
      "INSERT INTO program_day(revision_id,id,position,name,name_az) VALUES ($1,$2,$3,$4,$5)",
      [rid, d.id, di, d.name, d.nameAz],
    );
    for (const [ei, e] of d.exercises.entries()) {
      const s = p.snapshots[e.id]!,
        v = e.prescription;
      await c.query(
        "INSERT INTO planned_exercise(revision_id,day_id,id,position,exercise_id,exercise_version,tracking,names,sets,reps_min,reps_max,duration_seconds,distance_meters,load,assistance,load_unit,rest_seconds,target_rir) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)",
        [
          rid,
          d.id,
          e.id,
          ei,
          s.exerciseId,
          s.version,
          s.tracking,
          s.names,
          v.sets,
          v.repsMin,
          v.repsMax,
          v.durationSeconds,
          v.distanceMeters,
          v.load,
          v.assistance,
          v.loadUnit,
          v.restSeconds,
          v.targetRir,
        ],
      );
    }
  }
  if (options.sealed !== false)
    await c.query("UPDATE program_revision SET sealed=true WHERE id=$1", [rid]);
  if (options.publish !== false) {
    await c.query(
      "INSERT INTO template_publication(program_id,revision_id,reviewed_by) VALUES ($1,$2,$3) ON CONFLICT(program_id) DO UPDATE SET revision_id=excluded.revision_id, reviewed_by=excluded.reviewed_by",
      [pid, rid, f.uid],
    );
    await c.query(
      "UPDATE training_program SET status='published' WHERE id=$1",
      [pid],
    );
  }
  return { pid, rid };
}

export async function committedTemplate(f: IntegrityFixture, p = f.plan()) {
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    const ref = await rawTemplate(c, f, p);
    await c.query("COMMIT");
    return ref;
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}

export async function persisted(f: IntegrityFixture, pid: string) {
  return (
    await f.pool.query(
      "SELECT row_to_json(p) AS program, (SELECT jsonb_agg(to_jsonb(r) ORDER BY version) FROM program_revision r WHERE program_id=p.id) AS revisions, (SELECT jsonb_agg(to_jsonb(d) ORDER BY revision_id,position) FROM program_day d JOIN program_revision r ON r.id=d.revision_id WHERE r.program_id=p.id) AS days, (SELECT jsonb_agg(to_jsonb(e) ORDER BY revision_id,day_id,position) FROM planned_exercise e JOIN program_revision r ON r.id=e.revision_id WHERE r.program_id=p.id) AS entries, (SELECT row_to_json(pub) FROM template_publication pub WHERE program_id=p.id) AS publication FROM training_program p WHERE p.id=$1",
      [pid],
    )
  ).rows;
}
