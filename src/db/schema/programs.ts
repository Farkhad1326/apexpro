import "server-only";
import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  doublePrecision,
  check,
  index,
  unique,
  primaryKey,
  foreignKey,
  boolean,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { user } from "@/db/schema/identity";
import { exercise, trackingMode } from "@/db/schema/exercises";
import type { Plan } from "@/features/programs/domain/contracts";

export const trainingProgram = pgTable(
  "training_program",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind", { enum: ["personal", "template"] }).notNull(),
    ownerId: uuid("owner_id").references(() => user.id, {
      onDelete: "restrict",
    }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    slug: text("slug").unique(),
    status: text("status", {
      enum: ["draft", "active", "published", "archived"],
    })
      .notNull()
      .default("draft"),
    version: integer("version").notNull().default(1),
    sourceRevisionId: uuid("source_revision_id").references(
      (): AnyPgColumn => programRevision.id,
      { onDelete: "restrict" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "program_identity",
      sql`(${t.kind} = 'personal' AND ${t.ownerId} IS NOT NULL AND ${t.slug} IS NULL AND ${t.status} IN ('draft','active','archived')) OR (${t.kind} = 'template' AND ${t.ownerId} IS NULL AND ${t.sourceRevisionId} IS NULL AND ${t.slug} ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length(${t.slug}) <= 80 AND ${t.status} IN ('draft','published','archived'))`,
    ),
    check("program_version", sql`${t.version} > 0`),
    unique("program_owner_identity").on(t.ownerId, t.id),
    index("program_owner_idx").on(t.ownerId, t.updatedAt, t.id),
    index("program_library_idx").on(t.kind, t.status, t.slug),
  ],
);
export const programRevision = pgTable(
  "program_revision",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: uuid("program_id")
      .notNull()
      .references((): typeof trainingProgram.id => trainingProgram.id, {
        onDelete: "restrict",
      }),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    objective: text("objective", {
      enum: ["strength", "hypertrophy", "general_fitness", "endurance"],
    }),
    translations: jsonb("translations").$type<Plan["translations"]>().notNull(),
    provenance: text("provenance").notNull(),
    sealed: boolean("sealed").notNull().default(false),
    reviewedBy: uuid("reviewed_by").references(() => user.id, {
      onDelete: "restrict",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("revision_program_version").on(t.programId, t.version),
    unique("revision_program_identity").on(t.programId, t.id),
    check("revision_version", sql`${t.version} > 0`),
    check("revision_title", sql`length(trim(${t.title})) BETWEEN 1 AND 160`),
    check(
      "revision_objective",
      sql`${t.objective} IS NULL OR ${t.objective} IN ('strength','hypertrophy','general_fitness','endurance')`,
    ),
  ],
);
export const programDay = pgTable(
  "program_day",
  {
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => programRevision.id, { onDelete: "restrict" }),
    id: uuid("id").notNull(),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    nameAz: text("name_az").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.revisionId, t.id] }),
    unique("day_order").on(t.revisionId, t.position),
    check("day_position", sql`${t.position} BETWEEN 0 AND 13`),
    check(
      "day_name",
      sql`length(trim(${t.name})) BETWEEN 1 AND 160 AND length(${t.nameAz}) <= 160`,
    ),
  ],
);
export const plannedExercise = pgTable(
  "planned_exercise",
  {
    revisionId: uuid("revision_id").notNull(),
    dayId: uuid("day_id").notNull(),
    id: uuid("id").notNull(),
    position: integer("position").notNull(),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id, { onDelete: "restrict" }),
    exerciseVersion: integer("exercise_version").notNull(),
    tracking: trackingMode("tracking").notNull(),
    names: jsonb("names").$type<{ az: string; en: string }>().notNull(),
    sets: integer("sets"),
    repsMin: integer("reps_min"),
    repsMax: integer("reps_max"),
    durationSeconds: integer("duration_seconds"),
    distanceMeters: doublePrecision("distance_meters"),
    load: doublePrecision("load"),
    assistance: doublePrecision("assistance"),
    loadUnit: text("load_unit", { enum: ["kg", "lb"] }),
    restSeconds: integer("rest_seconds"),
    targetRir: integer("target_rir"),
  },
  (t) => [
    primaryKey({ columns: [t.revisionId, t.id] }),
    foreignKey({
      columns: [t.revisionId, t.dayId],
      foreignColumns: [programDay.revisionId, programDay.id],
      name: "planned_day_fk",
    }).onDelete("restrict"),
    unique("planned_workout_identity").on(
      t.revisionId,
      t.dayId,
      t.id,
      t.tracking,
      t.sets,
    ),
    unique("planned_order").on(t.revisionId, t.dayId, t.position),
    check(
      "planned_bounds",
      sql`${t.position} BETWEEN 0 AND 49 AND ${t.exerciseVersion} > 0 AND (${t.sets} IS NULL OR ${t.sets} BETWEEN 1 AND 50) AND (${t.repsMin} IS NULL OR ${t.repsMin} BETWEEN 1 AND 1000) AND (${t.repsMax} IS NULL OR ${t.repsMax} BETWEEN 1 AND 1000) AND (${t.durationSeconds} IS NULL OR ${t.durationSeconds} BETWEEN 1 AND 86400) AND (${t.distanceMeters} IS NULL OR ${t.distanceMeters} BETWEEN 0.1 AND 1000000) AND (${t.load} IS NULL OR ${t.load} BETWEEN 0 AND 2000) AND (${t.assistance} IS NULL OR ${t.assistance} BETWEEN 0 AND 2000) AND (${t.restSeconds} IS NULL OR ${t.restSeconds} BETWEEN 0 AND 3600) AND (${t.targetRir} IS NULL OR ${t.targetRir} BETWEEN 0 AND 10)`,
    ),
    check(
      "planned_reps",
      sql`(${t.repsMin} IS NULL AND ${t.repsMax} IS NULL) OR (${t.repsMin} IS NOT NULL AND ${t.repsMax} IS NOT NULL AND ${t.repsMin} <= ${t.repsMax})`,
    ),
    check(
      "planned_load",
      sql`(${t.load} IS NULL AND ${t.assistance} IS NULL AND ${t.loadUnit} IS NULL) OR (${t.loadUnit} IN ('kg','lb') AND ${t.loadUnit} IS NOT NULL AND ((${t.load} IS NOT NULL AND ${t.assistance} IS NULL) OR (${t.load} IS NULL AND ${t.assistance} IS NOT NULL)))`,
    ),
    check(
      "planned_tracking",
      sql`(${t.tracking} IN ('reps','load_reps','assisted_reps') OR (${t.repsMin} IS NULL AND ${t.repsMax} IS NULL AND ${t.targetRir} IS NULL)) AND (${t.tracking} NOT IN ('reps','load_reps','assisted_reps') OR (${t.durationSeconds} IS NULL AND ${t.distanceMeters} IS NULL)) AND (${t.tracking} = 'load_reps' OR ${t.load} IS NULL) AND (${t.tracking} = 'assisted_reps' OR ${t.assistance} IS NULL) AND (${t.tracking} = 'distance_duration' OR ${t.distanceMeters} IS NULL)`,
    ),
  ],
);
export const templatePublication = pgTable(
  "template_publication",
  {
    programId: uuid("program_id").primaryKey(),
    revisionId: uuid("revision_id").notNull(),
    reviewedBy: uuid("reviewed_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    publishedAt: timestamp("published_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("publication_timestamp_finite", sql`isfinite(${t.publishedAt})`),
    foreignKey({
      columns: [t.programId, t.revisionId],
      foreignColumns: [programRevision.programId, programRevision.id],
      name: "publication_revision_fk",
    }).onDelete("restrict"),
  ],
);
