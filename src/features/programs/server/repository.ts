import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { IdentityDatabase } from "@/db/client";
import {
  trainingProgram,
  programRevision,
  programDay,
  plannedExercise,
  templatePublication,
} from "@/db/schema/programs";
import { exercise, exerciseTranslation } from "@/db/schema/exercises";
import {
  compatible,
  type Plan,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
import type { Locale } from "@/i18n/locales";

export async function readRevision(
  db: IdentityDatabase,
  id: string,
): Promise<StoredPlan | null> {
  const [r] = await db
    .select()
    .from(programRevision)
    .where(eq(programRevision.id, id));
  if (!r) return null;
  const days = await db
    .select()
    .from(programDay)
    .where(eq(programDay.revisionId, id))
    .orderBy(asc(programDay.position));
  const entries = await db
    .select({ entry: plannedExercise, status: exercise.status })
    .from(plannedExercise)
    .innerJoin(exercise, eq(exercise.id, plannedExercise.exerciseId))
    .where(eq(plannedExercise.revisionId, id))
    .orderBy(asc(plannedExercise.position));
  const snapshots: StoredPlan["snapshots"] = {};
  const availability: StoredPlan["availability"] = {};
  for (const { entry: e, status } of entries) {
    snapshots[e.id] = {
      exerciseId: e.exerciseId,
      version: e.exerciseVersion,
      tracking: e.tracking,
      names: e.names,
    };
    availability[e.id] = status === "published";
  }
  return {
    title: r.title,
    description: r.description,
    objective: r.objective,
    translations: r.translations,
    provenance: r.provenance,
    days: days.map((d) => ({
      id: d.id,
      name: d.name,
      nameAz: d.nameAz,
      exercises: entries
        .filter((e) => e.entry.dayId === d.id)
        .map(({ entry: e }) => ({
          id: e.id,
          exerciseId: e.exerciseId,
          prescription: {
            sets: e.sets,
            repsMin: e.repsMin,
            repsMax: e.repsMax,
            durationSeconds: e.durationSeconds,
            distanceMeters: e.distanceMeters,
            load: e.load,
            assistance: e.assistance,
            loadUnit: e.loadUnit,
            restSeconds: e.restSeconds,
            targetRir: e.targetRir,
          },
        })),
    })),
    snapshots,
    availability,
  };
}
/** Lock canonical identities in stable order: selection/publication cannot race catalog edits. */
export async function hydrate(
  db: IdentityDatabase,
  input: Plan,
  previous?: StoredPlan,
): Promise<StoredPlan | null> {
  const ids = [
    ...new Set(input.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))),
  ].sort();
  const catalog = ids.length
    ? await db
        .select()
        .from(exercise)
        .where(inArray(exercise.id, ids))
        .orderBy(asc(exercise.id))
        .for("share")
    : [];
  const translations = ids.length
    ? await db
        .select()
        .from(exerciseTranslation)
        .where(inArray(exerciseTranslation.exerciseId, ids))
    : [];
  const snapshots: StoredPlan["snapshots"] = {};
  const availability: StoredPlan["availability"] = {};
  for (const e of input.days.flatMap((d) => d.exercises)) {
    const current = catalog.find((c) => c.id === e.exerciseId);
    const retained = previous?.snapshots[e.id];
    if (!current || (retained && retained.exerciseId !== e.exerciseId))
      return null;
    if (!retained && current.status !== "published") return null;
    const snapshot = retained ?? {
      exerciseId: current.id,
      version: current.version,
      tracking: current.tracking,
      names: {
        az:
          translations.find(
            (t) => t.exerciseId === current.id && t.locale === "az",
          )?.name ?? "",
        en:
          translations.find(
            (t) => t.exerciseId === current.id && t.locale === "en",
          )?.name ?? "",
      },
    };
    if (!compatible(e.prescription, snapshot.tracking)) return null;
    snapshots[e.id] = snapshot;
    availability[e.id] = current.status === "published";
  }
  return { ...input, snapshots, availability };
}
export async function writeRevision(
  db: IdentityDatabase,
  programId: string,
  version: number,
  author: string,
  plan: StoredPlan,
  reviewed = false,
) {
  const [r] = await db
    .insert(programRevision)
    .values({
      programId,
      version,
      title: plan.title,
      description: plan.description,
      objective: plan.objective,
      translations: plan.translations,
      provenance: plan.provenance,
      createdBy: author,
      reviewedBy: reviewed ? author : null,
      reviewedAt: reviewed ? new Date() : null,
    })
    .returning({ id: programRevision.id });
  if (!r) throw new Error("Missing revision");
  if (plan.days.length)
    await db.insert(programDay).values(
      plan.days.map((d, position) => ({
        revisionId: r.id,
        id: d.id,
        position,
        name: d.name,
        nameAz: d.nameAz,
      })),
    );
  const entries = plan.days.flatMap((d) =>
    d.exercises.map((e, position) => {
      const s = plan.snapshots[e.id]!;
      return {
        revisionId: r.id,
        dayId: d.id,
        id: e.id,
        position,
        exerciseId: s.exerciseId,
        exerciseVersion: s.version,
        tracking: s.tracking,
        names: s.names,
        ...e.prescription,
      };
    }),
  );
  if (entries.length) await db.insert(plannedExercise).values(entries);
  await db
    .update(programRevision)
    .set({ sealed: true })
    .where(eq(programRevision.id, r.id));
  return r.id;
}
export async function currentRevision(
  db: IdentityDatabase,
  program: { id: string; version: number },
) {
  const [r] = await db
    .select({ id: programRevision.id })
    .from(programRevision)
    .where(
      and(
        eq(programRevision.programId, program.id),
        eq(programRevision.version, program.version),
      ),
    );
  return r ? { id: r.id, plan: await readRevision(db, r.id) } : null;
}
export async function listPrograms(
  db: IdentityDatabase,
  owner: string | null,
  page: number,
) {
  const rows = await db
    .select({
      id: trainingProgram.id,
      status: trainingProgram.status,
      title: programRevision.title,
      version: trainingProgram.version,
    })
    .from(trainingProgram)
    .innerJoin(
      programRevision,
      and(
        eq(programRevision.programId, trainingProgram.id),
        eq(programRevision.version, trainingProgram.version),
      ),
    )
    .where(
      owner
        ? and(
            eq(trainingProgram.kind, "personal"),
            eq(trainingProgram.ownerId, owner),
          )
        : eq(trainingProgram.kind, "template"),
    )
    .orderBy(desc(trainingProgram.updatedAt), asc(trainingProgram.id))
    .limit(13)
    .offset((page - 1) * 12);
  return { items: rows.slice(0, 12), hasNext: rows.length > 12 };
}
export async function library(
  db: IdentityDatabase,
  locale: Locale,
  query: { q: string; objective: string; page: number },
) {
  const name = sql<string>`${programRevision.translations}->${locale}->>'name'`;
  const pattern = `%${query.q.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
  const rows = await db
    .select({
      id: trainingProgram.id,
      slug: trainingProgram.slug,
      revisionId: programRevision.id,
      name,
      objective: programRevision.objective,
      dayCount: sql<number>`(SELECT count(*)::int FROM program_day WHERE revision_id = ${programRevision.id})`,
    })
    .from(trainingProgram)
    .innerJoin(
      templatePublication,
      eq(templatePublication.programId, trainingProgram.id),
    )
    .innerJoin(
      programRevision,
      eq(programRevision.id, templatePublication.revisionId),
    )
    .where(
      and(
        eq(trainingProgram.kind, "template"),
        eq(trainingProgram.status, "published"),
        sql`${name} ILIKE ${pattern} ESCAPE '\\'`,
        query.objective
          ? eq(
              programRevision.objective,
              query.objective as NonNullable<Plan["objective"]>,
            )
          : undefined,
      ),
    )
    .orderBy(asc(trainingProgram.slug))
    .limit(13)
    .offset((query.page - 1) * 12);
  return { items: rows.slice(0, 12), hasNext: rows.length > 12 };
}
