import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { createDatabase, type IdentityTransaction } from "@/db/client";
import { exercise, exerciseTranslation } from "@/db/schema/exercises";
import { user, userRole } from "@/db/schema/identity";
import {
  plannedExercise,
  programDay,
  programRevision,
  templatePublication,
  trainingProgram,
} from "@/db/schema/programs";
import { atlasExercises } from "@/features/exercises/domain/atlas-catalog";
import { codeSchema } from "@/features/exercises/domain/catalog";
import {
  complete,
  planSchema,
  publicationIssues,
  type StoredPlan,
  type Tracking,
} from "@/features/programs/domain/contracts";
import { flagshipTemplates } from "@/features/programs/domain/flagship-templates";
import { env, migrationDatabaseUrl } from "@/server/config/env";

type CliOptions = {
  apply: boolean;
  reviewerId: string | undefined;
};

type LiveExerciseSnapshot = {
  id: string;
  slug: string;
  version: number;
  tracking: Tracking;
  names: { az: string; en: string };
};

function parseArgs(argv: string[]): CliOptions | null {
  let apply = false;
  let dryRun = false;
  let reviewerId: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--apply") {
      apply = true;
    } else if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--reviewer-id") {
      const value = argv[i + 1];
      if (!value || !z.uuid().safeParse(value).success) return null;
      reviewerId = value;
      i += 1;
    } else if (arg.startsWith("--reviewer-id=")) {
      const value = arg.slice("--reviewer-id=".length);
      if (!z.uuid().safeParse(value).success) return null;
      reviewerId = value;
    } else {
      return null;
    }
  }

  if (apply && dryRun) return null;
  return { apply, reviewerId };
}

function assertLocalDevDirectUrl(rawUrl: string) {
  const target = new URL(rawUrl);
  const sslMode = target.searchParams.get("sslmode") ?? "";
  if (
    target.hostname !== "127.0.0.1" ||
    target.port !== "55433" ||
    target.pathname !== "/apexpro_dev" ||
    !["require", "verify-ca", "verify-full"].includes(sslMode)
  ) {
    throw new Error("TARGET_REFUSED");
  }
}

function inRange(value: string, min: number, max: number) {
  const length = value.trim().length;
  return length >= min && length <= max;
}

function validateTemplateInputs() {
  if (flagshipTemplates.length !== 4) {
    throw new Error("INVALID_TEMPLATE_COUNT");
  }

  const atlasBySlug = new Map(atlasExercises.map((item) => [item.slug, item]));
  const seenSlugs = new Set<string>();

  for (const template of flagshipTemplates) {
    if (
      !codeSchema.safeParse(template.slug).success ||
      template.slug.length > 80 ||
      seenSlugs.has(template.slug)
    ) {
      throw new Error(`INVALID_TEMPLATE:${template.slug}`);
    }
    seenSlugs.add(template.slug);

    if (
      !inRange(template.title, 1, 160) ||
      !inRange(template.provenance, 40, 4000) ||
      template.days.length < 1 ||
      template.days.length > 14
    ) {
      throw new Error(`INVALID_TEMPLATE:${template.slug}`);
    }

    for (const locale of ["az", "en"] as const) {
      const t = template.translations[locale];
      if (
        !inRange(t.name, 1, 160) ||
        !inRange(t.description, 40, 4000) ||
        !inRange(t.audience, 20, 2000) ||
        !inRange(t.limitations, 20, 2000) ||
        !inRange(t.reviewNotes, 80, 4000)
      ) {
        throw new Error(`INVALID_TEMPLATE:${template.slug}`);
      }
    }

    const snapshots: StoredPlan["snapshots"] = {};
    const availability: StoredPlan["availability"] = {};
    const syntheticDays = template.days.map((day) => {
      if (
        !inRange(day.name, 1, 160) ||
        !inRange(day.nameAz, 1, 160) ||
        day.exercises.length < 1 ||
        day.exercises.length > 50
      ) {
        throw new Error(`INVALID_TEMPLATE:${template.slug}`);
      }

      return {
        id: randomUUID(),
        name: day.name,
        nameAz: day.nameAz,
        exercises: day.exercises.map((entry) => {
          const catalogItem = atlasBySlug.get(entry.exerciseSlug);
          if (!catalogItem) {
            throw new Error(`UNKNOWN_EXERCISE:${entry.exerciseSlug}`);
          }
          if (
            entry.prescription.load !== null ||
            entry.prescription.assistance !== null ||
            entry.prescription.loadUnit !== null ||
            !complete(entry.prescription, catalogItem.tracking)
          ) {
            throw new Error(
              `INVALID_PRESCRIPTION:${template.slug}:${entry.exerciseSlug}`,
            );
          }

          const entryId = randomUUID();
          const exerciseId = randomUUID();
          snapshots[entryId] = {
            exerciseId,
            version: 1,
            tracking: catalogItem.tracking,
            names: {
              az: catalogItem.translations.az.name,
              en: catalogItem.translations.en.name,
            },
          };
          availability[entryId] = true;

          return {
            id: entryId,
            exerciseId,
            prescription: entry.prescription,
          };
        }),
      };
    });

    const candidatePlan = {
      title: template.title,
      description: template.description,
      objective: template.objective,
      translations: template.translations,
      provenance: template.provenance,
      days: syntheticDays,
    };

    const parsed = planSchema.safeParse(candidatePlan);
    if (!parsed.success) {
      throw new Error(`INVALID_TEMPLATE:${template.slug}`);
    }

    const issues = publicationIssues({
      ...parsed.data,
      snapshots,
      availability,
    });
    if (issues.length > 0) {
      throw new Error(`UNPUBLISHABLE_TEMPLATE:${template.slug}`);
    }
  }
}

async function assertLiveDevIdentity(tx: IdentityTransaction) {
  const identity = await tx.execute<{ database: string; tls: boolean }>(sql`
    SELECT current_database() AS database,
      (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS tls
  `);
  if (identity.rows[0]?.database !== "apexpro_dev" || !identity.rows[0]?.tls) {
    throw new Error("DB_IDENTITY_REFUSED");
  }
}

async function resolveReviewerId(
  tx: IdentityTransaction,
  explicitId?: string,
): Promise<string> {
  if (explicitId) {
    const [found] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, explicitId), eq(user.status, "ACTIVE")))
      .limit(1);
    if (!found) throw new Error("REVIEWER_UNAVAILABLE");
    return found.id;
  }

  const [staff] = await tx
    .select({ id: user.id })
    .from(user)
    .innerJoin(userRole, eq(user.id, userRole.userId))
    .where(
      and(
        eq(user.status, "ACTIVE"),
        inArray(userRole.role, ["ADMIN", "SUPERADMIN"]),
      ),
    )
    .orderBy(asc(user.createdAt), asc(user.id))
    .limit(1);
  if (staff) return staff.id;

  const [verified] = await tx
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.status, "ACTIVE"), eq(user.emailVerified, true)))
    .orderBy(asc(user.createdAt), asc(user.id))
    .limit(1);
  if (verified) return verified.id;

  throw new Error("REVIEWER_UNAVAILABLE");
}

async function loadPublishedExercises(
  tx: IdentityTransaction,
  apply: boolean,
): Promise<Map<string, LiveExerciseSnapshot>> {
  const requiredSlugs = [
    ...new Set(
      flagshipTemplates.flatMap((template) =>
        template.days.flatMap((day) =>
          day.exercises.map((entry) => entry.exerciseSlug),
        ),
      ),
    ),
  ];

  const baseQuery = tx
    .select({
      id: exercise.id,
      slug: exercise.slug,
      status: exercise.status,
      version: exercise.version,
      tracking: exercise.tracking,
    })
    .from(exercise)
    .where(inArray(exercise.slug, requiredSlugs))
    .orderBy(asc(exercise.id));

  const exerciseRows = apply ? await baseQuery.for("share") : await baseQuery;
  const bySlug = new Map(exerciseRows.map((row) => [row.slug, row]));

  for (const slug of requiredSlugs) {
    const row = bySlug.get(slug);
    if (!row || row.status !== "published") {
      throw new Error(`EXERCISE_UNAVAILABLE:${slug}`);
    }
  }

  const exerciseIds = exerciseRows.map((row) => row.id);
  const translationRows = exerciseIds.length
    ? await tx
        .select({
          exerciseId: exerciseTranslation.exerciseId,
          locale: exerciseTranslation.locale,
          name: exerciseTranslation.name,
          approved: exerciseTranslation.approved,
        })
        .from(exerciseTranslation)
        .where(inArray(exerciseTranslation.exerciseId, exerciseIds))
    : [];

  const translationsByExerciseId = new Map<
    string,
    { az?: string; en?: string }
  >();
  for (const row of translationRows) {
    if (!row.approved || row.name.trim().length === 0) continue;
    const entry = translationsByExerciseId.get(row.exerciseId) ?? {};
    if (row.locale === "az") entry.az = row.name;
    if (row.locale === "en") entry.en = row.name;
    translationsByExerciseId.set(row.exerciseId, entry);
  }

  const snapshots = new Map<string, LiveExerciseSnapshot>();
  for (const row of exerciseRows) {
    const names = translationsByExerciseId.get(row.id);
    if (!names?.az || !names?.en) {
      throw new Error(`EXERCISE_TRANSLATION_MISSING:${row.slug}`);
    }
    snapshots.set(row.slug, {
      id: row.id,
      slug: row.slug,
      version: row.version,
      tracking: row.tracking,
      names: { az: names.az, en: names.en },
    });
  }

  for (const template of flagshipTemplates) {
    for (const day of template.days) {
      for (const entry of day.exercises) {
        const live = snapshots.get(entry.exerciseSlug);
        if (!live) {
          throw new Error(`EXERCISE_UNAVAILABLE:${entry.exerciseSlug}`);
        }
        if (!complete(entry.prescription, live.tracking)) {
          throw new Error(
            `EXERCISE_TRACKING_MISMATCH:${template.slug}:${entry.exerciseSlug}`,
          );
        }
      }
    }
  }

  return snapshots;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    console.error(
      "Usage: node --env-file=.env.local --conditions=react-server --import=tsx scripts/seed-flagship-programs.ts [--dry-run|--apply] [--reviewer-id UUID]",
    );
    process.exitCode = 1;
    return;
  }

  if (env.NODE_ENV === "production") {
    console.error("Refused: seeder cannot run when NODE_ENV=production.");
    process.exitCode = 1;
    return;
  }

  let directUrl: string;
  try {
    directUrl = migrationDatabaseUrl();
    assertLocalDevDirectUrl(directUrl);
    validateTemplateInputs();
  } catch (error) {
    const code = error instanceof Error ? error.message : "PRECONDITION_FAILED";
    console.error(`Refused before database connection (${code}).`);
    process.exitCode = 1;
    return;
  }

  const { db, pool } = createDatabase(directUrl);
  try {
    const summary = await db.transaction(
      async (tx) => {
        await assertLiveDevIdentity(tx);
        const reviewerId = await resolveReviewerId(tx, options.reviewerId);
        const liveExercises = await loadPublishedExercises(tx, options.apply);

        const slugs = flagshipTemplates.map((template) => template.slug);
        const existingRows = await tx
          .select({
            id: trainingProgram.id,
            slug: trainingProgram.slug,
            kind: trainingProgram.kind,
            status: trainingProgram.status,
          })
          .from(trainingProgram)
          .where(inArray(trainingProgram.slug, slugs));

        const existingBySlug = new Map(
          existingRows
            .filter((row): row is typeof row & { slug: string } =>
              Boolean(row.slug),
            )
            .map((row) => [row.slug, row]),
        );

        let inserted = 0;
        let skippedPublished = 0;
        const now = new Date();

        for (const template of flagshipTemplates) {
          const existing = existingBySlug.get(template.slug);
          if (existing) {
            if (
              existing.kind === "template" &&
              existing.status === "published"
            ) {
              skippedPublished += 1;
              continue;
            }
            throw new Error(`UNEXPECTED_STATUS:${template.slug}`);
          }

          inserted += 1;
          if (!options.apply) continue;

          const [createdProgram] = await tx
            .insert(trainingProgram)
            .values({
              kind: "template",
              ownerId: null,
              authorId: reviewerId,
              slug: template.slug,
              status: "published",
              version: 1,
              sourceRevisionId: null,
              createdAt: now,
              updatedAt: now,
            })
            .returning({ id: trainingProgram.id });
          if (!createdProgram) {
            throw new Error(`INSERT_FAILED:${template.slug}`);
          }

          const [createdRevision] = await tx
            .insert(programRevision)
            .values({
              programId: createdProgram.id,
              version: 1,
              title: template.title,
              description: template.description,
              objective: template.objective,
              translations: template.translations,
              provenance: template.provenance,
              sealed: false,
              reviewedBy: reviewerId,
              reviewedAt: now,
              createdBy: reviewerId,
              createdAt: now,
            })
            .returning({ id: programRevision.id });
          if (!createdRevision) {
            throw new Error(`INSERT_FAILED:${template.slug}`);
          }

          const dayRows: {
            revisionId: string;
            id: string;
            position: number;
            name: string;
            nameAz: string;
          }[] = [];
          const exerciseRows: {
            revisionId: string;
            dayId: string;
            id: string;
            position: number;
            exerciseId: string;
            exerciseVersion: number;
            tracking: Tracking;
            names: { az: string; en: string };
            sets: number | null;
            repsMin: number | null;
            repsMax: number | null;
            durationSeconds: number | null;
            distanceMeters: number | null;
            load: number | null;
            assistance: number | null;
            loadUnit: "kg" | "lb" | null;
            restSeconds: number | null;
            targetRir: number | null;
          }[] = [];

          for (
            let dayPosition = 0;
            dayPosition < template.days.length;
            dayPosition += 1
          ) {
            const day = template.days[dayPosition]!;
            const dayId = randomUUID();
            dayRows.push({
              revisionId: createdRevision.id,
              id: dayId,
              position: dayPosition,
              name: day.name,
              nameAz: day.nameAz,
            });

            for (
              let exPosition = 0;
              exPosition < day.exercises.length;
              exPosition += 1
            ) {
              const entry = day.exercises[exPosition]!;
              const snapshot = liveExercises.get(entry.exerciseSlug);
              if (!snapshot) {
                throw new Error(`EXERCISE_UNAVAILABLE:${entry.exerciseSlug}`);
              }
              exerciseRows.push({
                revisionId: createdRevision.id,
                dayId,
                id: randomUUID(),
                position: exPosition,
                exerciseId: snapshot.id,
                exerciseVersion: snapshot.version,
                tracking: snapshot.tracking,
                names: snapshot.names,
                ...entry.prescription,
              });
            }
          }

          await tx.insert(programDay).values(dayRows);
          await tx.insert(plannedExercise).values(exerciseRows);

          await tx
            .update(programRevision)
            .set({ sealed: true })
            .where(eq(programRevision.id, createdRevision.id));

          await tx.insert(templatePublication).values({
            programId: createdProgram.id,
            revisionId: createdRevision.id,
            reviewedBy: reviewerId,
            publishedAt: now,
          });
        }

        const [publishedRow] = await tx
          .select({ total: sql<number>`count(*)::int` })
          .from(trainingProgram)
          .where(
            and(
              eq(trainingProgram.kind, "template"),
              eq(trainingProgram.status, "published"),
            ),
          );
        const currentPublished = publishedRow?.total ?? 0;

        return {
          mode: options.apply ? "apply" : "dry-run",
          inserted,
          skippedPublished,
          totalPublishedTemplates: options.apply
            ? currentPublished
            : currentPublished + inserted,
        };
      },
      options.apply ? undefined : { accessMode: "read only" },
    );

    console.log(JSON.stringify(summary));
  } catch (error) {
    const knownCodes = [
      "DB_IDENTITY_REFUSED",
      "REVIEWER_UNAVAILABLE",
      "EXERCISE_UNAVAILABLE:",
      "EXERCISE_TRANSLATION_MISSING:",
      "EXERCISE_TRACKING_MISMATCH:",
      "UNEXPECTED_STATUS:",
      "INSERT_FAILED:",
    ];
    const message = error instanceof Error ? error.message : "";
    const safeReason = knownCodes.some((prefix) => message.startsWith(prefix))
      ? message
      : "EXECUTION_FAILED";
    console.error(
      `Flagship program seed refused or failed (${safeReason}). No credentials or raw diagnostics exposed.`,
    );
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

await main();
