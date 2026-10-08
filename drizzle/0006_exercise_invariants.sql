-- Identity survives editorial updates, archive and future history references.
CREATE FUNCTION protect_exercise_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('DELETE', 'TRUNCATE') THEN
    RAISE EXCEPTION 'Exercise identity must be archived, never deleted' USING ERRCODE = '23514';
  END IF;
  IF NEW.id <> OLD.id OR NEW.code <> OLD.code OR NEW.created_at <> OLD.created_at
    OR (OLD.first_published_at IS NOT NULL AND (NEW.slug <> OLD.slug OR NEW.first_published_at IS DISTINCT FROM OLD.first_published_at)) THEN
    RAISE EXCEPTION 'Immutable exercise identity' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER exercise_identity_guard BEFORE UPDATE OR DELETE ON exercise FOR EACH ROW EXECUTE FUNCTION protect_exercise_identity();
--> statement-breakpoint
CREATE TRIGGER exercise_truncate_guard BEFORE TRUNCATE ON exercise FOR EACH STATEMENT EXECUTE FUNCTION protect_exercise_identity();
--> statement-breakpoint
-- Deferred checks inspect the transaction's final state, after relationship replacement.
CREATE FUNCTION enforce_exercise_publication() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target uuid; item exercise%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'exercise' THEN target := NEW.id;
  ELSE target := COALESCE(NEW.exercise_id, OLD.exercise_id); END IF;
  SELECT * INTO item FROM exercise WHERE id = target;
  IF item.status <> 'published' THEN RETURN NULL; END IF;
  IF NOT item.editorial_approved OR item.reviewed_by IS NULL OR item.reviewed_at IS NULL
    OR item.first_published_at IS NULL OR btrim(item.provenance) = '' OR cardinality(item.sources) = 0
    OR EXISTS (SELECT 1 FROM unnest(item.sources) s WHERE s NOT LIKE 'https://%')
    OR (SELECT count(*) FROM exercise_translation WHERE exercise_id = target AND approved
      AND btrim(name) <> '' AND btrim(description) <> '' AND btrim(cautions) <> ''
      AND cardinality(instructions) >= 2
      AND NOT EXISTS (SELECT 1 FROM unnest(instructions) s WHERE btrim(s) = '')) <> 2
    OR NOT EXISTS (SELECT 1 FROM exercise_muscle WHERE exercise_id = target AND role = 'primary')
    OR (item.resistance IN ('external','assisted') AND NOT EXISTS (SELECT 1 FROM exercise_equipment WHERE exercise_id = target AND configuration > 0))
    OR (item.tracking = 'load_reps' AND item.resistance <> 'external')
    OR (item.tracking = 'assisted_reps' AND item.resistance <> 'assisted')
    OR (item.resistance = 'assisted' AND item.tracking <> 'assisted_reps')
    OR EXISTS (SELECT 1 FROM exercise_equipment a JOIN exercise_equipment b ON a.exercise_id = b.exercise_id AND a.equipment_code = b.equipment_code WHERE a.exercise_id = target AND a.configuration = 0 AND b.configuration > 0)
    OR EXISTS (SELECT 1 FROM exercise_muscle m WHERE m.exercise_id = target AND (SELECT count(*) FROM muscle_translation t WHERE t.code = m.muscle_code AND btrim(t.label) <> '') <> 2)
    OR EXISTS (SELECT 1 FROM exercise_equipment e WHERE e.exercise_id = target AND (SELECT count(*) FROM equipment_translation t WHERE t.code = e.equipment_code AND btrim(t.label) <> '') <> 2)
  THEN RAISE EXCEPTION 'Incomplete exercise publication' USING ERRCODE = '23514'; END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER exercise_publication_guard AFTER INSERT OR UPDATE ON exercise DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_exercise_publication();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER exercise_translation_publication_guard AFTER INSERT OR UPDATE OR DELETE ON exercise_translation DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_exercise_publication();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER exercise_muscle_publication_guard AFTER INSERT OR UPDATE OR DELETE ON exercise_muscle DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_exercise_publication();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER exercise_equipment_publication_guard AFTER INSERT OR UPDATE OR DELETE ON exercise_equipment DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_exercise_publication();
--> statement-breakpoint
-- Small versioned taxonomy; groups are explicitly named as groups.
INSERT INTO muscle (code) VALUES ('quadriceps'), ('gluteus-maximus'), ('hamstrings'), ('abdominals'), ('spinal-extensors'), ('pectoralis-major'), ('triceps-brachii'), ('anterior-deltoid'), ('latissimus-dorsi'), ('biceps-brachii'), ('scapular-retractors');
--> statement-breakpoint
INSERT INTO muscle_translation (code, locale, label) VALUES
('quadriceps','en','Quadriceps group'), ('quadriceps','az','Budun dördbaşlı əzələ qrupu'),
('gluteus-maximus','en','Gluteus maximus'), ('gluteus-maximus','az','Böyük sağrı əzələsi'),
('hamstrings','en','Hamstring group'), ('hamstrings','az','Budun arxa əzələ qrupu'),
('abdominals','en','Abdominal muscle group'), ('abdominals','az','Qarın əzələləri qrupu'),
('spinal-extensors','en','Spinal extensor group'), ('spinal-extensors','az','Onurğanı açan əzələlər qrupu'),
('pectoralis-major','en','Pectoralis major'), ('pectoralis-major','az','Böyük döş əzələsi'),
('triceps-brachii','en','Triceps brachii'), ('triceps-brachii','az','Bazu üçbaşlı əzələsi'),
('anterior-deltoid','en','Anterior deltoid'), ('anterior-deltoid','az','Deltayabənzər əzələnin ön hissəsi'),
('latissimus-dorsi','en','Latissimus dorsi'), ('latissimus-dorsi','az','Kürəyin enli əzələsi'),
('biceps-brachii','en','Biceps brachii'), ('biceps-brachii','az','Bazu ikibaşlı əzələsi'),
('scapular-retractors','en','Scapular retractor group'), ('scapular-retractors','az','Kürək sümüklərini yaxınlaşdıran əzələlər qrupu');
--> statement-breakpoint
INSERT INTO equipment (code) VALUES ('dumbbell'), ('kettlebell'), ('pull-up-bar'), ('resistance-band'), ('mat');
--> statement-breakpoint
INSERT INTO equipment_translation (code, locale, label) VALUES
('dumbbell','en','Dumbbell(s)'), ('dumbbell','az','Qantel(lər)'),
('kettlebell','en','Kettlebell'), ('kettlebell','az','Girya'),
('pull-up-bar','en','Pull-up bar'), ('pull-up-bar','az','Turnik'),
('resistance-band','en','Resistance band'), ('resistance-band','az','Müqavimət lenti'),
('mat','en','Exercise mat'), ('mat','az','Məşq döşəyi');
