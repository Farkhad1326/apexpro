import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database, IdentityTransaction } from "@/db/client";
import { exercise } from "@/db/schema/exercises";
import { requirePermission } from "@/lib/authorization";
import type { Actor, Permission } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { lockIdentity } from "@/server/identity/repository";
import {
  codeSchema,
  exerciseInputSchema,
  searchSchema,
  validatePublication,
} from "@/features/exercises/domain/catalog";
import {
  detailPublic,
  getAdminExercise,
  listAdmin,
  listPublic,
  metadata,
  referencesExist,
  replaceRelationships,
  taxonomy,
} from "@/features/exercises/server/repository";
import type { Locale } from "@/i18n/locales";

async function authorized<T>(
  db: Database,
  reference: Actor | null,
  permission: Permission,
  work: (tx: IdentityTransaction, actor: Actor) => Promise<Result<T>>,
): Promise<Result<T>> {
  if (!reference) return failure("UNAUTHENTICATED");
  try {
    return await db.transaction(async (tx) => {
      // Ignore caller-owned roles/permissions. Serialize against all authority mutations.
      await lockIdentity(tx, reference.userId);
      const actor = await resolveActor(tx, async () => reference);
      if (!actor) return failure("UNAUTHENTICATED");
      if (!requirePermission(actor, permission).ok) return failure("FORBIDDEN");
      return work(tx, actor);
    });
  } catch (error) {
    const pgCode = (value: unknown): string | undefined => {
      if (!value || typeof value !== "object") return undefined;
      if ("code" in value && typeof value.code === "string") return value.code;
      return "cause" in value ? pgCode(value.cause) : undefined;
    };
    const code = pgCode(error);
    return failure(
      code === "23505" ||
        code === "40001" ||
        code === "40P01" ||
        code === "55P03"
        ? "CONFLICT"
        : code === "23503" || code === "23514"
          ? "VALIDATION_FAILED"
          : "DEPENDENCY_UNAVAILABLE",
    );
  }
}
export async function createDraft(
  db: Database,
  actor: Actor | null,
  raw: unknown,
) {
  return authorized(db, actor, "exercises.write", async (tx, current) => {
    const parsed = exerciseInputSchema.safeParse(raw);
    if (!parsed.success) return failure("VALIDATION_FAILED");
    const input = parsed.data;
    if (!(await referencesExist(tx, input)))
      return failure("VALIDATION_FAILED");
    const [row] = await tx
      .insert(exercise)
      .values({
        code: input.code,
        ...metadata(input),
        updatedBy: current.userId,
      })
      .returning({ id: exercise.id });
    if (!row) throw new Error("Insert failed");
    await replaceRelationships(tx, row.id, input);
    return success({ id: row.id });
  });
}
const targetSchema = z.strictObject({
  id: z.uuid(),
  version: z.number().int().positive(),
});
export async function editExercise(
  db: Database,
  actor: Actor | null,
  target: unknown,
  raw: unknown,
) {
  return authorized(db, actor, "exercises.write", async (tx, current) => {
    const ref = targetSchema.safeParse(target);
    const parsed = exerciseInputSchema.safeParse(raw);
    if (!ref.success || !parsed.success) return failure("VALIDATION_FAILED");
    const [row] = await tx
      .select()
      .from(exercise)
      .where(eq(exercise.id, ref.data.id))
      .for("update");
    if (!row) return failure("NOT_FOUND");
    if (row.version !== ref.data.version) return failure("CONFLICT");
    const input = parsed.data;
    if (
      input.code !== row.code ||
      (row.firstPublishedAt && input.slug !== row.slug) ||
      !(await referencesExist(tx, input))
    )
      return failure("VALIDATION_FAILED");
    await tx
      .update(exercise)
      .set({
        ...metadata(input),
        status: row.status === "archived" ? "archived" : "draft",
        reviewedBy: null,
        reviewedAt: null,
        version: row.version + 1,
        updatedBy: current.userId,
        updatedAt: new Date(),
      })
      .where(eq(exercise.id, row.id));
    await replaceRelationships(tx, row.id, input);
    return success({ id: row.id });
  });
}
export async function transitionExercise(
  db: Database,
  actor: Actor | null,
  target: unknown,
  operation: "validate" | "publish" | "archive",
) {
  return authorized(db, actor, "exercises.write", async (tx, current) => {
    const ref = targetSchema.safeParse(target);
    if (!ref.success) return failure("VALIDATION_FAILED");
    await tx
      .select({ id: exercise.id })
      .from(exercise)
      .where(eq(exercise.id, ref.data.id))
      .for("update");
    const row = await getAdminExercise(tx, ref.data.id);
    if (!row) return failure("NOT_FOUND");
    if (row.version !== ref.data.version) return failure("CONFLICT");
    const persisted = exerciseInputSchema.safeParse(row.input);
    if (!persisted.success && operation !== "archive")
      return failure("VALIDATION_FAILED");
    const issues = persisted.success ? validatePublication(persisted.data) : [];
    if (!(await referencesExist(tx, row.input))) issues.push("equipment");
    if (operation === "validate") return success({ id: row.id, issues });
    if (operation === "publish" && (row.status !== "draft" || issues.length))
      return failure("VALIDATION_FAILED");
    if (operation === "archive" && row.status !== "published")
      return failure("CONFLICT");
    const now = new Date();
    await tx
      .update(exercise)
      .set({
        status: operation === "publish" ? "published" : "archived",
        version: row.version + 1,
        updatedAt: now,
        updatedBy: current.userId,
        ...(operation === "publish"
          ? {
              reviewedAt: now,
              reviewedBy: current.userId,
              firstPublishedAt: row.firstPublishedAt ?? now,
            }
          : {}),
      })
      .where(eq(exercise.id, row.id));
    return success({ id: row.id, issues: [] });
  });
}
export async function adminExercises(
  db: Database,
  actor: Actor | null,
  page: number,
) {
  return authorized(db, actor, "exercises.read", async (tx) => {
    if (!z.number().int().min(1).max(10000).safeParse(page).success)
      return failure("VALIDATION_FAILED");
    return success(await listAdmin(tx, page));
  });
}
export async function adminExercise(
  db: Database,
  actor: Actor | null,
  id: string,
) {
  return authorized(db, actor, "exercises.read", async (tx) => {
    if (!z.uuid().safeParse(id).success) return failure("NOT_FOUND");
    const row = await getAdminExercise(tx, id);
    return row ? success(row) : failure("NOT_FOUND");
  });
}
export async function publicTaxonomy(db: Database, locale: Locale) {
  try {
    return success(await taxonomy(db, locale));
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}
export async function publicExercises(
  db: Database,
  locale: Locale,
  raw: unknown,
) {
  const parsed = searchSchema.safeParse(raw);
  if (!parsed.success) return failure("VALIDATION_FAILED");
  try {
    return success(
      await db.transaction((tx) => listPublic(tx, locale, parsed.data), {
        isolationLevel: "repeatable read",
        accessMode: "read only",
      }),
    );
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}
export async function publicExercise(
  db: Database,
  locale: Locale,
  slug: string,
) {
  if (!codeSchema.safeParse(slug).success) return failure("NOT_FOUND");
  try {
    const item = await db.transaction((tx) => detailPublic(tx, locale, slug), {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    });
    return item ? success(item) : failure("NOT_FOUND");
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}

export async function importCandidates(
  db: Database,
  actor: Actor | null,
  raw: unknown,
  dryRun = true,
) {
  return authorized(db, actor, "exercises.write", async (tx, current) => {
    const parsed = z.array(exerciseInputSchema).min(1).max(100).safeParse(raw);
    if (!parsed.success) return failure("VALIDATION_FAILED");
    const items = parsed.data;
    for (const values of [
      items.map((i) => i.code),
      items.map((i) => i.slug),
      ...(["az", "en"] as const).map((locale) =>
        items
          .map((i) => i.translations[locale].name.toLocaleLowerCase(locale))
          .filter(Boolean),
      ),
    ]) {
      if (new Set(values).size !== values.length) return failure("CONFLICT");
    }
    await tx.execute(sql`SELECT pg_advisory_xact_lock(1329462609)`);
    const plan: { code: string; outcome: "create" | "existing" }[] = [];
    // Validate the entire batch before the first write. Existing records are never overwritten.
    for (const item of items) {
      if (!(await referencesExist(tx, item)))
        return failure("VALIDATION_FAILED");
      const [existing] = await tx
        .select({ code: exercise.code, slug: exercise.slug })
        .from(exercise)
        .where(
          sql`${exercise.code} = ${item.code} OR ${exercise.slug} = ${item.slug}`,
        );
      if (
        existing &&
        (existing.code !== item.code || existing.slug !== item.slug)
      )
        return failure("CONFLICT");
      plan.push({ code: item.code, outcome: existing ? "existing" : "create" });
    }
    if (!dryRun)
      for (const item of items) {
        if (plan.find((p) => p.code === item.code)?.outcome === "existing")
          continue;
        const input = {
          ...item,
          editorialApproved: false,
          translations: {
            az: { ...item.translations.az, approved: false },
            en: { ...item.translations.en, approved: false },
          },
        };
        const [row] = await tx
          .insert(exercise)
          .values({
            code: input.code,
            ...metadata(input),
            updatedBy: current.userId,
          })
          .returning({ id: exercise.id });
        if (!row) throw new Error("Insert failed");
        await replaceRelationships(tx, row.id, input);
      }
    return success({ dryRun, plan });
  });
}
