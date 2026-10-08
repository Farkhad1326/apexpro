import "server-only";
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { IdentityDatabase } from "@/db/client";
import {
  exercise,
  exerciseEquipment,
  exerciseMuscle,
  exerciseTranslation,
  equipmentTranslation,
  muscleTranslation,
} from "@/db/schema/exercises";
import {
  pageSize,
  type CatalogSearch,
  type ExerciseInput,
} from "@/features/exercises/domain/catalog";
import type { Locale } from "@/i18n/locales";

export async function taxonomy(db: IdentityDatabase, locale: Locale) {
  const [muscles, equipment] = [
    await db
      .select({ code: muscleTranslation.code, label: muscleTranslation.label })
      .from(muscleTranslation)
      .where(eq(muscleTranslation.locale, locale))
      .orderBy(asc(muscleTranslation.label)),
    await db
      .select({
        code: equipmentTranslation.code,
        label: equipmentTranslation.label,
      })
      .from(equipmentTranslation)
      .where(eq(equipmentTranslation.locale, locale))
      .orderBy(asc(equipmentTranslation.label)),
  ] as const;
  return { muscles, equipment };
}
export async function getAdminExercise(db: IdentityDatabase, id: string) {
  const [row] = await db.select().from(exercise).where(eq(exercise.id, id));
  if (!row) return null;
  const [translations, muscles, equipment] = [
    await db
      .select()
      .from(exerciseTranslation)
      .where(eq(exerciseTranslation.exerciseId, id)),
    await db
      .select()
      .from(exerciseMuscle)
      .where(eq(exerciseMuscle.exerciseId, id))
      .orderBy(asc(exerciseMuscle.muscleCode)),
    await db
      .select()
      .from(exerciseEquipment)
      .where(eq(exerciseEquipment.exerciseId, id))
      .orderBy(
        asc(exerciseEquipment.configuration),
        asc(exerciseEquipment.equipmentCode),
      ),
  ] as const;
  const text = (locale: Locale) => {
    const t = translations.find((t) => t.locale === locale);
    return {
      name: t?.name ?? "",
      description: t?.description ?? "",
      instructions: t?.instructions ?? [],
      cautions: t?.cautions ?? "",
      approved: t?.approved ?? false,
    };
  };
  const input: ExerciseInput = {
    code: row.code,
    slug: row.slug,
    tracking: row.tracking,
    resistance: row.resistance,
    movement: row.movement,
    mechanics: row.mechanics,
    laterality: row.laterality,
    provenance: row.provenance,
    sources: row.sources,
    editorialApproved: row.editorialApproved,
    translations: { az: text("az"), en: text("en") },
    muscles: muscles.map((m) => ({ code: m.muscleCode, role: m.role })),
    equipment: [
      ...new Set(
        equipment
          .filter((e) => e.configuration > 0)
          .map((e) => e.configuration),
      ),
    ].map((n) =>
      equipment
        .filter((e) => e.configuration === n)
        .map((e) => e.equipmentCode),
    ),
    optionalEquipment: equipment
      .filter((e) => e.configuration === 0)
      .map((e) => e.equipmentCode),
  };
  return {
    id: row.id,
    status: row.status,
    version: row.version,
    firstPublishedAt: row.firstPublishedAt,
    reviewedAt: row.reviewedAt,
    reviewedBy: row.reviewedBy,
    updatedBy: row.updatedBy,
    input,
  };
}
export async function replaceRelationships(
  db: IdentityDatabase,
  id: string,
  input: ExerciseInput,
) {
  await db
    .delete(exerciseTranslation)
    .where(eq(exerciseTranslation.exerciseId, id));
  await db.insert(exerciseTranslation).values(
    (["az", "en"] as const).map((locale) => ({
      exerciseId: id,
      locale,
      ...input.translations[locale],
    })),
  );
  await db.delete(exerciseMuscle).where(eq(exerciseMuscle.exerciseId, id));
  if (input.muscles.length)
    await db.insert(exerciseMuscle).values(
      input.muscles.map((m) => ({
        exerciseId: id,
        muscleCode: m.code,
        role: m.role,
      })),
    );
  await db
    .delete(exerciseEquipment)
    .where(eq(exerciseEquipment.exerciseId, id));
  const items = [
    ...input.optionalEquipment.map((code) => ({
      exerciseId: id,
      equipmentCode: code,
      configuration: 0,
    })),
    ...input.equipment.flatMap((items, i) =>
      items.map((code) => ({
        exerciseId: id,
        equipmentCode: code,
        configuration: i + 1,
      })),
    ),
  ];
  if (items.length) await db.insert(exerciseEquipment).values(items);
}
export function metadata(input: ExerciseInput) {
  return {
    slug: input.slug,
    tracking: input.tracking,
    resistance: input.resistance,
    movement: input.movement,
    mechanics: input.mechanics,
    laterality: input.laterality,
    provenance: input.provenance,
    sources: input.sources,
    editorialApproved: input.editorialApproved,
  };
}
export async function listAdmin(db: IdentityDatabase, page: number) {
  const [count] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(exercise);
  const items = await db
    .select({
      id: exercise.id,
      code: exercise.code,
      status: exercise.status,
      version: exercise.version,
    })
    .from(exercise)
    .orderBy(desc(exercise.updatedAt), asc(exercise.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  return { items, total: count?.total ?? 0 };
}
function publicPredicate(locale: Locale, search?: CatalogSearch): SQL {
  const conditions: SQL[] = [
    eq(exercise.status, "published"),
    eq(exercise.editorialApproved, true),
    eq(exerciseTranslation.locale, locale),
    eq(exerciseTranslation.approved, true),
  ];
  if (search?.q) {
    // Literal, case-insensitive prefix search. Wildcards are never user-controlled.
    const prefix = search.q.replace(/[\\%_]/g, "\\$&") + "%";
    conditions.push(
      sql`${exerciseTranslation.searchName} LIKE lower((CASE WHEN ${locale} = 'az' THEN translate(${prefix}, 'Iİ', 'ıi') ELSE ${prefix} END) COLLATE "pg_c_utf8") ESCAPE ${"\\"}`,
    );
  }
  if (search?.tracking) conditions.push(eq(exercise.tracking, search.tracking));
  if (search?.muscle)
    conditions.push(sql`exists (${dbMuscleQuery(search.muscle)})`);
  if (search?.equipment)
    conditions.push(
      sql`exists (SELECT 1 FROM ${exerciseEquipment} WHERE ${exerciseEquipment.exerciseId} = ${exercise.id} AND ${exerciseEquipment.equipmentCode} = ${search.equipment} AND ${exerciseEquipment.configuration} > 0)`,
    );
  return and(...conditions)!;
}
function dbMuscleQuery(code: string) {
  return sql`SELECT 1 FROM ${exerciseMuscle} WHERE ${exerciseMuscle.exerciseId} = ${exercise.id} AND ${exerciseMuscle.muscleCode} = ${code}`;
}
const publicFields = {
  id: exercise.id,
  code: exercise.code,
  slug: exercise.slug,
  tracking: exercise.tracking,
  resistance: exercise.resistance,
  movement: exercise.movement,
  mechanics: exercise.mechanics,
  laterality: exercise.laterality,
  name: exerciseTranslation.name,
  description: exerciseTranslation.description,
};
export async function listPublic(
  db: IdentityDatabase,
  locale: Locale,
  search: CatalogSearch,
) {
  const predicate = publicPredicate(locale, search);
  const [count] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(exercise)
    .innerJoin(
      exerciseTranslation,
      eq(exercise.id, exerciseTranslation.exerciseId),
    )
    .where(predicate);
  const items = await db
    .select(publicFields)
    .from(exercise)
    .innerJoin(
      exerciseTranslation,
      eq(exercise.id, exerciseTranslation.exerciseId),
    )
    .where(predicate)
    .orderBy(asc(exerciseTranslation.name), asc(exercise.id))
    .limit(pageSize)
    .offset((search.page - 1) * pageSize);
  return { items, total: count?.total ?? 0 };
}
export async function detailPublic(
  db: IdentityDatabase,
  locale: Locale,
  slug: string,
) {
  const [item] = await db
    .select({
      ...publicFields,
      instructions: exerciseTranslation.instructions,
      cautions: exerciseTranslation.cautions,
      sources: exercise.sources,
    })
    .from(exercise)
    .innerJoin(
      exerciseTranslation,
      eq(exercise.id, exerciseTranslation.exerciseId),
    )
    .where(and(publicPredicate(locale), eq(exercise.slug, slug)));
  if (!item) return null;
  const [muscles, equipment] = [
    await db
      .select({
        code: exerciseMuscle.muscleCode,
        role: exerciseMuscle.role,
        label: muscleTranslation.label,
      })
      .from(exerciseMuscle)
      .innerJoin(
        muscleTranslation,
        and(
          eq(exerciseMuscle.muscleCode, muscleTranslation.code),
          eq(muscleTranslation.locale, locale),
        ),
      )
      .where(eq(exerciseMuscle.exerciseId, item.id))
      .orderBy(asc(exerciseMuscle.role), asc(muscleTranslation.label)),
    await db
      .select({
        code: exerciseEquipment.equipmentCode,
        configuration: exerciseEquipment.configuration,
        label: equipmentTranslation.label,
      })
      .from(exerciseEquipment)
      .innerJoin(
        equipmentTranslation,
        and(
          eq(exerciseEquipment.equipmentCode, equipmentTranslation.code),
          eq(equipmentTranslation.locale, locale),
        ),
      )
      .where(eq(exerciseEquipment.exerciseId, item.id))
      .orderBy(
        asc(exerciseEquipment.configuration),
        asc(equipmentTranslation.label),
      ),
  ] as const;
  return { ...item, muscles, equipment };
}
export async function referencesExist(
  db: IdentityDatabase,
  input: ExerciseInput,
) {
  const m = input.muscles.map((m) => m.code);
  const e = [
    ...new Set([...input.optionalEquipment, ...input.equipment.flat()]),
  ];
  // Both locale labels are required for any referenced taxonomy.
  const [ms, es] = [
    m.length
      ? await db
          .select()
          .from(muscleTranslation)
          .where(inArray(muscleTranslation.code, m))
      : [],
    e.length
      ? await db
          .select()
          .from(equipmentTranslation)
          .where(inArray(equipmentTranslation.code, e))
      : [],
  ] as const;
  return ms.length === m.length * 2 && es.length === e.length * 2;
}
