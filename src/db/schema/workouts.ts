import "server-only";
import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  bigint,
  integer,
  text,
  boolean,
  timestamp,
  numeric,
  primaryKey,
  unique,
  check,
  index,
  uniqueIndex,
  foreignKey,
} from "drizzle-orm/pg-core";
import { user } from "@/db/schema/identity";
import { trackingMode } from "@/db/schema/exercises";
import {
  trainingProgram,
  programRevision,
  programDay,
  plannedExercise,
} from "@/db/schema/programs";

const instant = (name: string) => timestamp(name, { withTimezone: true });
export const workoutOwnerState = pgTable(
  "workout_owner_state",
  {
    ownerId: uuid("owner_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    startGeneration: bigint("start_generation", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
  },
  (t) => [
    check("workout_generation_nonnegative", sql`${t.startGeneration} >= 0`),
  ],
);

export const workoutSession = pgTable(
  "workout_session",
  {
    id: uuid("id").primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => workoutOwnerState.ownerId, { onDelete: "restrict" }),
    programId: uuid("program_id").notNull(),
    revisionId: uuid("revision_id").notNull(),
    dayId: uuid("day_id").notNull(),
    startGeneration: bigint("start_generation", { mode: "bigint" }).notNull(),
    state: text("state", { enum: ["IN_PROGRESS", "COMPLETED", "CANCELLED"] })
      .notNull()
      .default("IN_PROGRESS"),
    version: integer("version").notNull().default(1),
    setsInitialized: boolean("sets_initialized").notNull().default(false),
    startedAt: instant("started_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
    endedAt: instant("ended_at"),
    skippedSetsAcknowledged: boolean("skipped_sets_acknowledged")
      .notNull()
      .default(false),
  },
  (t) => [
    unique("workout_owner_identity").on(t.ownerId, t.id),
    unique("workout_source_identity").on(
      t.ownerId,
      t.id,
      t.revisionId,
      t.dayId,
    ),
    foreignKey({
      name: "workout_program_owner_fk",
      columns: [t.ownerId, t.programId],
      foreignColumns: [trainingProgram.ownerId, trainingProgram.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "workout_program_revision_fk",
      columns: [t.programId, t.revisionId],
      foreignColumns: [programRevision.programId, programRevision.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "workout_revision_day_fk",
      columns: [t.revisionId, t.dayId],
      foreignColumns: [programDay.revisionId, programDay.id],
    }).onDelete("restrict"),
    check(
      "workout_state",
      sql`${t.state} IN ('IN_PROGRESS','COMPLETED','CANCELLED')`,
    ),
    check("workout_version", sql`${t.version} > 0`),
    check(
      "workout_start_generation",
      sql`${t.startGeneration} BETWEEN 0 AND 9223372036854775806`,
    ),
    check(
      "workout_times",
      sql`isfinite(${t.startedAt}) AND isfinite(${t.updatedAt}) AND ${t.startedAt} <= ${t.updatedAt} AND (( ${t.state} = 'IN_PROGRESS' AND ${t.endedAt} IS NULL AND NOT ${t.skippedSetsAcknowledged}) OR (${t.state} IN ('COMPLETED','CANCELLED') AND ${t.endedAt} IS NOT NULL AND isfinite(${t.endedAt}) AND ${t.startedAt} <= ${t.endedAt} AND ${t.endedAt} <= ${t.updatedAt} AND (${t.state} <> 'CANCELLED' OR NOT ${t.skippedSetsAcknowledged})))`,
    ),
    uniqueIndex("workout_one_unfinished")
      .on(t.ownerId)
      .where(sql`${t.state} = 'IN_PROGRESS'`),
    index("workout_owner_history_idx").on(
      t.ownerId,
      t.startedAt.desc(),
      t.id.desc(),
    ),
    index("workout_program_revision_idx").on(t.programId, t.revisionId),
    index("workout_revision_day_idx").on(t.revisionId, t.dayId),
  ],
);

export const workoutSessionSet = pgTable(
  "workout_session_set",
  {
    ownerId: uuid("owner_id").notNull(),
    sessionId: uuid("session_id").notNull(),
    revisionId: uuid("revision_id").notNull(),
    dayId: uuid("day_id").notNull(),
    plannedEntryId: uuid("planned_entry_id").notNull(),
    setOrdinal: integer("set_ordinal").notNull(),
    tracking: trackingMode("tracking").notNull(),
    plannedSetCount: integer("planned_set_count").notNull(),
    status: text("status", { enum: ["PENDING", "COMPLETED", "SKIPPED"] })
      .notNull()
      .default("PENDING"),
    reps: integer("reps"),
    load: numeric("load"),
    assistance: numeric("assistance"),
    loadUnit: text("load_unit", { enum: ["kg", "lb"] }),
    durationSeconds: integer("duration_seconds"),
    distanceMeters: numeric("distance_meters"),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.plannedEntryId, t.setOrdinal] }),
    foreignKey({
      name: "workout_set_parent_fk",
      columns: [t.ownerId, t.sessionId, t.revisionId, t.dayId],
      foreignColumns: [
        workoutSession.ownerId,
        workoutSession.id,
        workoutSession.revisionId,
        workoutSession.dayId,
      ],
    }).onDelete("cascade"),
    foreignKey({
      name: "workout_set_prescription_fk",
      columns: [
        t.revisionId,
        t.dayId,
        t.plannedEntryId,
        t.tracking,
        t.plannedSetCount,
      ],
      foreignColumns: [
        plannedExercise.revisionId,
        plannedExercise.dayId,
        plannedExercise.id,
        plannedExercise.tracking,
        plannedExercise.sets,
      ],
    }).onDelete("restrict"),
    check(
      "workout_set_ordinal",
      sql`${t.plannedSetCount} BETWEEN 1 AND 50 AND ${t.setOrdinal} BETWEEN 1 AND ${t.plannedSetCount}`,
    ),
    check("workout_set_time", sql`isfinite(${t.updatedAt})`),
    check(
      "workout_observation_bounds",
      sql`(${t.reps} IS NULL OR ${t.reps} BETWEEN 0 AND 1000) AND (${t.durationSeconds} IS NULL OR ${t.durationSeconds} BETWEEN 1 AND 86400) AND (${t.load} IS NULL OR (${t.load} BETWEEN 0 AND 2000 AND scale(${t.load}) BETWEEN 0 AND 6 AND ${t.load} NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) AND (${t.assistance} IS NULL OR (${t.assistance} BETWEEN 0 AND 2000 AND scale(${t.assistance}) BETWEEN 0 AND 6 AND ${t.assistance} NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) AND (${t.distanceMeters} IS NULL OR (${t.distanceMeters} BETWEEN 0 AND 1000000 AND scale(${t.distanceMeters}) BETWEEN 0 AND 6 AND ${t.distanceMeters} NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)))`,
    ),
    check(
      "workout_observation_shape",
      sql`(CASE WHEN ${t.status} IN ('PENDING','SKIPPED') THEN ${t.reps} IS NULL AND ${t.load} IS NULL AND ${t.assistance} IS NULL AND ${t.loadUnit} IS NULL AND ${t.durationSeconds} IS NULL AND ${t.distanceMeters} IS NULL WHEN ${t.status} = 'COMPLETED' THEN CASE ${t.tracking} WHEN 'reps' THEN ${t.reps} IS NOT NULL AND ${t.load} IS NULL AND ${t.assistance} IS NULL AND ${t.loadUnit} IS NULL AND ${t.durationSeconds} IS NULL AND ${t.distanceMeters} IS NULL WHEN 'load_reps' THEN ${t.reps} IS NOT NULL AND ${t.load} IS NOT NULL AND ${t.loadUnit} IS NOT NULL AND ${t.loadUnit} IN ('kg','lb') AND ${t.assistance} IS NULL AND ${t.durationSeconds} IS NULL AND ${t.distanceMeters} IS NULL WHEN 'assisted_reps' THEN ${t.reps} IS NOT NULL AND ${t.assistance} IS NOT NULL AND ${t.loadUnit} IS NOT NULL AND ${t.loadUnit} IN ('kg','lb') AND ${t.load} IS NULL AND ${t.durationSeconds} IS NULL AND ${t.distanceMeters} IS NULL WHEN 'duration' THEN ${t.durationSeconds} IS NOT NULL AND ${t.reps} IS NULL AND ${t.load} IS NULL AND ${t.assistance} IS NULL AND ${t.loadUnit} IS NULL AND ${t.distanceMeters} IS NULL WHEN 'distance_duration' THEN ${t.distanceMeters} IS NOT NULL AND ${t.durationSeconds} IS NOT NULL AND ${t.reps} IS NULL AND ${t.load} IS NULL AND ${t.assistance} IS NULL AND ${t.loadUnit} IS NULL ELSE false END ELSE false END) IS TRUE`,
    ),
    index("workout_set_source_idx").on(
      t.revisionId,
      t.dayId,
      t.plannedEntryId,
      t.tracking,
      t.plannedSetCount,
    ),
  ],
);

export const workoutMutationReceipt = pgTable(
  "workout_mutation_receipt",
  {
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull(),
    operation: text("operation").notNull(),
    targetSessionId: uuid("target_session_id").notNull(),
    liveSessionId: uuid("live_session_id"),
    requestDigest: text("request_digest").notNull(),
    outcome: text("outcome").notNull(),
    resultVersion: integer("result_version"),
    resultState: text("result_state"),
    generationAfter: bigint("generation_after", { mode: "bigint" }),
    ticketIssuedAt: instant("ticket_issued_at").notNull(),
    ticketExpiresAt: instant("ticket_expires_at").notNull(),
    createdAt: instant("created_at").notNull().defaultNow(),
    retainUntil: instant("retain_until").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.ownerId, t.requestId] }),
    // PostgreSQL's default MATCH SIMPLE is explicit in the generated SQL verification.
    foreignKey({
      name: "workout_receipt_live_fk",
      columns: [t.ownerId, t.liveSessionId],
      foreignColumns: [workoutSession.ownerId, workoutSession.id],
    }).onDelete("cascade"),
    check(
      "workout_receipt_shape",
      sql`(( ${t.outcome} = 'APPLIED' AND ${t.operation} IN ('START','SAVE','COMPLETE','CANCEL') AND ${t.liveSessionId} IS NOT NULL AND ${t.liveSessionId} = ${t.targetSessionId} AND ${t.resultVersion} IS NOT NULL AND ${t.resultVersion} > 0 AND ${t.resultState} IS NOT NULL AND ${t.resultState} IN ('IN_PROGRESS','COMPLETED','CANCELLED')) OR (${t.outcome} = 'DELETED' AND ${t.operation} = 'DELETE' AND ${t.liveSessionId} IS NULL AND ${t.resultVersion} IS NULL AND ${t.resultState} IS NULL)) IS TRUE`,
    ),
    check(
      "workout_receipt_generation",
      sql`(CASE WHEN ${t.operation} IN ('START','DELETE') THEN ${t.generationAfter} IS NOT NULL AND ${t.generationAfter} > 0 ELSE ${t.generationAfter} IS NULL END) IS TRUE`,
    ),
    check("workout_receipt_digest", sql`${t.requestDigest} ~ '^[a-f0-9]{64}$'`),
    check(
      "workout_receipt_times",
      sql`isfinite(${t.ticketIssuedAt}) AND isfinite(${t.ticketExpiresAt}) AND isfinite(${t.createdAt}) AND isfinite(${t.retainUntil}) AND ${t.ticketIssuedAt} < ${t.ticketExpiresAt} AND ${t.ticketExpiresAt} - ${t.ticketIssuedAt} <= interval '24 hours' AND ${t.retainUntil} >= ${t.ticketExpiresAt} AND ${t.retainUntil} >= ${t.createdAt} AND (${t.outcome} <> 'DELETED' OR ${t.retainUntil} >= ${t.createdAt} + interval '24 hours')`,
    ),
    uniqueIndex("workout_deleted_identity")
      .on(t.ownerId, t.targetSessionId)
      .where(sql`${t.outcome} = 'DELETED'`),
    index("workout_receipt_live_idx")
      .on(t.ownerId, t.liveSessionId)
      .where(sql`${t.liveSessionId} IS NOT NULL`),
    index("workout_receipt_cleanup_idx").on(
      t.retainUntil,
      t.ownerId,
      t.requestId,
    ),
  ],
);
