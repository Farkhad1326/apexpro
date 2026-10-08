CREATE TYPE "public"."exercise_laterality" AS ENUM('bilateral', 'unilateral', 'alternating', 'not_applicable');--> statement-breakpoint
CREATE TYPE "public"."exercise_mechanics" AS ENUM('multi_joint', 'single_joint', 'isometric', 'cyclic', 'mobility');--> statement-breakpoint
CREATE TYPE "public"."exercise_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."exercise_movement" AS ENUM('squat', 'hinge', 'push', 'pull', 'trunk', 'locomotion', 'mobility');--> statement-breakpoint
CREATE TYPE "public"."exercise_muscle_role" AS ENUM('primary', 'secondary');--> statement-breakpoint
CREATE TYPE "public"."exercise_resistance" AS ENUM('bodyweight', 'external', 'assisted', 'none');--> statement-breakpoint
CREATE TYPE "public"."exercise_tracking" AS ENUM('reps', 'load_reps', 'assisted_reps', 'duration', 'distance_duration');--> statement-breakpoint
CREATE TABLE "equipment" (
	"code" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "equipment_translation" (
	"code" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "equipment_translation_code_locale_pk" PRIMARY KEY("code","locale"),
	CONSTRAINT "equipment_translation_locale" CHECK ("equipment_translation"."locale" in ('az','en'))
);
--> statement-breakpoint
CREATE TABLE "exercise" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"slug" text NOT NULL,
	"status" "exercise_status" DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"tracking" "exercise_tracking" NOT NULL,
	"resistance" "exercise_resistance" NOT NULL,
	"movement" "exercise_movement" NOT NULL,
	"mechanics" "exercise_mechanics" NOT NULL,
	"laterality" "exercise_laterality" NOT NULL,
	"provenance" text DEFAULT '' NOT NULL,
	"sources" text[] DEFAULT '{}'::text[] NOT NULL,
	"editorial_approved" boolean DEFAULT false NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"updated_by" uuid NOT NULL,
	"first_published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercise_code_unique" UNIQUE("code"),
	CONSTRAINT "exercise_slug_unique" UNIQUE("slug"),
	CONSTRAINT "exercise_code_format" CHECK ("exercise"."code" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length("exercise"."code") <= 80),
	CONSTRAINT "exercise_slug_format" CHECK ("exercise"."slug" ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length("exercise"."slug") <= 80),
	CONSTRAINT "exercise_version_positive" CHECK ("exercise"."version" > 0),
	CONSTRAINT "exercise_published_review" CHECK ("exercise"."status" <> 'published' OR ("exercise"."editorial_approved" AND "exercise"."reviewed_by" IS NOT NULL AND "exercise"."reviewed_at" IS NOT NULL AND "exercise"."first_published_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "exercise_equipment" (
	"exercise_id" uuid NOT NULL,
	"equipment_code" text NOT NULL,
	"configuration" integer NOT NULL,
	CONSTRAINT "exercise_equipment_exercise_id_configuration_equipment_code_pk" PRIMARY KEY("exercise_id","configuration","equipment_code"),
	CONSTRAINT "equipment_configuration_range" CHECK ("exercise_equipment"."configuration" between 0 and 6)
);
--> statement-breakpoint
CREATE TABLE "exercise_muscle" (
	"exercise_id" uuid NOT NULL,
	"muscle_code" text NOT NULL,
	"role" "exercise_muscle_role" NOT NULL,
	CONSTRAINT "exercise_muscle_exercise_id_muscle_code_pk" PRIMARY KEY("exercise_id","muscle_code")
);
--> statement-breakpoint
CREATE TABLE "exercise_translation" (
	"exercise_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"instructions" text[] DEFAULT '{}'::text[] NOT NULL,
	"cautions" text DEFAULT '' NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	CONSTRAINT "exercise_translation_exercise_id_locale_pk" PRIMARY KEY("exercise_id","locale"),
	CONSTRAINT "exercise_translation_locale" CHECK ("exercise_translation"."locale" in ('az','en'))
);
--> statement-breakpoint
CREATE TABLE "muscle" (
	"code" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "muscle_translation" (
	"code" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "muscle_translation_code_locale_pk" PRIMARY KEY("code","locale"),
	CONSTRAINT "muscle_translation_locale" CHECK ("muscle_translation"."locale" in ('az','en'))
);
--> statement-breakpoint
ALTER TABLE "equipment_translation" ADD CONSTRAINT "equipment_translation_code_equipment_code_fk" FOREIGN KEY ("code") REFERENCES "public"."equipment"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_reviewed_by_auth_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_updated_by_auth_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_equipment" ADD CONSTRAINT "exercise_equipment_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_equipment" ADD CONSTRAINT "exercise_equipment_equipment_code_equipment_code_fk" FOREIGN KEY ("equipment_code") REFERENCES "public"."equipment"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_muscle" ADD CONSTRAINT "exercise_muscle_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_muscle" ADD CONSTRAINT "exercise_muscle_muscle_code_muscle_code_fk" FOREIGN KEY ("muscle_code") REFERENCES "public"."muscle"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_translation" ADD CONSTRAINT "exercise_translation_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "muscle_translation" ADD CONSTRAINT "muscle_translation_code_muscle_code_fk" FOREIGN KEY ("code") REFERENCES "public"."muscle"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_public_tracking_idx" ON "exercise" USING btree ("status","tracking","id");--> statement-breakpoint
CREATE INDEX "exercise_reviewer_idx" ON "exercise" USING btree ("reviewed_by");--> statement-breakpoint
CREATE INDEX "exercise_editor_idx" ON "exercise" USING btree ("updated_by");--> statement-breakpoint
CREATE INDEX "exercise_equipment_filter_idx" ON "exercise_equipment" USING btree ("equipment_code","exercise_id");--> statement-breakpoint
CREATE INDEX "exercise_muscle_filter_idx" ON "exercise_muscle" USING btree ("muscle_code","exercise_id");--> statement-breakpoint
CREATE INDEX "exercise_name_search_idx" ON "exercise_translation" USING btree ("locale",lower("name") text_pattern_ops);