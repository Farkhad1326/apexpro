-- Source candidate keys must exist before their referencing workout FKs.
-- Earlier migrations enqueue deferred audits in the same migrator transaction.
-- Validate those events before source-table DDL, without altering old guards.
SET CONSTRAINTS ALL IMMEDIATE;
--> statement-breakpoint
SET CONSTRAINTS ALL DEFERRED;
--> statement-breakpoint
ALTER TABLE "planned_exercise" ADD CONSTRAINT "planned_workout_identity" UNIQUE("revision_id","day_id","id","tracking","sets");--> statement-breakpoint
ALTER TABLE "training_program" ADD CONSTRAINT "program_owner_identity" UNIQUE("owner_id","id");--> statement-breakpoint
CREATE TABLE "workout_mutation_receipt" (
	"owner_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"operation" text NOT NULL,
	"target_session_id" uuid NOT NULL,
	"live_session_id" uuid,
	"request_digest" text NOT NULL,
	"outcome" text NOT NULL,
	"result_version" integer,
	"result_state" text,
	"generation_after" bigint,
	"ticket_issued_at" timestamp with time zone NOT NULL,
	"ticket_expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	CONSTRAINT "workout_mutation_receipt_owner_id_request_id_pk" PRIMARY KEY("owner_id","request_id"),
	CONSTRAINT "workout_receipt_shape" CHECK ((( "workout_mutation_receipt"."outcome" = 'APPLIED' AND "workout_mutation_receipt"."operation" IN ('START','SAVE','COMPLETE','CANCEL') AND "workout_mutation_receipt"."live_session_id" IS NOT NULL AND "workout_mutation_receipt"."live_session_id" = "workout_mutation_receipt"."target_session_id" AND "workout_mutation_receipt"."result_version" IS NOT NULL AND "workout_mutation_receipt"."result_version" > 0 AND "workout_mutation_receipt"."result_state" IS NOT NULL AND "workout_mutation_receipt"."result_state" IN ('IN_PROGRESS','COMPLETED','CANCELLED')) OR ("workout_mutation_receipt"."outcome" = 'DELETED' AND "workout_mutation_receipt"."operation" = 'DELETE' AND "workout_mutation_receipt"."live_session_id" IS NULL AND "workout_mutation_receipt"."result_version" IS NULL AND "workout_mutation_receipt"."result_state" IS NULL)) IS TRUE),
	CONSTRAINT "workout_receipt_generation" CHECK ((CASE WHEN "workout_mutation_receipt"."operation" IN ('START','DELETE') THEN "workout_mutation_receipt"."generation_after" IS NOT NULL AND "workout_mutation_receipt"."generation_after" > 0 ELSE "workout_mutation_receipt"."generation_after" IS NULL END) IS TRUE),
	CONSTRAINT "workout_receipt_digest" CHECK ("workout_mutation_receipt"."request_digest" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "workout_receipt_times" CHECK (isfinite("workout_mutation_receipt"."ticket_issued_at") AND isfinite("workout_mutation_receipt"."ticket_expires_at") AND isfinite("workout_mutation_receipt"."created_at") AND isfinite("workout_mutation_receipt"."retain_until") AND "workout_mutation_receipt"."ticket_issued_at" < "workout_mutation_receipt"."ticket_expires_at" AND "workout_mutation_receipt"."ticket_expires_at" - "workout_mutation_receipt"."ticket_issued_at" <= interval '24 hours' AND "workout_mutation_receipt"."retain_until" >= "workout_mutation_receipt"."ticket_expires_at" AND "workout_mutation_receipt"."retain_until" >= "workout_mutation_receipt"."created_at" AND ("workout_mutation_receipt"."outcome" <> 'DELETED' OR "workout_mutation_receipt"."retain_until" >= "workout_mutation_receipt"."created_at" + interval '24 hours'))
);
--> statement-breakpoint
CREATE TABLE "workout_owner_state" (
	"owner_id" uuid PRIMARY KEY NOT NULL,
	"start_generation" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "workout_generation_nonnegative" CHECK ("workout_owner_state"."start_generation" >= 0)
);
--> statement-breakpoint
CREATE TABLE "workout_session" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"program_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"day_id" uuid NOT NULL,
	"start_generation" bigint NOT NULL,
	"state" text DEFAULT 'IN_PROGRESS' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"sets_initialized" boolean DEFAULT false NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"skipped_sets_acknowledged" boolean DEFAULT false NOT NULL,
	CONSTRAINT "workout_owner_identity" UNIQUE("owner_id","id"),
	CONSTRAINT "workout_source_identity" UNIQUE("owner_id","id","revision_id","day_id"),
	CONSTRAINT "workout_state" CHECK ("workout_session"."state" IN ('IN_PROGRESS','COMPLETED','CANCELLED')),
	CONSTRAINT "workout_version" CHECK ("workout_session"."version" > 0),
	CONSTRAINT "workout_start_generation" CHECK ("workout_session"."start_generation" BETWEEN 0 AND 9223372036854775806),
	CONSTRAINT "workout_times" CHECK (isfinite("workout_session"."started_at") AND isfinite("workout_session"."updated_at") AND "workout_session"."started_at" <= "workout_session"."updated_at" AND (( "workout_session"."state" = 'IN_PROGRESS' AND "workout_session"."ended_at" IS NULL AND NOT "workout_session"."skipped_sets_acknowledged") OR ("workout_session"."state" IN ('COMPLETED','CANCELLED') AND "workout_session"."ended_at" IS NOT NULL AND isfinite("workout_session"."ended_at") AND "workout_session"."started_at" <= "workout_session"."ended_at" AND "workout_session"."ended_at" <= "workout_session"."updated_at" AND ("workout_session"."state" <> 'CANCELLED' OR NOT "workout_session"."skipped_sets_acknowledged"))))
);
--> statement-breakpoint
CREATE TABLE "workout_session_set" (
	"owner_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"revision_id" uuid NOT NULL,
	"day_id" uuid NOT NULL,
	"planned_entry_id" uuid NOT NULL,
	"set_ordinal" integer NOT NULL,
	"tracking" "exercise_tracking" NOT NULL,
	"planned_set_count" integer NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"reps" integer,
	"load" numeric,
	"assistance" numeric,
	"load_unit" text,
	"duration_seconds" integer,
	"distance_meters" numeric,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "workout_session_set_session_id_planned_entry_id_set_ordinal_pk" PRIMARY KEY("session_id","planned_entry_id","set_ordinal"),
	CONSTRAINT "workout_set_ordinal" CHECK ("workout_session_set"."planned_set_count" BETWEEN 1 AND 50 AND "workout_session_set"."set_ordinal" BETWEEN 1 AND "workout_session_set"."planned_set_count"),
	CONSTRAINT "workout_set_time" CHECK (isfinite("workout_session_set"."updated_at")),
	CONSTRAINT "workout_observation_bounds" CHECK (("workout_session_set"."reps" IS NULL OR "workout_session_set"."reps" BETWEEN 0 AND 1000) AND ("workout_session_set"."duration_seconds" IS NULL OR "workout_session_set"."duration_seconds" BETWEEN 1 AND 86400) AND ("workout_session_set"."load" IS NULL OR ("workout_session_set"."load" BETWEEN 0 AND 2000 AND scale("workout_session_set"."load") BETWEEN 0 AND 6 AND "workout_session_set"."load" NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) AND ("workout_session_set"."assistance" IS NULL OR ("workout_session_set"."assistance" BETWEEN 0 AND 2000 AND scale("workout_session_set"."assistance") BETWEEN 0 AND 6 AND "workout_session_set"."assistance" NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric))) AND ("workout_session_set"."distance_meters" IS NULL OR ("workout_session_set"."distance_meters" BETWEEN 0 AND 1000000 AND scale("workout_session_set"."distance_meters") BETWEEN 0 AND 6 AND "workout_session_set"."distance_meters" NOT IN ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)))),
	CONSTRAINT "workout_observation_shape" CHECK ((CASE WHEN "workout_session_set"."status" IN ('PENDING','SKIPPED') THEN "workout_session_set"."reps" IS NULL AND "workout_session_set"."load" IS NULL AND "workout_session_set"."assistance" IS NULL AND "workout_session_set"."load_unit" IS NULL AND "workout_session_set"."duration_seconds" IS NULL AND "workout_session_set"."distance_meters" IS NULL WHEN "workout_session_set"."status" = 'COMPLETED' THEN CASE "workout_session_set"."tracking" WHEN 'reps' THEN "workout_session_set"."reps" IS NOT NULL AND "workout_session_set"."load" IS NULL AND "workout_session_set"."assistance" IS NULL AND "workout_session_set"."load_unit" IS NULL AND "workout_session_set"."duration_seconds" IS NULL AND "workout_session_set"."distance_meters" IS NULL WHEN 'load_reps' THEN "workout_session_set"."reps" IS NOT NULL AND "workout_session_set"."load" IS NOT NULL AND "workout_session_set"."load_unit" IS NOT NULL AND "workout_session_set"."load_unit" IN ('kg','lb') AND "workout_session_set"."assistance" IS NULL AND "workout_session_set"."duration_seconds" IS NULL AND "workout_session_set"."distance_meters" IS NULL WHEN 'assisted_reps' THEN "workout_session_set"."reps" IS NOT NULL AND "workout_session_set"."assistance" IS NOT NULL AND "workout_session_set"."load_unit" IS NOT NULL AND "workout_session_set"."load_unit" IN ('kg','lb') AND "workout_session_set"."load" IS NULL AND "workout_session_set"."duration_seconds" IS NULL AND "workout_session_set"."distance_meters" IS NULL WHEN 'duration' THEN "workout_session_set"."duration_seconds" IS NOT NULL AND "workout_session_set"."reps" IS NULL AND "workout_session_set"."load" IS NULL AND "workout_session_set"."assistance" IS NULL AND "workout_session_set"."load_unit" IS NULL AND "workout_session_set"."distance_meters" IS NULL WHEN 'distance_duration' THEN "workout_session_set"."distance_meters" IS NOT NULL AND "workout_session_set"."duration_seconds" IS NOT NULL AND "workout_session_set"."reps" IS NULL AND "workout_session_set"."load" IS NULL AND "workout_session_set"."assistance" IS NULL AND "workout_session_set"."load_unit" IS NULL ELSE false END ELSE false END) IS TRUE)
);
--> statement-breakpoint
ALTER TABLE "workout_mutation_receipt" ADD CONSTRAINT "workout_mutation_receipt_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_mutation_receipt" ADD CONSTRAINT "workout_receipt_live_fk" FOREIGN KEY ("owner_id","live_session_id") REFERENCES "public"."workout_session"("owner_id","id") MATCH SIMPLE ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_owner_state" ADD CONSTRAINT "workout_owner_state_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_session_owner_id_workout_owner_state_owner_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."workout_owner_state"("owner_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_program_owner_fk" FOREIGN KEY ("owner_id","program_id") REFERENCES "public"."training_program"("owner_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_program_revision_fk" FOREIGN KEY ("program_id","revision_id") REFERENCES "public"."program_revision"("program_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session" ADD CONSTRAINT "workout_revision_day_fk" FOREIGN KEY ("revision_id","day_id") REFERENCES "public"."program_day"("revision_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session_set" ADD CONSTRAINT "workout_set_parent_fk" FOREIGN KEY ("owner_id","session_id","revision_id","day_id") REFERENCES "public"."workout_session"("owner_id","id","revision_id","day_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session_set" ADD CONSTRAINT "workout_set_prescription_fk" FOREIGN KEY ("revision_id","day_id","planned_entry_id","tracking","planned_set_count") REFERENCES "public"."planned_exercise"("revision_id","day_id","id","tracking","sets") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "workout_deleted_identity" ON "workout_mutation_receipt" USING btree ("owner_id","target_session_id") WHERE "workout_mutation_receipt"."outcome" = 'DELETED';--> statement-breakpoint
CREATE INDEX "workout_receipt_live_idx" ON "workout_mutation_receipt" USING btree ("owner_id","live_session_id") WHERE "workout_mutation_receipt"."live_session_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "workout_receipt_cleanup_idx" ON "workout_mutation_receipt" USING btree ("retain_until","owner_id","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_one_unfinished" ON "workout_session" USING btree ("owner_id") WHERE "workout_session"."state" = 'IN_PROGRESS';--> statement-breakpoint
CREATE INDEX "workout_owner_history_idx" ON "workout_session" USING btree ("owner_id","started_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "workout_program_revision_idx" ON "workout_session" USING btree ("program_id","revision_id");--> statement-breakpoint
CREATE INDEX "workout_revision_day_idx" ON "workout_session" USING btree ("revision_id","day_id");--> statement-breakpoint
CREATE INDEX "workout_set_source_idx" ON "workout_session_set" USING btree ("revision_id","day_id","planned_entry_id","tracking","planned_set_count");
