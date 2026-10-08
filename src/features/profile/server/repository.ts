import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { IdentityDatabase } from "@/db/client";
import {
  availableEquipment,
  fitnessProfile,
  observation,
} from "@/db/schema/profile";
import { equipment, equipmentTranslation } from "@/db/schema/exercises";
import {
  canonicalUnit,
  toCanonical,
  type MeasurementInput,
  type Observation,
  type ProfileInput,
} from "@/features/profile/domain/contracts";
import type { Locale } from "@/i18n/locales";

export async function readProfile(db: IdentityDatabase, owner: string) {
  const [row] = await db
    .select()
    .from(fitnessProfile)
    .where(eq(fitnessProfile.userId, owner));
  if (!row) return null;
  const items = await db
    .select({ code: availableEquipment.equipmentCode })
    .from(availableEquipment)
    .where(eq(availableEquipment.userId, owner))
    .orderBy(asc(availableEquipment.equipmentCode));
  return {
    objective: row.objective,
    experience: row.experience,
    weeklyFrequency: row.weeklyFrequency,
    sessionMinutes: row.sessionMinutes,
    environment: row.environment,
    units: row.units,
    version: row.version,
    equipment: items.map((item) => item.code),
  };
}
export async function equipmentOptions(db: IdentityDatabase, locale: Locale) {
  return db
    .select({
      code: equipmentTranslation.code,
      label: equipmentTranslation.label,
    })
    .from(equipmentTranslation)
    .where(eq(equipmentTranslation.locale, locale))
    .orderBy(asc(equipmentTranslation.code));
}
export async function equipmentExist(db: IdentityDatabase, codes: string[]) {
  return (
    !codes.length ||
    (
      await db
        .select({ code: equipment.code })
        .from(equipment)
        .where(inArray(equipment.code, codes))
    ).length === codes.length
  );
}
export async function writeProfile(
  db: IdentityDatabase,
  owner: string,
  version: number,
  input: ProfileInput,
) {
  const { equipment: codes, ...fields } = input;
  const rows =
    version === 0
      ? await db
          .insert(fitnessProfile)
          .values({ userId: owner, ...fields })
          .onConflictDoNothing()
          .returning({ version: fitnessProfile.version })
      : await db
          .update(fitnessProfile)
          .set({ ...fields, version: version + 1, updatedAt: new Date() })
          .where(
            and(
              eq(fitnessProfile.userId, owner),
              eq(fitnessProfile.version, version),
            ),
          )
          .returning({ version: fitnessProfile.version });
  if (!rows.length) return null;
  await db
    .delete(availableEquipment)
    .where(eq(availableEquipment.userId, owner));
  if (codes.length)
    await db
      .insert(availableEquipment)
      .values(codes.map((code) => ({ userId: owner, equipmentCode: code })));
  return { version: rows[0]!.version };
}
function dto(row: typeof observation.$inferSelect): Observation {
  return {
    id: row.id,
    type: row.type,
    value: row.value,
    unit: row.unit,
    method: row.method,
    version: row.version,
    observedAt: row.observedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
export const historyPageSize = 20;
export async function readHistory(
  db: IdentityDatabase,
  owner: string,
  page: number,
) {
  const rows = await db
    .select()
    .from(observation)
    .where(eq(observation.userId, owner))
    .orderBy(desc(observation.observedAt), desc(observation.id))
    .limit(historyPageSize + 1)
    .offset((page - 1) * historyPageSize);
  return {
    items: rows.slice(0, historyPageSize).map(dto),
    hasNext: rows.length > historyPageSize,
  };
}
export async function readObservation(
  db: IdentityDatabase,
  owner: string,
  id: string,
) {
  const [row] = await db
    .select()
    .from(observation)
    .where(and(eq(observation.userId, owner), eq(observation.id, id)));
  return row ? dto(row) : null;
}
export async function writeObservation(
  db: IdentityDatabase,
  owner: string,
  input: MeasurementInput,
  target?: { id: string; version: number },
) {
  const fields = {
    type: input.type,
    value: toCanonical(input.value, input.unit),
    unit: canonicalUnit(input.type),
    method: input.method,
    observedAt: new Date(input.observedAt),
    updatedAt: sql`clock_timestamp()`,
  };
  const rows = target
    ? await db
        .update(observation)
        .set({ ...fields, version: target.version + 1 })
        .where(
          and(
            eq(observation.userId, owner),
            eq(observation.id, target.id),
            eq(observation.version, target.version),
          ),
        )
        .returning()
    : await db
        .insert(observation)
        .values({
          userId: owner,
          ...fields,
          createdAt: sql`statement_timestamp()`,
        })
        .returning();
  return rows[0] ? dto(rows[0]) : null;
}
export async function removeObservation(
  db: IdentityDatabase,
  owner: string,
  target: { id: string; version: number },
) {
  return (
    (
      await db
        .delete(observation)
        .where(
          and(
            eq(observation.userId, owner),
            eq(observation.id, target.id),
            eq(observation.version, target.version),
          ),
        )
        .returning({ id: observation.id })
    ).length > 0
  );
}
