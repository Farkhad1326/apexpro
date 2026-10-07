# Stage 2: persistence and identity

APEXPRO remains a Next.js Node.js modular monolith. The nonlocalized `/api/auth/[...all]` adapter delegates identity protocols to Better Auth. Product application services consume the APEX Actor and focused repositories; they do not consume Better Auth rows. No product domain or production authentication UI is included.

The current security design includes the targeted [Stage 2 remediation](stage-2-remediation.md) and [final concurrency and security corrections](stage-2-final-corrections.md). The original completion report and remediation verdict predate the final review.

## Dependencies and compatibility

Direct runtime additions: `better-auth` 1.7.7, `@better-auth/drizzle-adapter` 1.7.7, `drizzle-orm` 0.45.3, `pg` 8.23.1, `@node-rs/argon2` 2.2.2. Development additions: `drizzle-kit` 0.31.11, `@types/pg` 8.23.1, `tsx` 4.23.15 and `@better-auth/utils` 0.4.2 (official OTP utility for tests). Better Auth's published peer ranges include Next 16, React 19, Vitest 5, Drizzle ORM 0.45.3 and Kit 0.31.11. Existing framework pins remain unchanged. A scoped esbuild 0.28.2 override replaces the vulnerable esbuild nested under Kit's legacy loader; generation/check/migration must continue to pass with it.

Official references used and checked against installed 1.7.7 source: [Drizzle adapter](https://better-auth.com/docs/adapters/drizzle), [email/password](https://better-auth.com/docs/authentication/email-password), [hooks](https://better-auth.com/docs/concepts/hooks), [sessions](https://better-auth.com/docs/concepts/session-management), [two factor](https://better-auth.com/docs/plugins/2fa), [rate limiting](https://better-auth.com/docs/concepts/rate-limit), [Drizzle configuration](https://orm.drizzle.team/docs/drizzle-config-file), [Argon2 bindings](https://github.com/napi-rs/node-rs/tree/main/packages/argon2).

## PostgreSQL and migrations

`pg` uses standard PostgreSQL TCP connections, bounded pools (five connections per application instance), connection timeouts and genuine transactions. It supports Neon pooled runtime endpoints without tying repositories to a Neon API. Size pools with deployment concurrency; a pool is per instance, not global across a deployment. There are no startup migrations. Repositories and database code import `server-only`; pure contracts live under `src/lib`.

Connection purposes are deliberately separate:

| Variable              | Purpose                                                                     |
| --------------------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`        | Pooled application runtime URL                                              |
| `DATABASE_DIRECT_URL` | Explicit direct migration/admin URL; no runtime fallback                    |
| `DATABASE_TEST_URL`   | Isolated local PostgreSQL integration-test base database; no other fallback |

Production backend and migration configuration require TLS (`sslmode=require`, `verify-ca` or `verify-full`); use Neon-provided TLS settings, preferably `verify-full`. Do not disable certificate validation. Give runtime credentials only necessary table/sequence privileges; migration credentials own DDL. Production provisioning, credential creation and migrations remain explicit human operations.

`drizzle.config.ts` selects PostgreSQL, `src/db/schema/identity.ts` and `drizzle/`. `db:generate` and `db:check` need no database credentials. `db:migrate` uses only `DATABASE_DIRECT_URL` and the official node-postgres migrator, in a transaction. It reports a safe generic failure rather than printing credentials or SQL diagnostics. CLI commands use the `react-server` Node condition and pinned tsx where necessary to honor server-only modules and the `@/*` alias. Shell/CI must supply variables; scripts do not implicitly load `.env.local` (Next does for the application).

Conventions: UUID keys; timestamptz instants; explicit FK actions; created/updated timestamps on mutable auth records; unique normalized email, provider/account pair, session token, verification identifier and per-user role assignment. Better Auth owns auth timestamps. Suspension explicitly updates its timestamp and uses transactional locking instead of a version field. There is no speculative JSONB or generic entity/repository framework.

Tables:

- `auth_user`: normalized email, display name, verification, ACTIVE/SUSPENDED, MFA enrollment flag.
- `auth_account`: Better Auth credential/provider records (Argon2 password hashes).
- `auth_session`: opaque token, expiry, creation, update, IP/user agent and server-only second-factor timestamp.
- `auth_verification`: reset/challenge lifecycle plus hashed single-use email-verification claims.
- `auth_two_factor`: plugin-encrypted TOTP secrets, encrypted recovery codes, enrollment and bounded lockout state.
- `user_role`: USER/ADMIN/SUPERADMIN assignments, grant time and optional granting actor.
- `auth_rate_limit`: PostgreSQL atomic request admission committed before the authentication transaction. APEX preserves the exposed vendor/plugin route limits and disables vendor counting to avoid duplicate admission.
- `security_audit`: append-only suspension, revocation, password and MFA-removal records with safe UUID identifiers.

Migration history:

1. `0000_optimal_carlie_cooper.sql`: eight tables, two enums, constraints and lookup indexes.
2. `0001_identity_invariants.sql`: atomic USER initialization trigger and audit UPDATE/DELETE/TRUNCATE rejection triggers.
3. `0002_broken_dakota_north.sql`: PostgreSQL UUID defaults required by Better Auth's UUID mode.
4. `0003_security_remediation.sql`: removes two unnecessary indexes and extends the audit operation CHECK.
5. `0004_authority_serialization.sql`: role mutation locking and last-active-SUPERADMIN removal/reassignment protection.

The third migration corrects an integration-discovered omission without rewriting the preceding migrations. Remediation appends migrations without editing that history. Review includes normalized email CHECK, FK deletion behavior, unique assignments, indexes, UUID defaults and append-only triggers. Auth credentials/sessions/MFA cascade on user deletion, but role/audit FKs restrict identity deletion so security history cannot silently disappear. Deletion UX is disabled. Database owners can bypass triggers by changing DDL: ownership separation is operationally necessary. Expired verification/session/rate-limit rows need a future scheduled retention policy. No automatic data cleanup job is provisioned. Custom trigger SQL is intentionally maintained in migrations; Drizzle snapshots describe the table schema, not these trigger bodies.

## Local database and integration suite

```sh
docker compose -f compose.test.yml up -d --wait
```

The Compose service pins PostgreSQL `17.11-bookworm`, binds only `127.0.0.1:55432`, uses a health check and ephemeral tmpfs storage. The documented password is local test data, never a production credential. PostgreSQL 17 is supported by Neon. On Windows without Docker, a local PostgreSQL 17 instance at that address is equivalent; no system service is required.

PowerShell:

```powershell
$env:DATABASE_TEST_URL = 'postgresql://apexpro_test:local-test-only@127.0.0.1:55432/apexpro_test'
npm run test:integration
```

POSIX shell:

```sh
DATABASE_TEST_URL=postgresql://apexpro_test:local-test-only@127.0.0.1:55432/apexpro_test npm run test:integration
```

The configured base database must exist and its test user must be able to create/drop databases. Each suite creates a UUID-named child database, proves it is empty, applies all committed migrations twice, runs against real PostgreSQL and drops only that child database. The base database is not reset. URLs must use an allowlisted local/service host and the `apexpro_test` name/prefix, contain no query overrides, and differ from runtime/direct targets (including loopback aliases). Remote/cloud test targets are refused. Missing configuration fails the test suite, never skips it. Test cleanup can leave a UUID-named child after an abrupt process kill; inspect the isolated instance before manually removing it. Database diagnostics on test failure contain test data only; production DB logging/access/retention must be configured securely.

CI retains every Stage 1 gate and adds a PostgreSQL 17.11 service, migration check, explicit base DB migration, fresh-child integration suite and production dependency audit. Only the migration step receives `DATABASE_DIRECT_URL`. Nothing deploys or migrates production. Browser tests remain production-build localization/accessibility smoke tests; identity flows run through the real HTTP Request/Response adapter and PostgreSQL, without a test auth UI.

## Identity protocols

`createIdentityAuth` is a server composition factory with injected database, canonical origin, secret, email delivery and trusted IP-header name. The runtime composes it lazily, allowing public builds/smoke pages without backend credentials. Auth requests fail closed with a safe 503 if required services/configuration are absent. Tests inject a capture adapter and never call Resend. The production adapter uses Resend's HTTP API behind the APEX email boundary, with a timeout and bilingual AZ/EN copy from message files. Local authentication needs a configured email adapter; there is deliberately no token-printing console transport.

Signup accepts only email, password, name, image, callbackURL and rememberMe. Authority fields are rejected. Better Auth normalizes email, and the database CHECK independently enforces normalization. A database trigger inserts USER inside the user creation statement, independent of callers/hooks. There are no production seeds or public role-management endpoints. Duplicate signup responses follow Better Auth's generic verification-required behavior.

Passwords use Argon2id through supported hooks: memory 65,536 KiB (64 MiB), time cost 3, parallelism 1, 32-byte output, random salt, Argon2 version 19. The library's ambient const enum is incompatible with isolatedModules, so the documented Argon2id discriminant `2` is used; tests assert the encoded PHC algorithm and parameters. Local Node 24 benchmark: five hashes 172–196 ms and five verifies 167–183 ms. Deployment CPU/memory and concurrency must be measured before traffic; rate limiting precedes HTTP password work. Passwords are 12–128 characters. Passwords and hashes never enter APEX logs or DTOs.

Verification is required before login and normal Actor resolution. The emailed token is a random 256-bit opaque value; only its SHA-256 identifier is stored. Its database claim binds user ID, email and one-hour expiry. Redemption locks the user, checks the current email against the claim and consumes it with DELETE/RETURNING. A fresh JWT from Better Auth's public generator enters its verified-email lifecycle only after this authoritative check; the JWT is never emailed or persisted. Resends create independent random identities, so they cannot re-arm a consumed link. Concurrent redemption has one winner. A failed verification after claim consumption can require resend, intentionally failing closed. Verification does not auto-login.

Reset requests return the same safe `{status:true}` for known/unknown emails. Tokens expire after 30 minutes and Better Auth atomically consumes them. Its supported `verification.storeIdentifier: "hashed"` option stores reset/challenge identifiers as SHA-256 hashes, not bearer tokens. APEX email-verification claims are independently hashed. Successful reset rejects the prior password and revokes every existing session. The official reset callback route is exposed for same-origin callback URLs; a future reset UI will consume the token and call POST `/reset-password`. No reset UI is built. Password change and MFA disable also revoke all sessions, requiring a new login. Per-request origin/CSRF protections remain explicitly enabled, including tests. Trusted origins contain only the configured canonical origin. Callback URLs use Better Auth validation, not unvalidated host/forwarded-header inference.

Every auth HTTP operation and the sole exposed server API (`getSession`) runs inside an explicit Drizzle transaction. Its Better Auth instance is constructed against that transaction, including all custom hooks. A 5xx vendor response aborts the transaction; no cookies or deferred email escape an aborted operation. Password verification finds the intended credential account, locks its user, re-reads the exact hash supplied by Better Auth and refuses a stale hash before native verification. The lock lasts through session issuance/MFA challenge creation and commit. Reset locks its token subject before library consumption; session-authenticated operations lock and revalidate their current session. MFA challenge completion locks its challenge subject before library revalidation. Password change/reset and MFA disable invalidate pending password-authenticated challenges as well as sessions. Required lifecycle audit writes share the transaction. Failed deletion/audit means the credential change did not commit; it never means a changed credential with surviving authorized old sessions. There is no generation assigned after stale authentication and no reliance on vendor after-hooks being inherently atomic.

Email callbacks collect dispatch tasks only. After commit, runtime schedules them through Next.js `after()`; the Resend timeout and provider errors therefore cannot change the public reset/resend result or hold identity locks. Each actual dispatch emits safe `email.send` success/failure. HTTP acceptance is not a claim of delivery. No automatic retries send duplicate sensitive mail. This is a request-lifecycle delivery mechanism, not a durable outbox: a process crash can lose a task, and the user must resend. Database work and contention still create residual timing differences; perfect account indistinguishability is not claimed. Production must provide a supported `after`/`waitUntil` lifecycle.

Browser cookies are HttpOnly, SameSite=Lax, host-only, Path=/, Secure in production. Path=/ is needed for Server Components to resolve sessions on locale routes. Sessions live in PostgreSQL; cookie caching is disabled. Rolling expiry is seven days, refreshed at most daily; rememberMe=false uses Better Auth's one-day session behavior. APEX refuses sessions 30 days after their reliable creation timestamp even if the rolling expiry is later. Authentication/MFA session rotation can create a new session; ordinary refresh does not reset creation. Actor and authenticated auth mutations enforce the absolute cap. Auth JSON never returns session tokens or full session rows. `/get-session` returns only a verified active safe account summary; legacy client expectations/hooks requiring Better Auth's raw session payload are intentionally unsupported. There is no global provider/client auth store.

Sign-in also validates the exact MFA flag returned by the vendor's user read. A supported adapter decorator captures that snapshot; password verification compares it with current database state under the user lock and rejects a changed or missing snapshot before session creation. Factor-management assurance checks use a fresh database MFA flag after locking, so enrollment cannot make a queued disable skip recent-factor assurance. Token reset uses only the token subject's lock and skips unrelated cookie-owner processing; password sign-in similarly locks only its credential subject.

## Actor and authorization

`currentActor(headers)` adapts the verified Better Auth cookie lookup into `resolveActor`. A focused repository re-reads the current session, user status, verification and role assignments from PostgreSQL. The result includes only user/session IDs, typed roles, derived permissions, active/verified status and authentication assurance timestamps. A suspended, expired, revoked or unverified identity yields no Actor. Do not cache Actors across requests or accept/deserialise them from browser input.

Role permissions are version-controlled: USER has no staff permissions; ADMIN has the explicit approved staff vocabulary; SUPERADMIN additionally has `roles.manage`. There is no wildcard or universal privacy bypass. Every current permission is staff-only and requires second-factor assurance within 15 minutes. Future private fitness data still requires explicit ownership/scope, even for SUPERADMIN. `ownershipScope(actor)` supplies the owner ID for repository WHERE clauses; `requireOwnership` is a policy check, not a replacement for scoped SQL writes.

Policies cover authentication, recent authentication (15 minutes), role, permission, MFA and ownership. A normal Actor is always active/verified. Application services receive a fresh trusted Actor. `revokeAllSessions` scopes deletion to that Actor's user and appends an audit event in one transaction. `suspendAccount` requires users.manage, recent authentication and MFA; staff targets additionally require roles.manage. It serializes administrative suspension, locks the target and refuses suspension of the last active SUPERADMIN. Mutation, revocation and audit commit atomically. Role assignment UI/services are deferred, so there is no last-superadmin role-removal API to secure yet. Tests update assignments directly only in isolated test databases to prove immediate re-evaluation.

After obtaining the administration lock, suspension locks the caller's user and resolves a new Actor from the current database session, status, verification, roles, MFA and authentication timestamps. Decisions use this revalidated Actor, not the supplied snapshot. Role INSERT/UPDATE/DELETE triggers acquire the same administrative lock and parent-user lock; deleting/reassigning the last active SUPERADMIN is refused. Future authority workflows must acquire administrative then ordered user locks, and preserve the same invariant. Revoke-all also locks/revalidates its caller. The public revoke endpoint invokes this audited APEX workflow. Ordinary request-level Actors remain snapshots; future privileged mutations must revalidate inside their transaction.

## MFA and abuse protection

The stable Better Auth two-factor plugin supplies TOTP enrollment, verification and single-use recovery codes. Enrollment requires the password and a successful TOTP; APEX does not implement TOTP crypto. Tests use the official utility with the enrollment URI's decoded secret. Enrollment flags alone do not confer assurance: only successful factor endpoints stamp `mfaVerifiedAt` on the specific DB session. Session creation clears inherited assurance. A new password-only session or an unfinished challenge has none. Trusted-device bypass is rejected. MFA secret/recovery management requires recent factor assurance once enrolled; disabling MFA revokes sessions. A forgotten second factor uses plugin recovery codes; there is no support-desk bypass or polished enrollment/recovery UI. Staff accounts can exist unenrolled but cannot exercise any staff permission. Ordinary users are not forced to enroll.

APEX commits atomic PostgreSQL admission before opening the authentication transaction. Better Auth's limiter is disabled to avoid duplicate counting. The exposed 1.7.7 rules are preserved explicitly: 100 requests/60 seconds baseline, login 10/minute, signup 5/minute, reset/resend 3/minute, password change and two-factor paths 3/10 seconds. Atomic UPSERT handles first insertion, increments and expired-window replacement. PostgreSQL stores shared budgets across instances; no process-memory authority or Redis. Rejected requests do not extend the window. Authentication exceptions, vendor 5xx responses and commit failures cannot roll back admitted attempts. Admission persistence errors fail closed before credential processing. Cleanup requires the deferred retention policy. Factor failures still use the plugin's bounded 15-minute account lock after ten failures, never a permanent lockout. Vendor upgrades must review the explicit admission policy.

The HTTP adapter requires a valid IP in `AUTH_IP_HEADER`. Production must use an ingress that **overwrites** this header: Vercel `x-vercel-forwarded-for`, or a controlled proxy's `x-real-ip`. Arbitrary direct deployments that let clients set the trusted header are unsupported. Missing/malformed headers fail closed instead of silently skipping rate limiting. Public auth traffic must pass through the HTTP handler; internal `auth.api` calls are trusted server operations and do not offer a public limiter bypass. Configuring ingress, TLS and external abuse controls is a deployment responsibility, not automatic infrastructure provisioning.

## Logging, errors, headers and limitations

APEX logs an explicit allowlist of generated request ID, fixed operation/status/category and duration. The logger never accepts raw exceptions, auth payloads, email addresses, bodies, URLs, passwords or tokens. Better Auth's general logger is disabled because its messages can include emails and callback URLs. HTTP failures are machine codes with a correlation ID/header and no provider/SQL details. Audit records differ from logs: append-only safe actor/subject UUIDs, operation and request ID. Public/application revoke-all, suspension, password change/reset and MFA disable require durable audit events in the same transaction. Reset uses a null actor ID because its bearer proof is not an authenticated Actor. Audit failure aborts the sensitive change. Routine protocol traffic is logged without creating a durable audit row for every read. There is no audit UI or retention scheduler.

Next sends nosniff, DENY framing and strict-origin-when-cross-origin referrer policy. Enforce HSTS at the HTTPS production ingress; applying it to arbitrary local HTTP deployments is intentionally avoided. Full CSP is deferred until scripts/media and the real UI are known; no brittle unsafe CSP is added. No production account/email/Neon/ingress configuration has been provisioned or verified here. Resend delivery and Neon connectivity are adapter compatibility foundations, not live-service test claims. There is no admin bootstrap credential, social login, auth UI, billing, exercise/workout/nutrition/store/blog/AI domain, legacy import or Stage 3 implementation.
