import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Database, IdentityTransaction } from "@/db/client";
import { trainingProgram, templatePublication } from "@/db/schema/programs";
import { exercise } from "@/db/schema/exercises";
import type { Actor } from "@/lib/identity";
import { requirePermission } from "@/lib/authorization";
import { failure, success, type Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { lockIdentity } from "@/server/identity/repository";
import { codeSchema } from "@/features/exercises/domain/catalog";
import {
  complete,
  compatible,
  independentCopy,
  planInput,
  planSchema,
  publicationIssues,
  searchSchema,
  targetSchema,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
import {
  currentRevision,
  hydrate,
  library,
  listPrograms,
  readRevision,
  writeRevision,
} from "@/features/programs/server/repository";
import type { Locale } from "@/i18n/locales";

async function authorized<T>(
  db: Database,
  reference: Actor | null,
  editorial: boolean,
  work: (tx: IdentityTransaction, actor: Actor) => Promise<Result<T>>,
): Promise<Result<T>> {
  if (!reference) return failure("UNAUTHENTICATED");
  try {
    return await db.transaction(async (tx) => {
      await lockIdentity(tx, reference.userId);
      const actor = await resolveActor(tx, async () => reference);
      if (!actor) return failure("UNAUTHENTICATED");
      if (editorial && !requirePermission(actor, "programs.write").ok)
        return failure("FORBIDDEN");
      return work(tx, actor);
    });
  } catch (error) {
    const code = (e: unknown): string | undefined =>
      e && typeof e === "object"
        ? "code" in e && typeof e.code === "string"
          ? e.code
          : "cause" in e
            ? code(e.cause)
            : undefined
        : undefined;
    const pg = code(error);
    return failure(
      ["23505", "40001", "40P01", "55P03"].includes(pg ?? "")
        ? "CONFLICT"
        : ["23503", "23514"].includes(pg ?? "")
          ? "VALIDATION_FAILED"
          : "DEPENDENCY_UNAVAILABLE",
    );
  }
}
function scope(actor: Actor, editorial: boolean, id: string) {
  return and(
    eq(trainingProgram.id, id),
    eq(trainingProgram.kind, editorial ? "template" : "personal"),
    editorial ? undefined : eq(trainingProgram.ownerId, actor.userId),
  );
}
export async function programs(
  db: Database,
  actor: Actor | null,
  editorial = false,
  page = 1,
) {
  return authorized(db, actor, editorial, async (tx, current) => {
    if (!z.number().int().min(1).max(10000).safeParse(page).success)
      return failure("VALIDATION_FAILED");
    return success(
      await listPrograms(tx, editorial ? null : current.userId, page),
    );
  });
}
export async function program(
  db: Database,
  actor: Actor | null,
  id: string,
  editorial = false,
) {
  return authorized(db, actor, editorial, async (tx, current) => {
    if (!z.uuid().safeParse(id).success) return failure("NOT_FOUND");
    const [row] = await tx
      .select()
      .from(trainingProgram)
      .where(scope(current, editorial, id));
    if (!row) return failure("NOT_FOUND");
    const revision = await currentRevision(tx, row);
    if (!revision?.plan) return failure("NOT_FOUND");
    const [publication] = await tx
      .select({ revisionId: templatePublication.revisionId })
      .from(templatePublication)
      .where(eq(templatePublication.programId, id));
    return success({
      id: row.id,
      version: row.version,
      status: row.status,
      slug: row.slug,
      sourceRevisionId: row.sourceRevisionId,
      publishedRevisionId: publication?.revisionId ?? null,
      plan: revision.plan,
    });
  });
}
export async function saveProgram(
  db: Database,
  actor: Actor | null,
  target: unknown,
  raw: unknown,
  editorial = false,
  slug: unknown = null,
) {
  return authorized(db, actor, editorial, async (tx, current) => {
    const parsed = planSchema.safeParse(raw);
    const ref = target === null ? null : targetSchema.safeParse(target);
    if (!parsed.success || (ref && !ref.success))
      return failure("VALIDATION_FAILED");
    const id = ref?.success ? ref.data.id : randomUUID();
    const [existing] = ref
      ? await tx
          .select()
          .from(trainingProgram)
          .where(scope(current, editorial, id))
          .for("update")
      : [];
    if (ref && !existing) return failure("NOT_FOUND");
    if (ref?.success && existing?.version !== ref.data.version)
      return failure("CONFLICT");
    if (existing?.status === "archived") return failure("CONFLICT");
    const old = existing ? await currentRevision(tx, existing) : null;
    const plan = await hydrate(tx, parsed.data, old?.plan ?? undefined);
    if (!plan) return failure("VALIDATION_FAILED");
    // Explicitly saving edits to an active program returns it to draft.
    const version = existing ? existing.version + 1 : 1;
    if (!existing) {
      if (editorial && !codeSchema.safeParse(slug).success)
        return failure("VALIDATION_FAILED");
      if (editorial) {
        const [duplicate] = await tx
          .select({ id: trainingProgram.id })
          .from(trainingProgram)
          .where(eq(trainingProgram.slug, String(slug)));
        if (duplicate)
          return failure("CONFLICT", {
            fieldErrors: { slugTaken: ["duplicate"] },
          });
      }
      await tx.insert(trainingProgram).values({
        id,
        kind: editorial ? "template" : "personal",
        ownerId: editorial ? null : current.userId,
        authorId: current.userId,
        slug: editorial ? String(slug) : null,
      });
    } else
      await tx
        .update(trainingProgram)
        .set({
          version,
          updatedAt: new Date(),
          status: editorial ? existing.status : "draft",
        })
        .where(scope(current, editorial, id));
    await writeRevision(tx, id, version, current.userId, plan);
    return success({ id, version });
  });
}
export async function transitionProgram(
  db: Database,
  actor: Actor | null,
  target: unknown,
  operation: "activate" | "archive" | "validate" | "publish",
  editorial = false,
) {
  return authorized<{ id: string; version: number; issues?: string[] }>(
    db,
    actor,
    editorial,
    async (tx, current) => {
      const ref = targetSchema.safeParse(target);
      if (
        !ref.success ||
        (editorial
          ? !["validate", "publish", "archive"].includes(operation)
          : !["activate", "archive"].includes(operation))
      )
        return failure("VALIDATION_FAILED");
      const [row] = await tx
        .select()
        .from(trainingProgram)
        .where(scope(current, editorial, ref.data.id))
        .for("update");
      if (!row) return failure("NOT_FOUND");
      if (row.version !== ref.data.version) return failure("CONFLICT");
      const revision = await currentRevision(tx, row);
      if (!revision?.plan) return failure("NOT_FOUND");
      if (
        operation === "activate" &&
        revision.plan.days.some((day) =>
          day.exercises.some((entry) => {
            const snapshot = revision.plan!.snapshots[entry.id];
            return (
              !snapshot || !compatible(entry.prescription, snapshot.tracking)
            );
          }),
        )
      )
        return failure("VALIDATION_FAILED", {
          fieldErrors: { incompatible: ["invalid"] },
        });
      const plan = await hydrate(
        tx,
        planSchema.parse(planInput(revision.plan)),
        revision.plan,
      );
      if (!plan) return failure("VALIDATION_FAILED");
      const issues = publicationIssues(plan);
      // A staff reviewer must review the current catalog measurement contract.
      const ids = [
        ...new Set(Object.values(plan.snapshots).map((s) => s.exerciseId)),
      ];
      const catalog = ids.length
        ? await tx
            .select({ id: exercise.id, version: exercise.version })
            .from(exercise)
            .where(inArray(exercise.id, ids))
        : [];
      if (
        Object.values(plan.snapshots).some(
          (s) =>
            !catalog.some(
              (e) => e.id === s.exerciseId && e.version === s.version,
            ),
        )
      )
        issues.push("catalogChanged");
      if (operation === "validate")
        return success({ id: row.id, version: row.version, issues });
      if (
        operation === "publish" &&
        (row.status === "archived" || issues.length)
      )
        return failure("VALIDATION_FAILED", {
          fieldErrors: Object.fromEntries(issues.map((i) => [i, ["invalid"]])),
        });
      if (operation === "activate") {
        const reason =
          row.status !== "draft"
            ? "invalidState"
            : !plan.days.length
              ? "noDays"
              : plan.days.some((day) => !day.exercises.length)
                ? "emptyDay"
                : plan.days.some((day) =>
                      day.exercises.some(
                        (entry) => !plan.availability[entry.id],
                      ),
                    )
                  ? "unavailable"
                  : plan.days.some((day) =>
                        day.exercises.some(
                          (entry) =>
                            !complete(
                              entry.prescription,
                              plan.snapshots[entry.id]!.tracking,
                            ),
                        ),
                      )
                    ? "incompleteTargets"
                    : null;
        if (reason)
          return failure("VALIDATION_FAILED", {
            fieldErrors: { [reason]: ["invalid"] },
          });
      }
      if (row.status === "archived") return failure("CONFLICT");
      const version = row.version + 1;
      const newRevision = await writeRevision(
        tx,
        row.id,
        version,
        current.userId,
        plan,
        operation === "publish",
      );
      if (operation === "publish")
        await tx
          .insert(templatePublication)
          .values({
            programId: row.id,
            revisionId: newRevision,
            reviewedBy: current.userId,
          })
          .onConflictDoUpdate({
            target: templatePublication.programId,
            set: {
              revisionId: newRevision,
              reviewedBy: current.userId,
              publishedAt: new Date(),
            },
          });
      // Archival retains the publication record and immutable revision for provenance.
      await tx
        .update(trainingProgram)
        .set({
          version,
          status:
            operation === "activate"
              ? "active"
              : operation === "publish"
                ? "published"
                : "archived",
          updatedAt: new Date(),
        })
        .where(scope(current, editorial, row.id));
      return success({ id: row.id, version });
    },
  );
}
export async function copyProgram(
  db: Database,
  actor: Actor | null,
  target: unknown,
  adopt = false,
) {
  return authorized(db, actor, false, async (tx, current) => {
    const ref = targetSchema.safeParse(target);
    if (!ref.success) return failure("VALIDATION_FAILED");
    const [row] = await tx
      .select()
      .from(trainingProgram)
      .where(
        adopt
          ? and(
              eq(trainingProgram.id, ref.data.id),
              eq(trainingProgram.kind, "template"),
              eq(trainingProgram.status, "published"),
            )
          : scope(current, false, ref.data.id),
      )
      .for("share");
    if (!row) return failure("NOT_FOUND");
    let plan: StoredPlan | null;
    let sourceRevisionId = row.sourceRevisionId;
    if (adopt) {
      const [pub] = await tx
        .select()
        .from(templatePublication)
        .where(eq(templatePublication.programId, row.id));
      if (!pub) return failure("NOT_FOUND");
      plan = await readRevision(tx, pub.revisionId);
      sourceRevisionId = pub.revisionId;
      // Target version is the displayed published revision's version, not the editorial draft.
      const { programRevision } = await import("@/db/schema/programs");
      const [revision] = await tx
        .select({ version: programRevision.version })
        .from(programRevision)
        .where(eq(programRevision.id, pub.revisionId));
      if (revision?.version !== ref.data.version) return failure("CONFLICT");
    } else {
      if (row.version !== ref.data.version) return failure("CONFLICT");
      plan = (await currentRevision(tx, row))?.plan ?? null;
    }
    if (!plan) return failure("NOT_FOUND");
    plan = await hydrate(tx, planSchema.parse(planInput(plan)), plan);
    if (!plan || (adopt && Object.values(plan.availability).some((a) => !a)))
      return failure("VALIDATION_FAILED");
    const copy = independentCopy(plan, randomUUID);
    const id = randomUUID();
    await tx.insert(trainingProgram).values({
      id,
      kind: "personal",
      ownerId: current.userId,
      authorId: row.authorId,
      sourceRevisionId,
    });
    await writeRevision(tx, id, 1, current.userId, copy);
    return success({ id, version: 1 });
  });
}
export async function publicPrograms(
  db: Database,
  locale: Locale,
  raw: unknown,
) {
  const query = searchSchema.safeParse(raw);
  if (!query.success) return failure("VALIDATION_FAILED");
  try {
    return success(
      await db.transaction((tx) => library(tx, locale, query.data), {
        isolationLevel: "repeatable read",
        accessMode: "read only",
      }),
    );
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}
export async function publicProgram(db: Database, slug: string) {
  if (!codeSchema.safeParse(slug).success) return failure("NOT_FOUND");
  try {
    return await db.transaction(
      async (tx) => {
        const { programRevision } = await import("@/db/schema/programs");
        const [row] = await tx
          .select({
            id: trainingProgram.id,
            revisionId: templatePublication.revisionId,
            version: programRevision.version,
            reviewedBy: templatePublication.reviewedBy,
            publishedAt: templatePublication.publishedAt,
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
              eq(trainingProgram.slug, slug),
              eq(trainingProgram.kind, "template"),
              eq(trainingProgram.status, "published"),
            ),
          );
        if (!row) return failure("NOT_FOUND");
        const plan = await readRevision(tx, row.revisionId);
        return plan
          ? success({
              ...row,
              publishedAt: row.publishedAt.toISOString(),
              plan,
            })
          : failure("NOT_FOUND");
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}
