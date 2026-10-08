-- Matches JavaScript String.trim whitespace for persisted localized text.
CREATE FUNCTION meaningful_exercise_text(value text) RETURNS boolean
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
 SELECT value IS NOT NULL AND length(btrim(value, E' \t\n\r\f' || chr(11) || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')) > 0
$$;
--> statement-breakpoint
-- Corrective custom migration: preserve the existing Stage 1-3 chain.
-- Taxonomy is a versioned append-only identity set. Labels remain editable;
-- destructive/rekey operations have no application workflow and are forbidden.
CREATE FUNCTION protect_catalog_taxonomy() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
    RAISE EXCEPTION 'Catalog taxonomy translations cannot be removed' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.code IS DISTINCT FROM OLD.code OR NEW.locale IS DISTINCT FROM OLD.locale) THEN
    RAISE EXCEPTION 'Immutable taxonomy translation identity' USING ERRCODE = '23514';
  END IF;
  IF NEW.label IS NULL OR NOT meaningful_exercise_text(NEW.label) THEN
    RAISE EXCEPTION 'Empty taxonomy label' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE FUNCTION protect_catalog_relationship() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target uuid;
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    RAISE EXCEPTION 'Catalog relationships cannot be truncated' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.exercise_id IS DISTINCT FROM OLD.exercise_id THEN
    RAISE EXCEPTION 'Immutable relationship ownership' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN target := OLD.exercise_id; ELSE target := NEW.exercise_id; END IF;
  -- Acquire before modifying any relationship. Fail fast instead of waiting in
  -- potentially conflicting multi-parent orders. No global/advisory lock.
  PERFORM 1 FROM exercise WHERE id = target FOR NO KEY UPDATE NOWAIT;
  -- A real MVCC write, not only a lock: stale repeatable-read/serializable
  -- snapshots must abort rather than validate an obsolete relationship set.
  UPDATE exercise SET updated_at = updated_at WHERE id = target;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END $$;
--> statement-breakpoint
-- Conservative URI grammar shared with domain/source-reference.ts. This checks
-- syntax, not remote reachability or editorial/scientific appropriateness.
CREATE FUNCTION valid_exercise_source(value text) RETURNS boolean
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT value IS NOT NULL AND length(value) <= 2048 AND length(substring(value from '^https://([^/:?#]+)')) <= 253 AND value ~ '^https://([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}(:([1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))?([/?#]([A-Za-z0-9._~!$&''()*+,;=:@/?#-]|%[0-9A-Fa-f]{2})*)?$'
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION enforce_exercise_publication() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target uuid; item exercise%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'exercise' THEN target := NEW.id;
  ELSE target := COALESCE(NEW.exercise_id, OLD.exercise_id); END IF;
  SELECT * INTO item FROM exercise WHERE id = target;
  IF item.status <> 'published' THEN RETURN NULL; END IF;
  IF NOT item.editorial_approved OR item.reviewed_by IS NULL OR item.reviewed_at IS NULL
    OR item.first_published_at IS NULL OR NOT meaningful_exercise_text(item.provenance) OR cardinality(item.sources) NOT BETWEEN 1 AND 12 OR array_ndims(item.sources) <> 1 OR length(item.provenance) > 4000
    OR EXISTS (SELECT 1 FROM unnest(item.sources) s WHERE s IS NULL OR NOT valid_exercise_source(s))
    OR (SELECT count(*) FROM exercise_translation WHERE exercise_id = target AND approved
      AND meaningful_exercise_text(name) AND length(name) <= 160 AND meaningful_exercise_text(description) AND length(description) <= 2000 AND meaningful_exercise_text(cautions) AND length(cautions) <= 2000
      AND cardinality(instructions) BETWEEN 2 AND 20 AND array_ndims(instructions) = 1
      AND NOT EXISTS (SELECT 1 FROM unnest(instructions) s WHERE s IS NULL OR NOT meaningful_exercise_text(s) OR length(s) > 1000)) <> 2
    OR NOT EXISTS (SELECT 1 FROM exercise_muscle WHERE exercise_id = target AND role = 'primary')
    OR (item.resistance IN ('external','assisted') AND NOT EXISTS (SELECT 1 FROM exercise_equipment WHERE exercise_id = target AND configuration > 0))
    OR (item.tracking = 'load_reps' AND item.resistance <> 'external')
    OR (item.tracking = 'assisted_reps' AND item.resistance <> 'assisted')
    OR (item.resistance = 'assisted' AND item.tracking <> 'assisted_reps')
    OR EXISTS (SELECT 1 FROM exercise_equipment a JOIN exercise_equipment b ON a.exercise_id = b.exercise_id AND a.equipment_code = b.equipment_code WHERE a.exercise_id = target AND a.configuration = 0 AND b.configuration > 0)
    OR EXISTS (SELECT 1 FROM exercise_muscle m WHERE m.exercise_id = target AND (SELECT count(*) FROM muscle_translation t WHERE t.code = m.muscle_code AND meaningful_exercise_text(t.label)) <> 2)
    OR EXISTS (SELECT 1 FROM exercise_equipment e WHERE e.exercise_id = target AND (SELECT count(*) FROM equipment_translation t WHERE t.code = e.equipment_code AND meaningful_exercise_text(t.label)) <> 2)
  THEN RAISE EXCEPTION 'Incomplete exercise publication' USING ERRCODE = '23514'; END IF;
  RETURN NULL;
END $$;

--> statement-breakpoint
CREATE TRIGGER exercise_translation_mutation_guard BEFORE INSERT OR UPDATE OR DELETE ON exercise_translation FOR EACH ROW EXECUTE FUNCTION protect_catalog_relationship();
--> statement-breakpoint
CREATE TRIGGER exercise_translation_truncate_guard BEFORE TRUNCATE ON exercise_translation FOR EACH STATEMENT EXECUTE FUNCTION protect_catalog_relationship();
--> statement-breakpoint
CREATE TRIGGER exercise_muscle_mutation_guard BEFORE INSERT OR UPDATE OR DELETE ON exercise_muscle FOR EACH ROW EXECUTE FUNCTION protect_catalog_relationship();
--> statement-breakpoint
CREATE TRIGGER exercise_muscle_truncate_guard BEFORE TRUNCATE ON exercise_muscle FOR EACH STATEMENT EXECUTE FUNCTION protect_catalog_relationship();
--> statement-breakpoint
CREATE TRIGGER exercise_equipment_mutation_guard BEFORE INSERT OR UPDATE OR DELETE ON exercise_equipment FOR EACH ROW EXECUTE FUNCTION protect_catalog_relationship();
--> statement-breakpoint
CREATE TRIGGER exercise_equipment_truncate_guard BEFORE TRUNCATE ON exercise_equipment FOR EACH STATEMENT EXECUTE FUNCTION protect_catalog_relationship();
--> statement-breakpoint
CREATE TRIGGER muscle_translation_mutation_guard BEFORE INSERT OR UPDATE OR DELETE ON muscle_translation FOR EACH ROW EXECUTE FUNCTION protect_catalog_taxonomy();
--> statement-breakpoint
CREATE TRIGGER muscle_translation_truncate_guard BEFORE TRUNCATE ON muscle_translation FOR EACH STATEMENT EXECUTE FUNCTION protect_catalog_taxonomy();
--> statement-breakpoint
CREATE TRIGGER equipment_translation_mutation_guard BEFORE INSERT OR UPDATE OR DELETE ON equipment_translation FOR EACH ROW EXECUTE FUNCTION protect_catalog_taxonomy();
--> statement-breakpoint
CREATE TRIGGER equipment_translation_truncate_guard BEFORE TRUNCATE ON equipment_translation FOR EACH STATEMENT EXECUTE FUNCTION protect_catalog_taxonomy();
--> statement-breakpoint
-- Revalidate persisted publication data and existing taxonomy on upgrade.
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM muscle_translation WHERE NOT meaningful_exercise_text(label))
 OR EXISTS (SELECT 1 FROM equipment_translation WHERE NOT meaningful_exercise_text(label)) THEN
  RAISE EXCEPTION 'Repair empty taxonomy labels before upgrading' USING ERRCODE = '23514';
 END IF;
END $$;
--> statement-breakpoint
UPDATE exercise SET updated_at = updated_at WHERE status = 'published';
