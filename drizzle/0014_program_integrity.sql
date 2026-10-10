-- Custom procedural migration. No table shape change; 0011-0013 stay byte-identical.
-- PUBLIC precedes pg_temp explicitly: temporary tables must never shadow the
-- persisted tables inspected by invoker-rights integrity/immutability functions.
ALTER FUNCTION program_revision_guard() SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
ALTER FUNCTION program_child_guard() SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
ALTER FUNCTION revision_sealed_at_commit() SET search_path TO pg_catalog, public, pg_temp;
--> statement-breakpoint
CREATE FUNCTION program_truncate_guard() RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog, public, pg_temp AS $$
BEGIN
 RAISE EXCEPTION 'Protected program structures cannot be truncated' USING ERRCODE = '23514';
END $$;
--> statement-breakpoint
CREATE TRIGGER program_no_truncate BEFORE TRUNCATE ON training_program FOR EACH STATEMENT EXECUTE FUNCTION program_truncate_guard();
--> statement-breakpoint
CREATE TRIGGER revision_no_truncate BEFORE TRUNCATE ON program_revision FOR EACH STATEMENT EXECUTE FUNCTION program_truncate_guard();
--> statement-breakpoint
CREATE TRIGGER day_no_truncate BEFORE TRUNCATE ON program_day FOR EACH STATEMENT EXECUTE FUNCTION program_truncate_guard();
--> statement-breakpoint
CREATE TRIGGER planned_no_truncate BEFORE TRUNCATE ON planned_exercise FOR EACH STATEMENT EXECUTE FUNCTION program_truncate_guard();
--> statement-breakpoint
CREATE TRIGGER publication_no_truncate BEFORE TRUNCATE ON template_publication FOR EACH STATEMENT EXECUTE FUNCTION program_truncate_guard();
--> statement-breakpoint
-- No role names are assumed by migrations. Provision runtime with table DML only,
-- never ALL, TRUNCATE, ownership or schema DDL. Guards also cover accidental owner SQL.
REVOKE TRUNCATE ON training_program, program_revision, program_day, planned_exercise, template_publication FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION program_publication_guard() RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog, public, pg_temp AS $$
DECLARE pid uuid;
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.program_id IS DISTINCT FROM OLD.program_id THEN
  RAISE EXCEPTION 'Immutable publication parent' USING ERRCODE = '23514';
 END IF;
 pid := CASE WHEN TG_OP = 'DELETE' THEN OLD.program_id ELSE NEW.program_id END;
 -- Same early synchronization policy as catalog relationships. The actual MVCC
 -- write makes old repeatable-read/serializable snapshots fail safely too.
 PERFORM 1 FROM training_program WHERE id = pid FOR NO KEY UPDATE NOWAIT;
 UPDATE training_program SET updated_at = updated_at WHERE id = pid;
 RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
--> statement-breakpoint
CREATE TRIGGER publication_parent_guard BEFORE INSERT OR UPDATE OR DELETE ON template_publication FOR EACH ROW EXECUTE FUNCTION program_publication_guard();
--> statement-breakpoint
-- ECMAScript trim whitespace, also used by meaningful_exercise_text (0008).
CREATE FUNCTION program_trim(value text) RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path TO pg_catalog, public, pg_temp AS $$
 SELECT btrim(value, E' \t\n\r\f' || chr(11) || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
$$;
--> statement-breakpoint
-- Match JavaScript String.length after trim, including supplementary characters.
CREATE FUNCTION program_text_length(value text) RETURNS integer LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path TO pg_catalog, public, pg_temp AS $$
 SELECT length(program_trim(value)) + (SELECT count(*)::integer FROM regexp_matches(program_trim(value), U&'[\+010000-\+10FFFF]', 'g'))
$$;
--> statement-breakpoint
CREATE FUNCTION program_publication_ready(rid uuid, check_catalog boolean) RETURNS void LANGUAGE plpgsql SET search_path TO pg_catalog, public, pg_temp AS $$
DECLARE r program_revision; lang text; key text; minimum integer; maximum integer; item jsonb;
BEGIN
 SELECT * INTO r FROM program_revision WHERE id = rid;
 IF r.id IS NULL OR NOT r.sealed OR r.reviewed_by IS NULL OR r.reviewed_at IS NULL OR NOT isfinite(r.reviewed_at) THEN
  RAISE EXCEPTION 'Publication requires sealed reviewed revision' USING ERRCODE = '23514';
 END IF;
 IF r.objective IS NULL OR program_text_length(r.provenance) NOT BETWEEN 40 AND 4000 OR program_text_length(r.title) NOT BETWEEN 1 AND 160 THEN
  RAISE EXCEPTION 'Publication metadata incomplete' USING ERRCODE = '23514';
 END IF;
 FOREACH lang IN ARRAY ARRAY['az','en'] LOOP
  FOREACH key IN ARRAY ARRAY['name','description','audience','limitations','reviewNotes'] LOOP
   minimum := CASE key WHEN 'name' THEN 1 WHEN 'description' THEN 40 WHEN 'reviewNotes' THEN 80 ELSE 20 END;
   maximum := CASE key WHEN 'name' THEN 160 WHEN 'audience' THEN 2000 WHEN 'limitations' THEN 2000 ELSE 4000 END;
   item := r.translations -> lang -> key;
   IF jsonb_typeof(item) IS DISTINCT FROM 'string' OR program_text_length(item #>> '{}') NOT BETWEEN minimum AND maximum THEN
    RAISE EXCEPTION 'Publication editorial content incomplete' USING ERRCODE = '23514';
   END IF;
  END LOOP;
 END LOOP;
 IF NOT EXISTS (SELECT 1 FROM program_day WHERE revision_id = rid) OR EXISTS (
  SELECT 1 FROM program_day d WHERE d.revision_id = rid AND
   (program_text_length(d.name) NOT BETWEEN 1 AND 160 OR program_text_length(d.name_az) NOT BETWEEN 1 AND 160 OR
    NOT EXISTS (SELECT 1 FROM planned_exercise pe WHERE pe.revision_id = rid AND pe.day_id = d.id))
 ) THEN
  RAISE EXCEPTION 'Publication requires nonempty bilingual days' USING ERRCODE = '23514';
 END IF;
 IF (SELECT count(*) FROM planned_exercise WHERE revision_id = rid) > 200 OR EXISTS (
  SELECT 1 FROM planned_exercise pe WHERE pe.revision_id = rid AND
   (pe.sets IS NULL OR
    (pe.tracking IN ('reps','load_reps','assisted_reps') AND (pe.reps_min IS NULL OR pe.reps_max IS NULL)) OR
    (pe.tracking IN ('duration','distance_duration') AND pe.duration_seconds IS NULL) OR
    (pe.tracking = 'distance_duration' AND pe.distance_meters IS NULL) OR
    jsonb_typeof(pe.names -> 'az') IS DISTINCT FROM 'string' OR
    jsonb_typeof(pe.names -> 'en') IS DISTINCT FROM 'string' OR
    NOT meaningful_exercise_text(pe.names ->> 'az') OR NOT meaningful_exercise_text(pe.names ->> 'en'))
 ) THEN
  RAISE EXCEPTION 'Publication prescriptions incomplete' USING ERRCODE = '23514';
 END IF;
 -- Eligibility is checked on publication, not against history on later draft
 -- saves/archival. Catalog changes must not destroy existing immutable snapshots.
 IF check_catalog THEN
  PERFORM e.id FROM exercise e WHERE e.id IN (SELECT exercise_id FROM planned_exercise WHERE revision_id = rid) ORDER BY e.id FOR SHARE;
  IF EXISTS (
   SELECT 1 FROM planned_exercise pe JOIN exercise e ON e.id = pe.exercise_id
   WHERE pe.revision_id = rid AND (e.status <> 'published' OR e.version <> pe.exercise_version OR e.tracking <> pe.tracking OR
    pe.names ->> 'az' IS DISTINCT FROM (SELECT name FROM exercise_translation WHERE exercise_id = e.id AND locale = 'az') OR
    pe.names ->> 'en' IS DISTINCT FROM (SELECT name FROM exercise_translation WHERE exercise_id = e.id AND locale = 'en'))
  ) THEN
   RAISE EXCEPTION 'Publication canonical snapshot ineligible' USING ERRCODE = '23514';
  END IF;
 END IF;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION program_integrity() RETURNS trigger LANGUAGE plpgsql SET search_path TO pg_catalog, public, pg_temp AS $$
DECLARE pid uuid; p training_program; r program_revision; pub template_publication; check_catalog boolean := false;
BEGIN
 IF TG_TABLE_NAME = 'training_program' THEN
  pid := NEW.id;
  IF TG_OP = 'INSERT' THEN check_catalog := NEW.status = 'published';
  ELSE check_catalog := NEW.status = 'published' AND OLD.status IS DISTINCT FROM NEW.status; END IF;
 ELSE
  pid := CASE WHEN TG_OP = 'DELETE' THEN OLD.program_id ELSE NEW.program_id END;
  check_catalog := TG_OP <> 'DELETE';
 END IF;
 SELECT * INTO p FROM training_program WHERE id = pid;
 SELECT * INTO r FROM program_revision WHERE program_id = pid AND version = p.version;
 IF r.id IS NULL OR NOT r.sealed THEN RAISE EXCEPTION 'Missing sealed program head' USING ERRCODE = '23514'; END IF;
 IF p.kind = 'template' AND p.slug IS NULL THEN RAISE EXCEPTION 'Missing template slug' USING ERRCODE = '23514'; END IF;
 IF p.source_revision_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM program_revision sr JOIN training_program sp ON sp.id = sr.program_id WHERE sr.id = p.source_revision_id AND sr.sealed AND sr.reviewed_by IS NOT NULL AND sr.reviewed_at IS NOT NULL AND sp.kind = 'template') THEN
  RAISE EXCEPTION 'Invalid adoption provenance' USING ERRCODE = '23514';
 END IF;
 SELECT * INTO pub FROM template_publication WHERE program_id = pid;
 IF p.status = 'published' AND pub.program_id IS NULL THEN RAISE EXCEPTION 'Missing publication' USING ERRCODE = '23514'; END IF;
 IF pub.program_id IS NOT NULL THEN
  SELECT * INTO r FROM program_revision WHERE id = pub.revision_id AND program_id = pid;
  IF p.kind <> 'template' OR p.status NOT IN ('published','archived') OR r.id IS NULL OR r.version > p.version OR r.reviewed_by IS DISTINCT FROM pub.reviewed_by THEN
   RAISE EXCEPTION 'Invalid template publication' USING ERRCODE = '23514';
  END IF;
  PERFORM program_publication_ready(pub.revision_id, check_catalog);
 END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER publication_consistent ON template_publication;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER publication_consistent AFTER INSERT OR UPDATE OR DELETE ON template_publication DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION program_integrity();
--> statement-breakpoint
-- Fail the migration transaction if an applied-0013 database has invalid history.
-- No silent demotion, content fabrication or privileged immutability bypass.
UPDATE training_program SET updated_at = updated_at;
