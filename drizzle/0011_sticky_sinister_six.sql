CREATE TABLE "planned_exercise" (
	"revision_id" uuid NOT NULL,
	"day_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"position" integer NOT NULL,
	"exercise_id" uuid NOT NULL,
	"exercise_version" integer NOT NULL,
	"tracking" "exercise_tracking" NOT NULL,
	"names" jsonb NOT NULL,
	"sets" integer,
	"reps_min" integer,
	"reps_max" integer,
	"duration_seconds" integer,
	"distance_meters" double precision,
	"load" double precision,
	"assistance" double precision,
	"load_unit" text,
	"rest_seconds" integer,
	"target_rir" integer,
	CONSTRAINT "planned_exercise_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "planned_order" UNIQUE("revision_id","day_id","position"),
	CONSTRAINT "planned_bounds" CHECK ("planned_exercise"."position" BETWEEN 0 AND 49 AND "planned_exercise"."exercise_version" > 0 AND ("planned_exercise"."sets" IS NULL OR "planned_exercise"."sets" BETWEEN 1 AND 50) AND ("planned_exercise"."reps_min" IS NULL OR "planned_exercise"."reps_min" BETWEEN 1 AND 1000) AND ("planned_exercise"."reps_max" IS NULL OR "planned_exercise"."reps_max" BETWEEN 1 AND 1000) AND ("planned_exercise"."duration_seconds" IS NULL OR "planned_exercise"."duration_seconds" BETWEEN 1 AND 86400) AND ("planned_exercise"."distance_meters" IS NULL OR "planned_exercise"."distance_meters" BETWEEN 0.1 AND 1000000) AND ("planned_exercise"."load" IS NULL OR "planned_exercise"."load" BETWEEN 0 AND 2000) AND ("planned_exercise"."assistance" IS NULL OR "planned_exercise"."assistance" BETWEEN 0 AND 2000) AND ("planned_exercise"."rest_seconds" IS NULL OR "planned_exercise"."rest_seconds" BETWEEN 0 AND 3600) AND ("planned_exercise"."target_rir" IS NULL OR "planned_exercise"."target_rir" BETWEEN 0 AND 10)),
	CONSTRAINT "planned_reps" CHECK (("planned_exercise"."reps_min" IS NULL AND "planned_exercise"."reps_max" IS NULL) OR ("planned_exercise"."reps_min" IS NOT NULL AND "planned_exercise"."reps_max" IS NOT NULL AND "planned_exercise"."reps_min" <= "planned_exercise"."reps_max")),
	CONSTRAINT "planned_load" CHECK (("planned_exercise"."load" IS NULL AND "planned_exercise"."assistance" IS NULL AND "planned_exercise"."load_unit" IS NULL) OR ("planned_exercise"."load_unit" IN ('kg','lb') AND "planned_exercise"."load_unit" IS NOT NULL AND (("planned_exercise"."load" IS NOT NULL AND "planned_exercise"."assistance" IS NULL) OR ("planned_exercise"."load" IS NULL AND "planned_exercise"."assistance" IS NOT NULL)))),
	CONSTRAINT "planned_tracking" CHECK (("planned_exercise"."tracking" IN ('reps','load_reps','assisted_reps') OR ("planned_exercise"."reps_min" IS NULL AND "planned_exercise"."reps_max" IS NULL AND "planned_exercise"."target_rir" IS NULL)) AND ("planned_exercise"."tracking" NOT IN ('reps','load_reps','assisted_reps') OR ("planned_exercise"."duration_seconds" IS NULL AND "planned_exercise"."distance_meters" IS NULL)) AND ("planned_exercise"."tracking" = 'load_reps' OR "planned_exercise"."load" IS NULL) AND ("planned_exercise"."tracking" = 'assisted_reps' OR "planned_exercise"."assistance" IS NULL) AND ("planned_exercise"."tracking" = 'distance_duration' OR "planned_exercise"."distance_meters" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "program_day" (
	"revision_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"name_az" text NOT NULL,
	CONSTRAINT "program_day_revision_id_id_pk" PRIMARY KEY("revision_id","id"),
	CONSTRAINT "day_order" UNIQUE("revision_id","position"),
	CONSTRAINT "day_position" CHECK ("program_day"."position" BETWEEN 0 AND 13),
	CONSTRAINT "day_name" CHECK (length(trim("program_day"."name")) BETWEEN 1 AND 160 AND length("program_day"."name_az") <= 160)
);
--> statement-breakpoint
CREATE TABLE "program_revision" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"objective" text,
	"translations" jsonb NOT NULL,
	"provenance" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "revision_program_version" UNIQUE("program_id","version"),
	CONSTRAINT "revision_program_identity" UNIQUE("program_id","id"),
	CONSTRAINT "revision_version" CHECK ("program_revision"."version" > 0),
	CONSTRAINT "revision_title" CHECK (length(trim("program_revision"."title")) BETWEEN 1 AND 160),
	CONSTRAINT "revision_objective" CHECK ("program_revision"."objective" IS NULL OR "program_revision"."objective" IN ('strength','hypertrophy','general_fitness','endurance'))
);
--> statement-breakpoint
CREATE TABLE "template_publication" (
	"program_id" uuid PRIMARY KEY NOT NULL,
	"revision_id" uuid NOT NULL,
	"reviewed_by" uuid NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "training_program" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"owner_id" uuid,
	"author_id" uuid NOT NULL,
	"slug" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"source_revision_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "training_program_slug_unique" UNIQUE("slug"),
	CONSTRAINT "program_identity" CHECK (("training_program"."kind" = 'personal' AND "training_program"."owner_id" IS NOT NULL AND "training_program"."slug" IS NULL AND "training_program"."status" IN ('draft','active','archived')) OR ("training_program"."kind" = 'template' AND "training_program"."owner_id" IS NULL AND "training_program"."source_revision_id" IS NULL AND "training_program"."slug" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length("training_program"."slug") <= 80 AND "training_program"."status" IN ('draft','published','archived'))),
	CONSTRAINT "program_version" CHECK ("training_program"."version" > 0)
);
--> statement-breakpoint
ALTER TABLE "planned_exercise" ADD CONSTRAINT "planned_exercise_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planned_exercise" ADD CONSTRAINT "planned_day_fk" FOREIGN KEY ("revision_id","day_id") REFERENCES "public"."program_day"("revision_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_day" ADD CONSTRAINT "program_day_revision_id_program_revision_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."program_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_revision" ADD CONSTRAINT "program_revision_program_id_training_program_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."training_program"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_revision" ADD CONSTRAINT "program_revision_created_by_auth_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_publication" ADD CONSTRAINT "template_publication_reviewed_by_auth_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_publication" ADD CONSTRAINT "publication_revision_fk" FOREIGN KEY ("program_id","revision_id") REFERENCES "public"."program_revision"("program_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_program" ADD CONSTRAINT "training_program_owner_id_auth_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_program" ADD CONSTRAINT "training_program_author_id_auth_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_program" ADD CONSTRAINT "training_program_source_revision_id_program_revision_id_fk" FOREIGN KEY ("source_revision_id") REFERENCES "public"."program_revision"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "program_owner_idx" ON "training_program" USING btree ("owner_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "program_library_idx" ON "training_program" USING btree ("kind","status","slug");