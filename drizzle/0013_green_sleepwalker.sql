ALTER TABLE "program_revision" ADD COLUMN "reviewed_by" uuid;--> statement-breakpoint
ALTER TABLE "program_revision" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "program_revision" ADD CONSTRAINT "program_revision_reviewed_by_auth_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."auth_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE FUNCTION program_revision_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND (OLD.sealed OR (to_jsonb(NEW) - 'sealed') IS DISTINCT FROM (to_jsonb(OLD) - 'sealed'))) THEN
  RAISE EXCEPTION 'Immutable program revision' USING ERRCODE = '23514';
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER revision_immutable BEFORE UPDATE OR DELETE ON program_revision FOR EACH ROW EXECUTE FUNCTION program_revision_guard();
--> statement-breakpoint
CREATE FUNCTION program_child_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE rid uuid; is_sealed boolean;
BEGIN
 rid := CASE WHEN TG_OP = 'DELETE' THEN OLD.revision_id ELSE NEW.revision_id END;
 SELECT sealed INTO is_sealed FROM program_revision WHERE id = rid FOR UPDATE;
 IF is_sealed IS DISTINCT FROM false THEN RAISE EXCEPTION 'Sealed program revision' USING ERRCODE = '23514'; END IF;
 IF TG_OP = 'UPDATE' AND OLD.revision_id <> NEW.revision_id THEN RAISE EXCEPTION 'Cannot move revision child' USING ERRCODE = '23514'; END IF;
 RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
--> statement-breakpoint
CREATE TRIGGER day_immutable BEFORE INSERT OR UPDATE OR DELETE ON program_day FOR EACH ROW EXECUTE FUNCTION program_child_guard();
--> statement-breakpoint
CREATE TRIGGER planned_immutable BEFORE INSERT OR UPDATE OR DELETE ON planned_exercise FOR EACH ROW EXECUTE FUNCTION program_child_guard();
--> statement-breakpoint
CREATE FUNCTION program_integrity() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE pid uuid; p training_program; r program_revision;
BEGIN
 IF TG_TABLE_NAME = 'training_program' THEN pid := NEW.id;
 ELSE pid := NEW.program_id; END IF;
 SELECT * INTO p FROM training_program WHERE id = pid;
 SELECT * INTO r FROM program_revision WHERE program_id = pid AND version = p.version;
 IF r.id IS NULL OR NOT r.sealed THEN RAISE EXCEPTION 'Missing sealed program head' USING ERRCODE = '23514'; END IF;
 IF p.kind = 'template' AND p.slug IS NULL THEN RAISE EXCEPTION 'Missing template slug' USING ERRCODE = '23514'; END IF;
 IF p.source_revision_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM program_revision sr JOIN training_program sp ON sp.id = sr.program_id WHERE sr.id = p.source_revision_id AND sr.sealed AND sr.reviewed_by IS NOT NULL AND sr.reviewed_at IS NOT NULL AND sp.kind = 'template') THEN
  RAISE EXCEPTION 'Invalid adoption provenance' USING ERRCODE = '23514';
 END IF;
 IF EXISTS (SELECT 1 FROM template_publication pub LEFT JOIN program_revision pr ON pr.id = pub.revision_id WHERE pub.program_id = pid AND (p.kind <> 'template' OR pr.reviewed_by IS NULL OR pr.reviewed_at IS NULL OR NOT pr.sealed OR pr.reviewed_by <> pub.reviewed_by)) THEN
  RAISE EXCEPTION 'Invalid template publication' USING ERRCODE = '23514';
 END IF;
 IF p.status = 'published' AND NOT EXISTS (SELECT 1 FROM template_publication WHERE program_id = pid) THEN RAISE EXCEPTION 'Missing publication' USING ERRCODE = '23514'; END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER program_consistent AFTER INSERT OR UPDATE ON training_program DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION program_integrity();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER publication_consistent AFTER INSERT OR UPDATE ON template_publication DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION program_integrity();
--> statement-breakpoint
CREATE FUNCTION revision_sealed_at_commit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM program_revision WHERE id = NEW.id AND sealed) THEN RAISE EXCEPTION 'Unsealed revision' USING ERRCODE = '23514'; END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER revision_sealed AFTER INSERT ON program_revision DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION revision_sealed_at_commit();
