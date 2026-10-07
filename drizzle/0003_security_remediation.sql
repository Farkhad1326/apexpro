ALTER TABLE "security_audit" DROP CONSTRAINT "audit_operation";--> statement-breakpoint
DROP INDEX "two_factor_secret_idx";--> statement-breakpoint
DROP INDEX "verification_identifier_idx";--> statement-breakpoint
ALTER TABLE "security_audit" ADD CONSTRAINT "audit_operation" CHECK ("security_audit"."operation" in ('sessions.revoked', 'account.suspended', 'password.changed', 'password.reset', 'mfa.disabled'));