import "server-only";
import { z } from "zod";
import type { Database, IdentityTransaction } from "@/db/client";
import type { Actor } from "@/lib/identity";
import { failure, success, type Result } from "@/lib/result";
import { resolveActor } from "@/server/auth/actor";
import { lockIdentity } from "@/server/identity/repository";
import {
  measurementSchema,
  profileSchema,
  targetSchema,
} from "@/features/profile/domain/contracts";
import {
  equipmentExist,
  equipmentOptions,
  readHistory,
  readObservation,
  readProfile,
  removeObservation,
  writeObservation,
  writeProfile,
} from "@/features/profile/server/repository";
import type { Locale } from "@/i18n/locales";

/** Revalidate every private read and mutation under the existing identity lock.
 * No staff permission or MFA elevation is needed or confers access to other owners. */
async function owned<T>(
  db: Database,
  reference: Actor | null,
  work: (tx: IdentityTransaction, owner: string) => Promise<Result<T>>,
): Promise<Result<T>> {
  if (!reference) return failure("UNAUTHENTICATED");
  try {
    return await db.transaction(async (tx) => {
      await lockIdentity(tx, reference.userId);
      const current = await resolveActor(tx, async () => reference);
      return current ? work(tx, current.userId) : failure("UNAUTHENTICATED");
    });
  } catch {
    return failure("DEPENDENCY_UNAVAILABLE");
  }
}
function invalid(error: z.ZodError) {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues)
    fields[String(issue.path[0] ?? "form")] = ["invalid"];
  return failure("VALIDATION_FAILED", { fieldErrors: fields });
}
export async function getProfile(
  db: Database,
  actor: Actor | null,
  locale: Locale,
) {
  return owned(db, actor, async (tx, owner) =>
    success({
      profile: await readProfile(tx, owner),
      equipment: await equipmentOptions(tx, locale),
    }),
  );
}
export async function saveProfile(
  db: Database,
  actor: Actor | null,
  version: unknown,
  raw: unknown,
) {
  return owned(db, actor, async (tx, owner) => {
    const parsed = profileSchema.safeParse(raw);
    if (!parsed.success) return invalid(parsed.error);
    const ref = z.number().int().min(0).safeParse(version);
    if (!ref.success) return failure("VALIDATION_FAILED");
    if (!(await equipmentExist(tx, parsed.data.equipment)))
      return failure("VALIDATION_FAILED", {
        fieldErrors: { equipment: ["invalid"] },
      });
    const result = await writeProfile(tx, owner, ref.data, parsed.data);
    return result ? success(result) : failure("CONFLICT");
  });
}
export async function getHistory(
  db: Database,
  actor: Actor | null,
  page: unknown = 1,
) {
  return owned(db, actor, async (tx, owner) => {
    const parsed = z.number().int().min(1).max(10000).safeParse(page);
    return parsed.success
      ? success(await readHistory(tx, owner, parsed.data))
      : failure("VALIDATION_FAILED");
  });
}
export async function getObservation(
  db: Database,
  actor: Actor | null,
  id: unknown,
) {
  return owned(db, actor, async (tx, owner) => {
    const parsed = z.uuid().safeParse(id);
    if (!parsed.success) return failure("NOT_FOUND");
    const row = await readObservation(tx, owner, parsed.data);
    return row ? success(row) : failure("NOT_FOUND");
  });
}
export async function saveObservation(
  db: Database,
  actor: Actor | null,
  raw: unknown,
  target: unknown = null,
) {
  return owned(db, actor, async (tx, owner) => {
    const input = measurementSchema.safeParse(raw);
    if (!input.success) return invalid(input.error);
    const ref = target === null ? null : targetSchema.safeParse(target);
    if (ref && !ref.success) return failure("VALIDATION_FAILED");
    const existing = ref?.success
      ? await readObservation(tx, owner, ref.data.id)
      : null;
    if (ref && !existing) return failure("NOT_FOUND");
    if (ref?.success && existing?.version !== ref.data.version)
      return failure("CONFLICT");
    const row = await writeObservation(
      tx,
      owner,
      input.data,
      ref?.success ? ref.data : undefined,
    );
    return row ? success(row) : failure("CONFLICT");
  });
}
export async function deleteObservation(
  db: Database,
  actor: Actor | null,
  target: unknown,
) {
  return owned(db, actor, async (tx, owner) => {
    const ref = targetSchema.safeParse(target);
    if (!ref.success) return failure("VALIDATION_FAILED");
    const existing = await readObservation(tx, owner, ref.data.id);
    if (!existing) return failure("NOT_FOUND");
    if (existing.version !== ref.data.version) return failure("CONFLICT");
    return (await removeObservation(tx, owner, ref.data))
      ? success({ id: ref.data.id })
      : failure("CONFLICT");
  });
}
