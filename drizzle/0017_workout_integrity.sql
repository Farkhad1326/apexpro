-- Operators must pre-provision two isolated NOLOGIN owners and set the database
-- settings apexpro.workout_owner_role / apexpro.workout_cleanup_owner_role.
-- No role names, runtime identities or migration-login ownership are assumed.
DO $$
DECLARE n text; r pg_catalog.pg_roles; a text := current_setting('apexpro.workout_owner_role',true); b text := current_setting('apexpro.workout_cleanup_owner_role',true);
BEGIN
 IF a IS NULL OR b IS NULL OR a=b THEN RAISE EXCEPTION 'Dedicated workout function owners required'; END IF;
 FOREACH n IN ARRAY ARRAY[a,b] LOOP
  SELECT * INTO r FROM pg_catalog.pg_roles WHERE rolname=n;
  IF r.oid IS NULL OR r.rolsuper OR r.rolcanlogin OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls OR r.rolinherit OR EXISTS(SELECT 1 FROM pg_catalog.pg_auth_members WHERE member=r.oid) THEN
   RAISE EXCEPTION 'Unsafe workout function owner';
  END IF;
 END LOOP;
END $$;
--> statement-breakpoint
-- Validate any explicitly applied-0016 fixtures before accepting procedural guards.
-- Read-only audit: no repairs, lifecycle demotion, fabricated slots or counter resets.
DO $$
BEGIN
 IF EXISTS(SELECT 1 FROM public.workout_session p JOIN public.workout_owner_state o ON o.owner_id=p.owner_id WHERE NOT p.sets_initialized OR o.start_generation<=p.start_generation OR NOT EXISTS(SELECT 1 FROM public.planned_exercise pe WHERE pe.revision_id=p.revision_id AND pe.day_id=p.day_id) OR EXISTS(SELECT 1 FROM public.planned_exercise pe WHERE pe.revision_id=p.revision_id AND pe.day_id=p.day_id AND (pe.sets IS NULL OR (SELECT count(*) FROM public.workout_session_set s WHERE s.session_id=p.id AND s.planned_entry_id=pe.id)<>pe.sets))) THEN RAISE EXCEPTION 'Invalid preexisting workout initialization' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM public.workout_session p WHERE p.state='COMPLETED' AND (
  EXISTS(SELECT 1 FROM public.workout_session_set s WHERE s.session_id=p.id AND s.status='PENDING') OR
  NOT EXISTS(SELECT 1 FROM public.workout_session_set s WHERE s.session_id=p.id AND s.status='COMPLETED') OR
  (NOT p.skipped_sets_acknowledged AND EXISTS(SELECT 1 FROM public.workout_session_set s WHERE s.session_id=p.id AND s.status='SKIPPED'))
 )) THEN RAISE EXCEPTION 'Invalid preexisting workout completion' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM public.workout_mutation_receipt d WHERE d.outcome='DELETED' AND (EXISTS(SELECT 1 FROM public.workout_session p WHERE p.id=d.target_session_id) OR NOT EXISTS(SELECT 1 FROM public.workout_owner_state o WHERE o.owner_id=d.owner_id AND o.start_generation>=d.generation_after))) THEN RAISE EXCEPTION 'Invalid preexisting workout deletion evidence' USING ERRCODE='23514'; END IF;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.workout_initialize_owner(uid uuid) RETURNS bigint LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE g bigint;
BEGIN
 PERFORM id FROM public.auth_user WHERE id=uid FOR UPDATE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION 'Missing workout identity' USING ERRCODE='23503'; END IF;
 INSERT INTO public.workout_owner_state(owner_id) VALUES(uid) ON CONFLICT DO NOTHING;
 SELECT start_generation INTO g FROM public.workout_owner_state WHERE owner_id=uid FOR UPDATE NOWAIT;
 RETURN g;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.workout_owner_guard() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE allowed oid;
BEGIN
 IF TG_OP='DELETE' THEN
  IF EXISTS(SELECT 1 FROM public.auth_user WHERE id=OLD.owner_id) THEN RAISE EXCEPTION 'Persistent workout generation' USING ERRCODE='23514'; END IF;
  RETURN OLD;
 END IF;
 SELECT proowner INTO allowed FROM pg_catalog.pg_proc WHERE oid='public.workout_initialize_owner(uuid)'::regprocedure;
 IF (SELECT oid FROM pg_catalog.pg_roles WHERE rolname=current_user) <> allowed THEN RAISE EXCEPTION 'Protected workout generation' USING ERRCODE='42501'; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.start_generation<>0 THEN RAISE EXCEPTION 'Initial generation must be zero' USING ERRCODE='23514'; END IF;
 ELSE
  IF OLD.start_generation=9223372036854775807 OR NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.start_generation<>OLD.start_generation+1 THEN RAISE EXCEPTION 'Invalid generation advancement' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER workout_owner_protected BEFORE INSERT OR UPDATE OR DELETE ON public.workout_owner_state FOR EACH ROW EXECUTE FUNCTION public.workout_owner_guard();
--> statement-breakpoint
CREATE FUNCTION public.workout_advance_generation() RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE uid uuid; g bigint;
BEGIN
 uid:=CASE WHEN TG_OP='DELETE' THEN OLD.owner_id ELSE NEW.owner_id END;
 SELECT start_generation INTO g FROM public.workout_owner_state WHERE owner_id=uid FOR UPDATE NOWAIT;
 IF g IS NULL OR g=9223372036854775807 THEN RAISE EXCEPTION 'Workout generation exhausted' USING ERRCODE='23514'; END IF;
 IF TG_OP='INSERT' AND g<>NEW.start_generation THEN RAISE EXCEPTION 'Stale workout generation' USING ERRCODE='23514'; END IF;
 IF TG_OP='DELETE' AND NOT EXISTS(SELECT 1 FROM public.workout_mutation_receipt WHERE owner_id=uid AND target_session_id=OLD.id AND outcome='DELETED' AND generation_after=g+1) THEN RAISE EXCEPTION 'Missing deletion generation evidence' USING ERRCODE='23514'; END IF;
 UPDATE public.workout_owner_state SET start_generation=g+1 WHERE owner_id=uid;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER workout_generation_insert AFTER INSERT ON public.workout_session FOR EACH ROW EXECUTE FUNCTION public.workout_advance_generation();
--> statement-breakpoint
CREATE TRIGGER workout_generation_delete AFTER DELETE ON public.workout_session FOR EACH ROW EXECUTE FUNCTION public.workout_advance_generation();
--> statement-breakpoint
CREATE FUNCTION public.workout_session_guard() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE p public.training_program; r public.program_revision; g bigint; stamp timestamptz;
BEGIN
 IF TG_OP='INSERT' THEN
  g:=public.workout_initialize_owner(NEW.owner_id);
  IF g=9223372036854775807 OR g<>NEW.start_generation THEN RAISE EXCEPTION 'Stale or exhausted workout generation' USING ERRCODE='23514'; END IF;
  IF NEW.state<>'IN_PROGRESS' OR NEW.version<>1 OR NEW.sets_initialized OR NEW.ended_at IS NOT NULL OR NEW.skipped_sets_acknowledged THEN RAISE EXCEPTION 'Invalid initial workout state' USING ERRCODE='23514'; END IF;
  IF EXISTS(SELECT 1 FROM public.workout_mutation_receipt WHERE target_session_id=NEW.id AND outcome='DELETED') THEN RAISE EXCEPTION 'Deleted workout identity' USING ERRCODE='23514'; END IF;
  SELECT * INTO p FROM public.training_program WHERE id=NEW.program_id AND owner_id=NEW.owner_id AND kind='personal' FOR UPDATE NOWAIT;
  SELECT * INTO r FROM public.program_revision WHERE id=NEW.revision_id AND program_id=NEW.program_id;
  IF p.id IS NULL OR p.status<>'active' OR r.id IS NULL OR NOT r.sealed OR r.version<>p.version OR NOT EXISTS(SELECT 1 FROM public.program_day WHERE revision_id=r.id AND id=NEW.day_id) THEN RAISE EXCEPTION 'Ineligible workout source' USING ERRCODE='23514'; END IF;
  PERFORM e.id FROM public.exercise e JOIN public.planned_exercise pe ON pe.exercise_id=e.id WHERE pe.revision_id=NEW.revision_id AND pe.day_id=NEW.day_id ORDER BY e.id FOR SHARE OF e NOWAIT;
  IF NOT EXISTS(SELECT 1 FROM public.planned_exercise WHERE revision_id=NEW.revision_id AND day_id=NEW.day_id) OR EXISTS(
   SELECT 1 FROM public.planned_exercise pe JOIN public.exercise e ON e.id=pe.exercise_id WHERE pe.revision_id=NEW.revision_id AND pe.day_id=NEW.day_id AND
   (e.status<>'published' OR pe.sets IS NULL OR (pe.tracking IN ('reps','load_reps','assisted_reps') AND pe.reps_min IS NULL) OR (pe.tracking IN ('duration','distance_duration') AND pe.duration_seconds IS NULL) OR (pe.tracking='distance_duration' AND pe.distance_meters IS NULL))
  ) THEN RAISE EXCEPTION 'Incomplete workout day' USING ERRCODE='23514'; END IF;
  stamp:=clock_timestamp(); NEW.started_at:=stamp; NEW.updated_at:=stamp;
  RETURN NEW;
 END IF;
 IF TG_OP='DELETE' THEN
  g:=public.workout_initialize_owner(OLD.owner_id);
  IF NOT OLD.sets_initialized OR OLD.state NOT IN ('COMPLETED','CANCELLED') OR g=9223372036854775807 OR NOT EXISTS(SELECT 1 FROM public.workout_mutation_receipt WHERE owner_id=OLD.owner_id AND target_session_id=OLD.id AND outcome='DELETED' AND generation_after=g+1) THEN RAISE EXCEPTION 'Invalid workout aggregate deletion' USING ERRCODE='23514'; END IF;
  RETURN OLD;
 END IF;
 IF OLD.state<>'IN_PROGRESS' THEN RAISE EXCEPTION 'Terminal workout is immutable' USING ERRCODE='23514'; END IF;
 IF (to_jsonb(NEW)-ARRAY['state','version','sets_initialized','updated_at','ended_at','skipped_sets_acknowledged']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['state','version','sets_initialized','updated_at','ended_at','skipped_sets_acknowledged']) THEN RAISE EXCEPTION 'Immutable workout source' USING ERRCODE='23514'; END IF;
 IF NOT OLD.sets_initialized THEN
  IF NOT NEW.sets_initialized OR NEW.version<>1 OR NEW.state<>'IN_PROGRESS' OR NEW.ended_at IS NOT NULL OR NEW.skipped_sets_acknowledged THEN RAISE EXCEPTION 'Invalid workout initialization seal' USING ERRCODE='23514'; END IF;
 ELSE
  IF NOT NEW.sets_initialized OR OLD.version=2147483647 OR NEW.version<>OLD.version+1 OR NEW.state NOT IN ('IN_PROGRESS','COMPLETED','CANCELLED') THEN RAISE EXCEPTION 'Invalid workout version or transition' USING ERRCODE='23514'; END IF;
  IF NEW.state='COMPLETED' AND (
   EXISTS(SELECT 1 FROM public.workout_session_set WHERE session_id=OLD.id AND status='PENDING') OR
   NOT EXISTS(SELECT 1 FROM public.workout_session_set WHERE session_id=OLD.id AND status='COMPLETED') OR
   (NOT NEW.skipped_sets_acknowledged AND EXISTS(SELECT 1 FROM public.workout_session_set WHERE session_id=OLD.id AND status='SKIPPED'))
  ) THEN RAISE EXCEPTION 'Unresolved workout completion' USING ERRCODE='23514'; END IF;
 END IF;
 stamp:=greatest(OLD.updated_at,clock_timestamp()); NEW.updated_at:=stamp;
 IF NEW.state IN ('COMPLETED','CANCELLED') THEN NEW.ended_at:=stamp; END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER workout_parent_guard BEFORE INSERT OR UPDATE OR DELETE ON public.workout_session FOR EACH ROW EXECUTE FUNCTION public.workout_session_guard();
--> statement-breakpoint
CREATE FUNCTION public.workout_set_guard() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE p public.workout_session; sid uuid; uid uuid;
BEGIN
 sid:=CASE WHEN TG_OP='DELETE' THEN OLD.session_id ELSE NEW.session_id END;
 uid:=CASE WHEN TG_OP='DELETE' THEN OLD.owner_id ELSE NEW.owner_id END;
 SELECT * INTO p FROM public.workout_session WHERE id=sid FOR NO KEY UPDATE NOWAIT;
 IF TG_OP='DELETE' THEN
  IF p.id IS NOT NULL OR NOT EXISTS(SELECT 1 FROM public.workout_mutation_receipt WHERE owner_id=uid AND target_session_id=sid AND outcome='DELETED') THEN RAISE EXCEPTION 'Only aggregate set deletion permitted' USING ERRCODE='23514'; END IF;
  RETURN OLD;
 END IF;
 IF p.id IS NULL OR p.owner_id<>uid OR p.state<>'IN_PROGRESS' THEN RAISE EXCEPTION 'Workout results are immutable or unavailable' USING ERRCODE='23514'; END IF;
 IF TG_OP='INSERT' THEN
  IF p.sets_initialized OR NEW.status<>'PENDING' OR NEW.reps IS NOT NULL OR NEW.load IS NOT NULL OR NEW.assistance IS NOT NULL OR NEW.load_unit IS NOT NULL OR NEW.duration_seconds IS NOT NULL OR NEW.distance_meters IS NOT NULL THEN RAISE EXCEPTION 'Invalid planned slot initialization' USING ERRCODE='23514'; END IF;
 ELSE
  IF NOT p.sets_initialized OR (to_jsonb(NEW)-ARRAY['status','reps','load','assistance','load_unit','duration_seconds','distance_meters','updated_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','reps','load','assistance','load_unit','duration_seconds','distance_meters','updated_at']) THEN RAISE EXCEPTION 'Immutable workout slot identity' USING ERRCODE='23514'; END IF;
 END IF;
 NEW.updated_at:=greatest(p.updated_at,clock_timestamp()); RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER workout_child_guard BEFORE INSERT OR UPDATE OR DELETE ON public.workout_session_set FOR EACH ROW EXECUTE FUNCTION public.workout_set_guard();
--> statement-breakpoint
CREATE FUNCTION public.workout_observation_version() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE sid uuid;
BEGIN
 FOR sid IN SELECT DISTINCT session_id FROM changed_sets ORDER BY session_id LOOP
  UPDATE public.workout_session SET version=version+1 WHERE id=sid;
 END LOOP;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE TRIGGER workout_results_version AFTER UPDATE ON public.workout_session_set REFERENCING NEW TABLE AS changed_sets FOR EACH STATEMENT EXECUTE FUNCTION public.workout_observation_version();
--> statement-breakpoint
CREATE FUNCTION public.workout_final_session() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE p public.workout_session;
BEGIN
 SELECT * INTO p FROM public.workout_session WHERE id=NEW.id;
 IF p.id IS NULL THEN
  IF NOT EXISTS(SELECT 1 FROM public.workout_mutation_receipt d JOIN public.workout_owner_state o ON o.owner_id=d.owner_id WHERE d.owner_id=NEW.owner_id AND d.target_session_id=NEW.id AND d.outcome='DELETED' AND o.start_generation>=d.generation_after) THEN RAISE EXCEPTION 'Missing workout without deletion evidence' USING ERRCODE='23514'; END IF;
  RETURN NULL;
 END IF;
 IF NOT p.sets_initialized OR EXISTS(
  SELECT 1 FROM public.planned_exercise pe WHERE pe.revision_id=p.revision_id AND pe.day_id=p.day_id AND
  (pe.sets IS NULL OR (SELECT count(*) FROM public.workout_session_set s WHERE s.session_id=p.id AND s.planned_entry_id=pe.id)<>pe.sets)
 ) THEN RAISE EXCEPTION 'Incomplete workout slot population' USING ERRCODE='23514'; END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER workout_initialized AFTER INSERT OR UPDATE ON public.workout_session DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.workout_final_session();
--> statement-breakpoint
CREATE FUNCTION public.workout_receipt_guard() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE p public.workout_session; g bigint; cleanup_owner oid; stamp timestamptz;
BEGIN
 IF TG_OP='UPDATE' THEN RAISE EXCEPTION 'Immutable workout receipt' USING ERRCODE='23514'; END IF;
 IF TG_OP='DELETE' THEN
  IF OLD.outcome='APPLIED' AND NOT EXISTS(SELECT 1 FROM public.workout_session WHERE id=OLD.live_session_id) AND EXISTS(SELECT 1 FROM public.workout_mutation_receipt WHERE owner_id=OLD.owner_id AND target_session_id=OLD.target_session_id AND outcome='DELETED') THEN RETURN OLD; END IF;
  SELECT proowner INTO cleanup_owner FROM pg_catalog.pg_proc WHERE oid='public.workout_cleanup_receipts(uuid,integer)'::regprocedure;
  IF (SELECT oid FROM pg_catalog.pg_roles WHERE rolname=current_user)=cleanup_owner AND OLD.retain_until<=clock_timestamp() THEN RETURN OLD; END IF;
  RAISE EXCEPTION 'Protected workout receipt deletion' USING ERRCODE='42501';
 END IF;
 SELECT * INTO p FROM public.workout_session WHERE id=NEW.target_session_id AND owner_id=NEW.owner_id FOR UPDATE NOWAIT;
 IF p.id IS NULL OR NOT p.sets_initialized THEN RAISE EXCEPTION 'Receipt requires initialized owner workout' USING ERRCODE='23514'; END IF;
 stamp:=clock_timestamp();
 IF NEW.ticket_issued_at>stamp OR NEW.ticket_expires_at<=stamp THEN RAISE EXCEPTION 'Expired or future workout ticket' USING ERRCODE='23514'; END IF;
 NEW.created_at:=stamp;
 IF NEW.outcome='DELETED' THEN
  g:=public.workout_initialize_owner(NEW.owner_id);
  IF p.state NOT IN ('COMPLETED','CANCELLED') OR g=9223372036854775807 OR NEW.generation_after IS DISTINCT FROM g+1 THEN RAISE EXCEPTION 'Invalid deletion receipt' USING ERRCODE='23514'; END IF;
  NEW.retain_until:=greatest(NEW.ticket_expires_at,stamp+interval '24 hours');
 ELSE
  IF NEW.live_session_id IS DISTINCT FROM p.id OR NEW.result_version IS DISTINCT FROM p.version OR NEW.result_state IS DISTINCT FROM p.state OR
   (NEW.operation='START' AND (p.version<>1 OR p.state<>'IN_PROGRESS' OR NEW.generation_after IS DISTINCT FROM p.start_generation+1)) OR
   (NEW.operation='SAVE' AND p.state<>'IN_PROGRESS') OR (NEW.operation='COMPLETE' AND p.state<>'COMPLETED') OR (NEW.operation='CANCEL' AND p.state<>'CANCELLED')
  THEN RAISE EXCEPTION 'Invalid applied workout receipt' USING ERRCODE='23514'; END IF;
  NEW.retain_until:=greatest(NEW.ticket_expires_at,stamp);
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER workout_receipt_protected BEFORE INSERT OR UPDATE OR DELETE ON public.workout_mutation_receipt FOR EACH ROW EXECUTE FUNCTION public.workout_receipt_guard();
--> statement-breakpoint
CREATE FUNCTION public.workout_final_receipt() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE r public.workout_mutation_receipt;
BEGIN
 SELECT * INTO r FROM public.workout_mutation_receipt WHERE owner_id=NEW.owner_id AND request_id=NEW.request_id;
 IF r.request_id IS NULL THEN
  IF NEW.outcome<>'APPLIED' OR NOT EXISTS(SELECT 1 FROM public.workout_mutation_receipt WHERE owner_id=NEW.owner_id AND target_session_id=NEW.target_session_id AND outcome='DELETED') THEN RAISE EXCEPTION 'Missing workout receipt evidence' USING ERRCODE='23514'; END IF;
 ELSIF r.outcome='DELETED' THEN
  IF EXISTS(SELECT 1 FROM public.workout_session WHERE id=r.target_session_id) OR NOT EXISTS(SELECT 1 FROM public.workout_owner_state WHERE owner_id=r.owner_id AND start_generation>=r.generation_after) THEN RAISE EXCEPTION 'Deletion receipt requires absent aggregate and advanced generation' USING ERRCODE='23514'; END IF;
 ELSE
  IF NOT EXISTS(SELECT 1 FROM public.workout_session WHERE owner_id=r.owner_id AND id=r.live_session_id) THEN RAISE EXCEPTION 'Missing live receipt aggregate' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER workout_receipt_consistent AFTER INSERT ON public.workout_mutation_receipt DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.workout_final_receipt();
--> statement-breakpoint
CREATE FUNCTION public.workout_cleanup_receipts(uid uuid, batch integer DEFAULT 100) RETURNS integer LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO pg_catalog,public,pg_temp AS $$
DECLARE n integer;
BEGIN
 IF batch NOT BETWEEN 1 AND 1000 OR batch IS NULL THEN RAISE EXCEPTION 'Invalid cleanup batch' USING ERRCODE='23514'; END IF;
 PERFORM id FROM public.auth_user WHERE id=uid FOR UPDATE;
 WITH eligible AS (SELECT owner_id,request_id FROM public.workout_mutation_receipt WHERE owner_id=uid AND retain_until<=clock_timestamp() ORDER BY retain_until,request_id LIMIT batch FOR UPDATE), removed AS (
  DELETE FROM public.workout_mutation_receipt r USING eligible e WHERE r.owner_id=e.owner_id AND r.request_id=e.request_id AND r.retain_until<=clock_timestamp() RETURNING 1
 ) SELECT count(*) INTO n FROM removed;
 RETURN n;
END $$;
--> statement-breakpoint
CREATE FUNCTION public.workout_no_truncate() RETURNS trigger LANGUAGE plpgsql VOLATILE SET search_path TO pg_catalog,public,pg_temp AS $$
BEGIN RAISE EXCEPTION 'Protected workout structures cannot be truncated' USING ERRCODE='23514'; END $$;
--> statement-breakpoint
CREATE TRIGGER workout_owner_no_truncate BEFORE TRUNCATE ON public.workout_owner_state EXECUTE FUNCTION public.workout_no_truncate();
--> statement-breakpoint
CREATE TRIGGER workout_parent_no_truncate BEFORE TRUNCATE ON public.workout_session EXECUTE FUNCTION public.workout_no_truncate();
--> statement-breakpoint
CREATE TRIGGER workout_set_no_truncate BEFORE TRUNCATE ON public.workout_session_set EXECUTE FUNCTION public.workout_no_truncate();
--> statement-breakpoint
CREATE TRIGGER workout_receipt_no_truncate BEFORE TRUNCATE ON public.workout_mutation_receipt EXECUTE FUNCTION public.workout_no_truncate();
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.workout_initialize_owner(uuid),public.workout_advance_generation(),public.workout_cleanup_receipts(uuid,integer) FROM PUBLIC;
--> statement-breakpoint
REVOKE TRUNCATE ON public.workout_owner_state,public.workout_session,public.workout_session_set,public.workout_mutation_receipt FROM PUBLIC;
--> statement-breakpoint
DO $$
DECLARE a text:=current_setting('apexpro.workout_owner_role'); b text:=current_setting('apexpro.workout_cleanup_owner_role');
BEGIN
 -- Identifier formatting is only migration-time trusted provisioning, never runtime input.
 EXECUTE format('GRANT USAGE ON SCHEMA public TO %I,%I',a,b);
 EXECUTE format('GRANT SELECT(id) ON public.auth_user TO %I,%I',a,b);
 EXECUTE format('GRANT SELECT ON public.workout_owner_state TO %I',a);
 EXECUTE format('GRANT SELECT(owner_id,target_session_id,outcome,generation_after) ON public.workout_mutation_receipt TO %I',a);
 EXECUTE format('GRANT SELECT(id) ON public.workout_session TO %I',b);
 EXECUTE format('GRANT SELECT(owner_id,request_id,retain_until,target_session_id,outcome) ON public.workout_mutation_receipt TO %I',b);
 EXECUTE format('GRANT UPDATE(id) ON public.auth_user TO %I,%I',a,b);
 EXECUTE format('GRANT INSERT,UPDATE ON public.workout_owner_state TO %I',a);
 EXECUTE format('GRANT DELETE ON public.workout_mutation_receipt TO %I',b);
 -- PostgreSQL SELECT FOR UPDATE needs a column UPDATE privilege; the immutable
 -- receipt guard still rejects every actual UPDATE by this role.
 EXECUTE format('GRANT UPDATE(request_id) ON public.workout_mutation_receipt TO %I',b);
 EXECUTE format('ALTER FUNCTION public.workout_initialize_owner(uuid) OWNER TO %I',a);
 EXECUTE format('ALTER FUNCTION public.workout_advance_generation() OWNER TO %I',a);
 EXECUTE format('ALTER FUNCTION public.workout_cleanup_receipts(uuid,integer) OWNER TO %I',b);
END $$;
