import { and, asc, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { createDatabase, type IdentityTransaction } from "@/db/client";
import { equipment, exercise, muscle } from "@/db/schema/exercises";
import { user, userRole } from "@/db/schema/identity";
import { atlasExercises } from "@/features/exercises/domain/atlas-catalog";
import {
  exerciseInputSchema,
  validatePublication,
} from "@/features/exercises/domain/catalog";
import {
  metadata,
  replaceRelationships,
} from "@/features/exercises/server/repository";
import { env, migrationDatabaseUrl } from "@/server/config/env";

type CliOptions = {
  apply: boolean;
  reviewerId: string | undefined;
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

function validateCatalogInputs() {
  for (const item of atlasExercises) {
    const parsed = exerciseInputSchema.safeParse(item);
    if (!parsed.success || item.code !== item.slug) {
      throw new Error(`INVALID_ITEM:${item.code}`);
    }
    const issues = validatePublication(parsed.data);
    if (issues.length > 0) {
      throw new Error(`UNPUBLISHABLE_ITEM:${item.code}`);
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

async function assertTaxonomyReady(tx: IdentityTransaction) {
  const requiredMuscles = [
    ...new Set(atlasExercises.flatMap((e) => e.muscles.map((m) => m.code))),
  ];
  const requiredEquipment = [
    ...new Set(
      atlasExercises.flatMap((e) => [
        ...e.equipment.flat(),
        ...e.optionalEquipment,
      ]),
    ),
  ];

  const existingMuscles = await tx
    .select({ code: muscle.code })
    .from(muscle)
    .where(inArray(muscle.code, requiredMuscles));
  if (existingMuscles.length !== requiredMuscles.length) {
    throw new Error("TAXONOMY_INCOMPLETE");
  }

  const existingEquipment = await tx
    .select({ code: equipment.code })
    .from(equipment)
    .where(inArray(equipment.code, requiredEquipment));
  if (existingEquipment.length !== requiredEquipment.length) {
    throw new Error("TAXONOMY_INCOMPLETE");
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

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    console.error(
      "Usage: node --env-file=.env.local --conditions=react-server --import=tsx scripts/seed-atlas-catalog.ts [--dry-run|--apply] [--reviewer-id UUID]",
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
    validateCatalogInputs();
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
        await assertTaxonomyReady(tx);
        const reviewerId = await resolveReviewerId(tx, options.reviewerId);

        const codes = atlasExercises.map((item) => item.code);
        const slugs = atlasExercises.map((item) => item.slug);
        const existingRows = await tx
          .select({
            id: exercise.id,
            code: exercise.code,
            slug: exercise.slug,
            status: exercise.status,
            version: exercise.version,
            firstPublishedAt: exercise.firstPublishedAt,
          })
          .from(exercise)
          .where(
            or(inArray(exercise.code, codes), inArray(exercise.slug, slugs)),
          );

        const byCode = new Map(existingRows.map((row) => [row.code, row]));
        const bySlug = new Map(existingRows.map((row) => [row.slug, row]));

        let inserted = 0;
        let upgradedDrafts = 0;
        let skippedPublished = 0;
        const now = new Date();

        for (const item of atlasExercises) {
          const codeMatch = byCode.get(item.code);
          const slugMatch = bySlug.get(item.slug);
          if (
            (codeMatch && slugMatch && codeMatch.id !== slugMatch.id) ||
            (codeMatch && codeMatch.slug !== item.slug) ||
            (slugMatch && slugMatch.code !== item.code)
          ) {
            throw new Error(`IDENTITY_CONFLICT:${item.code}`);
          }

          const existing = codeMatch ?? slugMatch;
          if (existing) {
            if (existing.status === "published") {
              skippedPublished += 1;
              continue;
            }
            if (existing.status !== "draft") {
              throw new Error(`UNEXPECTED_STATUS:${item.code}`);
            }

            upgradedDrafts += 1;
            if (options.apply) {
              await tx
                .update(exercise)
                .set({
                  ...metadata(item),
                  status: "published",
                  version: existing.version + 1,
                  editorialApproved: true,
                  reviewedBy: reviewerId,
                  reviewedAt: now,
                  firstPublishedAt: existing.firstPublishedAt ?? now,
                  updatedBy: reviewerId,
                  updatedAt: now,
                })
                .where(eq(exercise.id, existing.id));
              await replaceRelationships(tx, existing.id, item);
            }
            continue;
          }

          inserted += 1;
          if (options.apply) {
            const [created] = await tx
              .insert(exercise)
              .values({
                code: item.code,
                ...metadata(item),
                status: "published",
                version: 1,
                editorialApproved: true,
                reviewedBy: reviewerId,
                reviewedAt: now,
                firstPublishedAt: now,
                updatedBy: reviewerId,
                updatedAt: now,
              })
              .returning({ id: exercise.id });
            if (!created) throw new Error(`INSERT_FAILED:${item.code}`);
            await replaceRelationships(tx, created.id, item);
          }
        }

        const [publishedRow] = await tx
          .select({ total: sql<number>`count(*)::int` })
          .from(exercise)
          .where(eq(exercise.status, "published"));
        const currentPublished = publishedRow?.total ?? 0;

        return {
          mode: options.apply ? "apply" : "dry-run",
          inserted,
          upgradedDrafts,
          skippedPublished,
          totalPublished: options.apply
            ? currentPublished
            : currentPublished + inserted + upgradedDrafts,
        };
      },
      options.apply ? undefined : { accessMode: "read only" },
    );

    console.log(JSON.stringify(summary));
  } catch (error) {
    const knownCodes = [
      "DB_IDENTITY_REFUSED",
      "TAXONOMY_INCOMPLETE",
      "REVIEWER_UNAVAILABLE",
      "IDENTITY_CONFLICT:",
      "UNEXPECTED_STATUS:",
      "INSERT_FAILED:",
    ];
    const message = error instanceof Error ? error.message : "";
    const safeReason = knownCodes.some((prefix) => message.startsWith(prefix))
      ? message
      : "EXECUTION_FAILED";
    console.error(
      `Atlas seed refused or failed (${safeReason}). No credentials or raw diagnostics exposed.`,
    );
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

await main();
