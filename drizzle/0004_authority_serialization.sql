-- Role changes participate in the same per-user lock as auth and privileged callers.
-- Ordered parent locks also cover an explicit reassignment of a role row.
CREATE FUNCTION serialize_role_authority() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(1329462608);
  IF TG_OP = 'INSERT' THEN
    PERFORM id FROM auth_user WHERE id = NEW.user_id FOR UPDATE;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM id FROM auth_user WHERE id = OLD.user_id FOR UPDATE;
    IF OLD.role = 'SUPERADMIN'
      AND EXISTS (SELECT 1 FROM auth_user WHERE id = OLD.user_id AND status = 'ACTIVE')
      AND (SELECT count(*) FROM user_role r JOIN auth_user u ON u.id = r.user_id WHERE r.role = 'SUPERADMIN' AND u.status = 'ACTIVE') <= 1 THEN
      RAISE EXCEPTION 'The last active SUPERADMIN cannot be removed';
    END IF;
    RETURN OLD;
  ELSE
    PERFORM id FROM auth_user WHERE id IN (OLD.user_id, NEW.user_id) ORDER BY id FOR UPDATE;
    IF OLD.role = 'SUPERADMIN' AND (NEW.role <> OLD.role OR NEW.user_id <> OLD.user_id)
      AND EXISTS (SELECT 1 FROM auth_user WHERE id = OLD.user_id AND status = 'ACTIVE')
      AND (SELECT count(*) FROM user_role r JOIN auth_user u ON u.id = r.user_id WHERE r.role = 'SUPERADMIN' AND u.status = 'ACTIVE') <= 1 THEN
      RAISE EXCEPTION 'The last active SUPERADMIN cannot be reassigned';
    END IF;
    RETURN NEW;
  END IF;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER serialize_role_authority BEFORE INSERT OR UPDATE OR DELETE ON user_role
FOR EACH ROW EXECUTE FUNCTION serialize_role_authority();
