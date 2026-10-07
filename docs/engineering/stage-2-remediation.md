# Stage 2 security remediation completion

**Historical remediation report.** The subsequent independent review found concurrency and rollback-accounting gaps in this implementation. Current corrections and final verification are recorded in [Final concurrency and security corrections](stage-2-final-corrections.md). The historical verdict and limiter rollback behavior below are superseded.

Verdict: **PASS WITH NOTES**. B1 is resolved through a transaction covering the full authentication operation, per-user serialization and verification of the exact credential hash read by Better Auth. All required gates passed against the final implementation. Changes remain uncommitted for human review; no Stage 3 work was started.

## 1. Root causes and disposition

| Finding | Root cause                                                                                                                                            | Remediation                                                                                                                                                                                                                      |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1      | Library credential writes and APEX revocation hooks were separate commits; login could verify an old hash before reset and issue a session afterward. | One explicit transaction owns the vendor instance and every hook. Per-user locks cover credential validation through issuance; stale hashes are rejected after locking. Deletion/audit failure rolls back the credential change. |
| M1      | Suspension trusted a pre-lock Actor snapshot.                                                                                                         | Acquire the administrative lock, lock the caller, resolve a new Actor and recheck every required policy before touching the target. Role mutations participate through a database trigger.                                       |
| M2      | Provider work was awaited during account-dependent request paths; resend provider errors escaped publicly.                                            | Collect messages during the transaction and schedule dispatch only after commit through Next.js `after()`. Provider latency/failure cannot alter the reset/resend response.                                                      |
| M3      | Public revoke-all invoked Better Auth directly; credential/MFA lifecycle changes had no durable events.                                               | Public revoke-all invokes the authorized APEX service. Password change/reset and MFA disable require audit events in their mutation transaction.                                                                                 |
| m1      | Same-second JWT generation could recreate the same consumed claim.                                                                                    | Email random 256-bit opaque tokens. Database claims bind user ID, email and expiry; redemption consumes once before entering the vendor lifecycle.                                                                               |
| m2      | Vendor logging was disabled while delivery errors could be swallowed.                                                                                 | Actual deferred dispatch emits safe `email.send` success/failure envelopes. No raw provider error or recipient is accepted by logging.                                                                                           |
| m3      | Unique identifier already supplied its index; encrypted-secret lookup index had no caller.                                                            | Drop both indexes in an appended generated migration.                                                                                                                                                                            |

## 2. Files changed by remediation

These are additions/edits within the existing uncommitted Stage 2 work, not a claim that the original implementation was committed:

- `src/db/client.ts`, `src/db/schema/identity.ts`
- `src/server/auth/actor.ts`, `create-auth.ts`, `http.ts`, `runtime.ts`, new `rate-limit.ts`
- `src/server/identity/repository.ts`, `security-service.ts`
- `tests/integration/identity.test.ts`
- `drizzle/0003_security_remediation.sql`, `0004_authority_serialization.sql`
- `drizzle/meta/0003_snapshot.json`, `0004_snapshot.json`, `_journal.json`
- `docs/engineering/identity-foundation.md`, `stage-2-completion.md`, this report

No package versions, Better Auth internals, product UI or fitness domains were changed. The previous completion report is explicitly marked historical and superseded.

## 3. Exact B1 design

The APEX auth facade exposes an HTTP handler and a read-only server `getSession` API. It does not expose raw Better Auth mutation APIs. Each call opens a Drizzle transaction and constructs the official Better Auth Drizzle adapter against that transaction. Hooks, password callbacks, token consumption, session operations and audit writes use the same transaction connection. Vendor nested transactions become PostgreSQL savepoints.

The password verification callback identifies the intended credential account, obtains `FOR UPDATE` on its `auth_user` row, then re-reads the account hash. It compares that current hash with the exact hash supplied by Better Auth before invoking native Argon2 verification. A stale hash fails; no current generation is attached after verifying an old credential. The user lock remains held through session issuance or MFA challenge creation and commit. Session creation obtains the same user lock and rechecks ACTIVE status.

Password reset resolves its hashed token subject and acquires the user lock before the library consumes/rechecks the token. Session-authenticated operations acquire the user lock and re-read the current session/status/lifetime. MFA challenge completion resolves and locks its subject before the plugin re-reads and consumes the challenge.

Password change/reset and MFA disable delete sessions and pending password-authenticated challenges within the transaction. Required audit writes share that transaction. A vendor 5xx response also causes rollback, even when Better Auth converted a thrown database error into a Response. Cookies and email tasks are returned/scheduled only after successful commit.

**Failure semantics:** if physical session deletion or auditing fails, the credential/MFA change does not commit and the request fails with a safe dependency response. The old credential and old sessions can remain valid because the change was rolled back, never because a committed change left authorized stale sessions. This is the rigorously equivalent serialization/atomicity strategy chosen instead of a security epoch.

## 4. Why stale-credential races are closed

There are two orders for operations on one user:

1. Login locks first: it revalidates the current hash and commits its session/challenge before releasing the lock. Reset/change then acquires the lock and invalidates that newly issued session/challenge together with all older ones.
2. Reset/change locks first: it changes the credential and invalidates sessions/challenges before committing. Login then acquires the lock and detects that its captured hash differs from the current account hash. It refuses issuance. A pending MFA completion re-reads its deleted challenge and likewise fails.

Different users do not share an authentication lock. Administrative/role changes additionally share a short administrative critical section. No password plaintext, password hash or session token is used as a public authority field.

This guarantee covers the currently exposed routes and facade. Future credential writers/session-issuance paths must use this boundary and locking discipline; direct SQL credential edits by an owner are outside the runtime contract. Better Auth upgrades require rerunning these integration contracts.

## 5. Failure and concurrency tests

The real PostgreSQL suite grew from 21 to **40 cases**, retaining existing scenarios and adding 19 regressions. Existing rate-limit coverage also gained concurrent rollover assertions.

New coverage includes:

- Password change and reset each execute their credential path, encounter an injected real PostgreSQL session-delete trigger failure, return failure without cookies, preserve the rolled-back credential/session state and successfully retry.
- A captured old-password hash waits while reset commits; the pending login is then rejected and creates no session.
- Successful old-password verification holds the user lock while reset or password change waits in PostgreSQL; after issuance completes, the waiting mutation invalidates that session.
- Pending MFA challenges are invalidated by reset, including a challenge completion paused after its subject lookup but before its user lock. Fresh password-plus-recovery authentication still succeeds.
- MFA disable rolls back enrollment/assurance on deletion failure; success invalidates earlier sessions and pending challenges and creates its audit event.
- Required audit insertion failure rolls back reset, token consumption and revocation; retry succeeds.
- Public revoke-all writes its durable event and refuses reuse of the revoked caller.
- A queued privileged caller loses role, session, account status, email verification, MFA assurance or recent-auth age while waiting for the administration lock; each mutation is denied without changing/auditing the target.
- Competing SUPERADMIN suspensions leave one active administrator. Removing the final active SUPERADMIN role fails at the database boundary.
- Provider failure produces the same reset/resend public responses for eligible and missing accounts; dispatch has not started before response completion, and deferred failures emit safe logs.
- Concurrent verification has one winner. Concurrent resends use distinct token identities, replay remains rejected and an email change invalidates the old subject-bound link.
- Concurrent limiter first insertion and window rollover each allow exactly ten of twelve login requests and deny two.

Synchronization uses injected Promise barriers and PostgreSQL lock-wait observation, not arbitrary timing sleeps. Failure fixtures exist only in UUID-named disposable PostgreSQL databases. No repository/auth/database implementation is mocked; only delivery and deterministic scheduling seams are injected.

## 6. Privileged Actor and transaction changes

Suspension re-reads the caller's session, ACTIVE status, email verification, current roles, MFA state/timestamp and authentication timestamp after acquiring its locks. Permission and recent-auth decisions use this new Actor. Target checks, last-SUPERADMIN count, suspension, revocation and audit remain transactional.

Role INSERT/UPDATE/DELETE now obtains the same administrative lock and ordered parent-user locks. Deleting/reassigning the final active SUPERADMIN role is rejected. Public role administration remains deferred; this is enforcement for the existing identity invariant, not a new role-management feature. Future authority mutations must follow administrative-then-user ordering and preserve the invariant.

## 7. Enumeration and delivery behavior

The existing email boundary and Resend adapter remain. During auth processing, callbacks only collect dispatch messages. After commit, production schedules them with Next.js `after()`, which supports request-lifecycle work rather than an untracked fire-and-forget promise. See [Next.js after documentation](https://nextjs.org/docs/app/api-reference/functions/after).

Provider response time, timeout and failure are outside the reset/resend response path and identity transaction. Known and unknown requests return the generic result when otherwise valid. Each actual delivery has its own safe success/failure log; request acceptance does not mean delivery succeeded. No automatic retry can duplicate a sensitive email.

Residual database-work/lock-contention timing differences remain. Perfect timing indistinguishability is not claimed. This is not a durable outbox: process termination can lose a scheduled dispatch; failed delivery requires resend. Production must support the framework's `after`/`waitUntil` lifecycle and monitor failed dispatch envelopes.

## 8. Durable audit lifecycle

Required operations are now `sessions.revoked`, `account.suspended`, `password.changed`, `password.reset` and `mfa.disabled`. Events contain only UUID actor/subject/request identifiers, operation and timestamp. Reset has no authenticated Actor, so `actor_id` is null.

Public revoke-all invokes the APEX authorization/revalidation service. Credential/MFA events and their required session invalidation share the complete auth transaction. Audit failure aborts the change. Ordinary request logs remain separate from durable history; routine session reads do not create audit rows. Passwords, hashes, tokens, reset URLs, TOTP secrets and recovery codes are never audit data.

## 9. Verification token changes

Each email gets a random 32-byte opaque token; only the SHA-256 identifier is stored. The claim value binds intended user ID and email, with a one-hour database expiry. Redemption locks that user, checks its current email, and consumes the unexpired claim atomically. It then uses the publicly exported Better Auth token generator to enter the standard verified-email lifecycle. The short-lived internal JWT is neither emailed nor persisted.

Resend never reuses a token identity or ignores a collision to recreate a consumed identity. Concurrent/repeated consumption has one winner per link. Changing email invalidates an earlier claim's subject binding. Verification still does not log in or change suspension status.

## 10. Schema, migrations and limiter

- `0003_security_remediation.sql` was generated from the updated schema: drops `two_factor_secret_idx` and redundant `verification_identifier_idx`, and extends the audit operation CHECK.
- `0004_authority_serialization.sql` was created through Drizzle's custom migration command, then filled with reviewed role-serialization and last-SUPERADMIN trigger SQL.
- Snapshots/journal retain the complete predecessor chain. Earlier migrations were not rewritten. Trigger SQL remains an explicit migration responsibility; snapshots model table structure.
- A supported Better Auth custom rate-limit storage uses atomic PostgreSQL UPSERT. This avoids a caught first-insert unique violation aborting the enclosing auth transaction. Route/plugin limits are still selected by Better Auth. Ordinary denied attempts commit their budget; dependency failures roll back the request transaction, including its limiter increment. Retention is deferred and documented.

## 11. Final quality gates

| Required gate              | Final result                                                                     |
| -------------------------- | -------------------------------------------------------------------------------- |
| `npm ci`                   | PASS against the pinned lockfile; normal network/cache access required           |
| `npm run typecheck`        | PASS                                                                             |
| `npm run lint`             | PASS; zero warnings                                                              |
| `npm run format:check`     | PASS                                                                             |
| `npm run test:run`         | PASS; 40 tests across six files                                                  |
| `npm run db:generate`      | PASS; no further schema changes                                                  |
| `npm run db:check`         | PASS                                                                             |
| `npm run db:migrate`       | PASS against a newly created local `apexpro_test_<UUID>` database                |
| `npm run test:integration` | PASS; 40 cases against PostgreSQL 17.11, 43.10 seconds test-run duration         |
| `npm run build`            | PASS; production Node auth route and public routes built without backend secrets |
| `npm run test:e2e`         | PASS; 15 Chromium tests against the completed production build, 15.1 seconds     |
| `npm audit --omit=dev`     | PASS; zero production vulnerabilities                                            |
| `git diff --check`         | PASS                                                                             |

Earlier interrupted/failed attempts are not counted as passes. Restricted npm resolution failed; automatic review initially cited the superseded read-only instruction, then accepted the current explicit `npm ci` authorization. Restricted loopback access and a Windows Vitest temporary-cache failure were rerun with appropriate process/network access. The first executing database run found two lookup regressions (throw versus null for invalid sessions); those were fixed and the complete final suite passed. Node's inherited NO_COLOR/FORCE_COLOR notices are not lint warnings. GitHub Actions itself was not dispatched.

## 12. Remaining security limitations

No B1 invariant remains knowingly unresolved or untested in the exposed paths. Guarantees assume the runtime uses this facade, the database owner does not bypass security triggers, and future writers obey the lock/transaction contract. A request-level Actor is still a snapshot; privileged mutations must revalidate within their own transaction.

Live Neon, Resend, trusted ingress/header rewriting and HTTPS/HSTS provisioning remain unverified. Missing ingress identity fails closed. Email delivery is lifecycle-tracked but not crash-durable, and residual database timing differences remain. Production deployment is not authorized or performed by this task.

## 13. Technical debt

Track scheduled expiry retention, deployment throughput/pool sizing and lock contention, safe operational alerting for failed dispatch, optional durable outbox if delivery requirements grow, auth-library upgrade contract checks, password hash upgrades, bootstrap/recovery operations, and the inherited development-tool advisories. `npm ci` reported five high development advisories; the production audit is clean. No audit fix, dependency churn or policy suppression was applied.

## 14. Git state

Branch remains `foundation/database-auth`; HEAD remains `538612d7e5328e640a0e9aadcf9d1abfb6d84a6a`. All original Stage 2 work and remediation remain uncommitted and unstaged. No commit, merge, reset, rebase, branch switch, discard or history rewrite occurred. Temporary PostgreSQL servers were stopped and disposable databases removed; ignored local test binaries remain.

## 15. Final verdict

**PASS WITH NOTES — ready for human security/architecture review.** The previously identified blocker and targeted major/minor findings have been remediated, with real failure/concurrency tests. Operational limitations above remain explicit. No commit or merge was performed.
