CREATE TYPE "public"."observation_method" AS ENUM('unspecified', 'bia', 'skinfold', 'dexa');--> statement-breakpoint
CREATE TYPE "public"."observation_type" AS ENUM('weight', 'height', 'waist', 'chest', 'hip', 'upper_arm', 'thigh', 'body_fat');--> statement-breakpoint
CREATE TYPE "public"."profile_environment" AS ENUM('home', 'gym', 'outdoors', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."profile_experience" AS ENUM('beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."profile_objective" AS ENUM('strength', 'hypertrophy', 'general_fitness', 'endurance');--> statement-breakpoint
CREATE TABLE "profile_equipment" (
	"user_id" uuid NOT NULL,
	"equipment_code" text NOT NULL,
	CONSTRAINT "profile_equipment_user_id_equipment_code_pk" PRIMARY KEY("user_id","equipment_code")
);
--> statement-breakpoint
CREATE TABLE "fitness_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"objective" "profile_objective",
	"experience" "profile_experience",
	"weekly_frequency" integer,
	"session_minutes" integer,
	"environment" "profile_environment",
	"units" text DEFAULT 'metric' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fitness_profile_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "profile_frequency" CHECK ("fitness_profile"."weekly_frequency" BETWEEN 1 AND 7),
	CONSTRAINT "profile_duration" CHECK ("fitness_profile"."session_minutes" BETWEEN 10 AND 240),
	CONSTRAINT "profile_units" CHECK ("fitness_profile"."units" IN ('metric','imperial')),
	CONSTRAINT "profile_version" CHECK ("fitness_profile"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "anthropometric_observation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "observation_type" NOT NULL,
	"value" numeric NOT NULL,
	"unit" text NOT NULL,
	"method" "observation_method" DEFAULT 'unspecified' NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "observation_version" CHECK ("anthropometric_observation"."version" > 0),
	CONSTRAINT "observation_precision" CHECK (scale("anthropometric_observation"."value") BETWEEN 0 AND 6),
	CONSTRAINT "observation_time" CHECK (isfinite("anthropometric_observation"."observed_at") AND "anthropometric_observation"."observed_at" >= '1900-01-01T00:00:00Z'::timestamptz AND "anthropometric_observation"."observed_at" <= "anthropometric_observation"."updated_at"),
	CONSTRAINT "observation_method_type" CHECK ("anthropometric_observation"."type" = 'body_fat' OR "anthropometric_observation"."method" = 'unspecified'),
	CONSTRAINT "observation_value_unit" CHECK (("anthropometric_observation"."type" = 'weight' AND "anthropometric_observation"."unit" = 'kg' AND "anthropometric_observation"."value" BETWEEN 1 AND 700) OR ("anthropometric_observation"."type" = 'height' AND "anthropometric_observation"."unit" = 'cm' AND "anthropometric_observation"."value" BETWEEN 30 AND 280) OR ("anthropometric_observation"."type" IN ('waist','chest','hip') AND "anthropometric_observation"."unit" = 'cm' AND "anthropometric_observation"."value" BETWEEN 10 AND 350) OR ("anthropometric_observation"."type" = 'upper_arm' AND "anthropometric_observation"."unit" = 'cm' AND "anthropometric_observation"."value" BETWEEN 5 AND 150) OR ("anthropometric_observation"."type" = 'thigh' AND "anthropometric_observation"."unit" = 'cm' AND "anthropometric_observation"."value" BETWEEN 5 AND 200) OR ("anthropometric_observation"."type" = 'body_fat' AND "anthropometric_observation"."unit" = '%' AND "anthropometric_observation"."value" BETWEEN 1 AND 75))
);
--> statement-breakpoint
ALTER TABLE "profile_equipment" ADD CONSTRAINT "profile_equipment_user_id_fitness_profile_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."fitness_profile"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_equipment" ADD CONSTRAINT "profile_equipment_equipment_code_equipment_code_fk" FOREIGN KEY ("equipment_code") REFERENCES "public"."equipment"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fitness_profile" ADD CONSTRAINT "fitness_profile_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anthropometric_observation" ADD CONSTRAINT "anthropometric_observation_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_equipment_code_idx" ON "profile_equipment" USING btree ("equipment_code");--> statement-breakpoint
CREATE INDEX "observation_owner_date_idx" ON "anthropometric_observation" USING btree ("user_id","observed_at" DESC NULLS LAST,"id" DESC NULLS LAST);