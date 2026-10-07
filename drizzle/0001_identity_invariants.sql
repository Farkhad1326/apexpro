-- USER assignment belongs to the same PostgreSQL statement/transaction as signup.
CREATE FUNCTION initialize_user_authority() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO user_role (user_id, role) VALUES (NEW.id, 'USER');
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER initialize_user_authority AFTER INSERT ON auth_user
FOR EACH ROW EXECUTE FUNCTION initialize_user_authority();
--> statement-breakpoint
-- Application connections may append audit events, but cannot change recorded history.
-- A database owner can still change schema: production runtime credentials must not be owners.
CREATE FUNCTION reject_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Security audit history is append-only';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER security_audit_immutable BEFORE UPDATE OR DELETE ON security_audit
FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();
--> statement-breakpoint
CREATE TRIGGER security_audit_no_truncate BEFORE TRUNCATE ON security_audit
FOR EACH STATEMENT EXECUTE FUNCTION reject_audit_mutation();
