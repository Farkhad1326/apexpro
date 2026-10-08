import "server-only";
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/db/schema/identity";
import { equipment } from "@/db/schema/exercises";
import {
  objectives,
  experiences,
  environments,
  measurementTypes,
  methods,
} from "@/features/profile/domain/contracts";
const instant = (name: string) => timestamp(name, { withTimezone: true });
export const profileObjective = pgEnum("profile_objective", objectives);
export const profileExperience = pgEnum("profile_experience", experiences);
export const profileEnvironment = pgEnum("profile_environment", environments);
export const observationType = pgEnum("observation_type", measurementTypes);
export const observationMethod = pgEnum("observation_method", methods);
export const fitnessProfile = pgTable(
  "fitness_profile",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    objective: profileObjective("objective"),
    experience: profileExperience("experience"),
    weeklyFrequency: integer("weekly_frequency"),
    sessionMinutes: integer("session_minutes"),
    environment: profileEnvironment("environment"),
    units: text("units", { enum: ["metric", "imperial"] })
      .notNull()
      .default("metric"),
    version: integer("version").notNull().default(1),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check("profile_frequency", sql`${t.weeklyFrequency} BETWEEN 1 AND 7`),
    check("profile_duration", sql`${t.sessionMinutes} BETWEEN 10 AND 240`),
    check("profile_units", sql`${t.units} IN ('metric','imperial')`),
    check("profile_version", sql`${t.version} > 0`),
  ],
);
export const availableEquipment = pgTable(
  "profile_equipment",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => fitnessProfile.userId, { onDelete: "cascade" }),
    equipmentCode: text("equipment_code")
      .notNull()
      .references(() => equipment.code, { onDelete: "restrict" }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.equipmentCode] }),
    index("profile_equipment_code_idx").on(t.equipmentCode),
  ],
);
export const observation = pgTable(
  "anthropometric_observation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: observationType("type").notNull(),
    // Unconstrained numeric plus a scale CHECK rejects excess precision instead
    // of PostgreSQL silently rounding input through a numeric(p,s) typmod.
    value: numeric("value").notNull(),
    unit: text("unit").notNull(),
    method: observationMethod("method").notNull().default("unspecified"),
    observedAt: instant("observed_at").notNull(),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
    version: integer("version").notNull().default(1),
  },
  (t) => [
    check("observation_version", sql`${t.version} > 0`),
    check(
      "observation_metadata",
      sql`isfinite(${t.createdAt}) AND isfinite(${t.updatedAt}) AND ${t.createdAt} <= ${t.updatedAt}`,
    ),
    check("observation_precision", sql`scale(${t.value}) BETWEEN 0 AND 6`),
    check(
      "observation_time",
      sql`isfinite(${t.observedAt}) AND ${t.observedAt} >= '1900-01-01T00:00:00Z'::timestamptz AND ${t.observedAt} <= ${t.updatedAt}`,
    ),
    check(
      "observation_method_type",
      sql`${t.type} = 'body_fat' OR ${t.method} = 'unspecified'`,
    ),
    check(
      "observation_value_unit",
      sql`(${t.type} = 'weight' AND ${t.unit} = 'kg' AND ${t.value} BETWEEN 1 AND 700) OR (${t.type} = 'height' AND ${t.unit} = 'cm' AND ${t.value} BETWEEN 30 AND 280) OR (${t.type} IN ('waist','chest','hip') AND ${t.unit} = 'cm' AND ${t.value} BETWEEN 10 AND 350) OR (${t.type} = 'upper_arm' AND ${t.unit} = 'cm' AND ${t.value} BETWEEN 5 AND 150) OR (${t.type} = 'thigh' AND ${t.unit} = 'cm' AND ${t.value} BETWEEN 5 AND 200) OR (${t.type} = 'body_fat' AND ${t.unit} = '%' AND ${t.value} BETWEEN 1 AND 75)`,
    ),
    index("observation_owner_date_idx").on(
      t.userId,
      t.observedAt.desc(),
      t.id.desc(),
    ),
  ],
);
