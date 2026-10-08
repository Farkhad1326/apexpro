import "server-only";
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/db/schema/identity";
import {
  lateralities,
  mechanics,
  movementPatterns,
  resistanceModes,
  trackingModes,
} from "@/features/exercises/domain/catalog";

export const exerciseStatus = pgEnum("exercise_status", [
  "draft",
  "published",
  "archived",
]);
export const trackingMode = pgEnum("exercise_tracking", trackingModes);
export const resistanceMode = pgEnum("exercise_resistance", resistanceModes);
export const movementPattern = pgEnum("exercise_movement", movementPatterns);
export const exerciseMechanics = pgEnum("exercise_mechanics", mechanics);
export const exerciseLaterality = pgEnum("exercise_laterality", lateralities);
export const muscleRole = pgEnum("exercise_muscle_role", [
  "primary",
  "secondary",
]);
const instant = (name: string) => timestamp(name, { withTimezone: true });
export const exercise = pgTable(
  "exercise",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    slug: text("slug").notNull().unique(),
    status: exerciseStatus("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    tracking: trackingMode("tracking").notNull(),
    resistance: resistanceMode("resistance").notNull(),
    movement: movementPattern("movement").notNull(),
    mechanics: exerciseMechanics("mechanics").notNull(),
    laterality: exerciseLaterality("laterality").notNull(),
    provenance: text("provenance").notNull().default(""),
    sources: text("sources")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    editorialApproved: boolean("editorial_approved").notNull().default(false),
    reviewedBy: uuid("reviewed_by").references(() => user.id, {
      onDelete: "restrict",
    }),
    reviewedAt: instant("reviewed_at"),
    updatedBy: uuid("updated_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    firstPublishedAt: instant("first_published_at"),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check(
      "exercise_code_format",
      sql`${t.code} ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length(${t.code}) <= 80`,
    ),
    check(
      "exercise_slug_format",
      sql`${t.slug} ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length(${t.slug}) <= 80`,
    ),
    check("exercise_version_positive", sql`${t.version} > 0`),
    check(
      "exercise_published_review",
      sql`${t.status} <> 'published' OR (${t.editorialApproved} AND ${t.reviewedBy} IS NOT NULL AND ${t.reviewedAt} IS NOT NULL AND ${t.firstPublishedAt} IS NOT NULL)`,
    ),
    index("exercise_public_tracking_idx").on(t.status, t.tracking, t.id),
    index("exercise_reviewer_idx").on(t.reviewedBy),
    index("exercise_editor_idx").on(t.updatedBy),
  ],
);
export const exerciseTranslation = pgTable(
  "exercise_translation",
  {
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "restrict" }),
    locale: text("locale", { enum: ["az", "en"] }).notNull(),
    name: text("name").notNull().default(""),
    searchName: text("search_name").generatedAlwaysAs(
      sql`lower((CASE WHEN locale = 'az' THEN translate(name, 'Iİ', 'ıi') ELSE name END) COLLATE "pg_c_utf8")`,
    ),
    description: text("description").notNull().default(""),
    instructions: text("instructions")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    cautions: text("cautions").notNull().default(""),
    approved: boolean("approved").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.exerciseId, t.locale] }),
    check("exercise_translation_locale", sql`${t.locale} in ('az','en')`),
    index("exercise_name_search_idx").on(
      t.locale,
      sql`${t.searchName} text_pattern_ops`,
    ),
  ],
);
export const muscle = pgTable("muscle", { code: text("code").primaryKey() });
export const equipment = pgTable("equipment", {
  code: text("code").primaryKey(),
});
export const muscleTranslation = pgTable(
  "muscle_translation",
  {
    code: text("code")
      .notNull()
      .references(() => muscle.code, { onDelete: "restrict" }),
    locale: text("locale", { enum: ["az", "en"] }).notNull(),
    label: text("label").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.code, t.locale] }),
    check("muscle_translation_locale", sql`${t.locale} in ('az','en')`),
  ],
);
export const equipmentTranslation = pgTable(
  "equipment_translation",
  {
    code: text("code")
      .notNull()
      .references(() => equipment.code, { onDelete: "restrict" }),
    locale: text("locale", { enum: ["az", "en"] }).notNull(),
    label: text("label").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.code, t.locale] }),
    check("equipment_translation_locale", sql`${t.locale} in ('az','en')`),
  ],
);
export const exerciseMuscle = pgTable(
  "exercise_muscle",
  {
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "restrict" }),
    muscleCode: text("muscle_code")
      .notNull()
      .references(() => muscle.code, { onDelete: "restrict" }),
    role: muscleRole("role").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.exerciseId, t.muscleCode] }),
    index("exercise_muscle_filter_idx").on(t.muscleCode, t.exerciseId),
  ],
);
export const exerciseEquipment = pgTable(
  "exercise_equipment",
  {
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "restrict" }),
    equipmentCode: text("equipment_code")
      .notNull()
      .references(() => equipment.code, { onDelete: "restrict" }),
    // Zero = optional, positive integers = alternative required configurations.
    configuration: integer("configuration").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.exerciseId, t.configuration, t.equipmentCode] }),
    check(
      "equipment_configuration_range",
      sql`${t.configuration} between 0 and 6`,
    ),
    index("exercise_equipment_filter_idx").on(t.equipmentCode, t.exerciseId),
  ],
);
