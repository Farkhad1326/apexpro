-- Additive correction to 0008. Preserve invoker rights, owners, trigger bindings
-- and bodies. PUBLIC is trusted deployment-owned schema; runtime has no CREATE.
-- Explicit pg_temp last prevents its implicit precedence for relations/types.
-- pg_catalog first protects built-ins; caller-controlled schemas are excluded.
ALTER FUNCTION public.protect_catalog_relationship() SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
ALTER FUNCTION public.enforce_exercise_publication() SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
-- Related taxonomy guard and text/source helpers use only built-ins and these
-- trusted helpers. Fix their execution context along the same dependency path.
ALTER FUNCTION public.protect_catalog_taxonomy() SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
ALTER FUNCTION public.meaningful_exercise_text(text) SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
ALTER FUNCTION public.valid_exercise_source(text) SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
ALTER TABLE "public"."template_publication" ADD CONSTRAINT "publication_timestamp_finite" CHECK (isfinite("template_publication"."published_at"));
--> statement-breakpoint
-- Existing invalid timestamps fail the validated CHECK; previously corrupted
-- published catalog rows fail the corrected deferred guard at transaction end.
-- Roll back the complete migration for operator review, never fabricate content.
UPDATE public.exercise SET updated_at = updated_at WHERE status = 'published';
