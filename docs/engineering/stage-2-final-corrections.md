# Stage 2 final concurrency and security corrections

Date: 2026-10-08. Verdict: **PASS WITH NOTES**.

This report supersedes the concurrency and rate-accounting assertions in the earlier remediation report. The task remained limited to the three reviewed issues. No authentication rebuild, Stage 3 feature, dependency change, schema change, vendor-library edit or commit was made.

## Root causes and reproduction

| Issue                              | Root cause                                                                                                                                                                                                                                               | Reproduced before correction                                                                                                                                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1, enrollment versus login        | Better Auth captured `user.twoFactorEnabled` before the password callback acquired the user lock. Its two-factor after-hook later used that captured object to decide whether to challenge. Checking the password hash alone did not validate MFA state. | Yes. A real login paused before its credential lock, enrollment completed through the actual TOTP endpoint, and the stale login returned 200 instead of the required rejection. |
| P1, enrollment versus disable      | The APEX assurance check used `current.user.twoFactorEnabled` from the session lookup before locking, even though enrollment could finish before the lock was acquired.                                                                                  | Yes. A disable paused after its session lookup, another session completed TOTP enrollment, and disable returned 200 instead of 403.                                             |
| P2, inverse reset deadlock         | Reset locked the token subject, then the common session hook locked an unrelated cookie owner. Inverse requests acquired those two locks in opposite orders.                                                                                             | Yes. Both requests held their token-subject locks at a deterministic barrier; releasing them produced PostgreSQL `40P01` and responses 200/503.                                 |
| P2, rollback loses rate accounting | The custom limiter used the credential transaction connection, so unexpected errors and vendor 5xx rolled back the admission increment.                                                                                                                  | Yes. Both the injected password callback exception and real session-delete trigger failure returned 503 and left no counter row instead of count 1.                             |

The first executing regression run failed all five initial cases for the expected reasons. The same cases passed after correction. Three additional cases cover unavailable admission storage, unrelated suspended-cookie isolation and failure at COMMIT.

## Exact source changes

- `src/server/auth/create-auth.ts`: capture the vendor user-read MFA snapshot through an adapter decorator; compare it with locked database state during sign-in password verification; use current database MFA state for factor-management assurance; skip cookie-owner processing for token reset and password sign-in; run durable admission before the business transaction; disable duplicate vendor rate counting; add a test-only after-lock barrier.
- `src/server/auth/rate-limit.ts`: use the root database for autocommitted atomic admission, preserve exposed route limits explicitly and fail closed on missing trusted IP or database failure.
- `tests/integration/identity.test.ts`: eight real-PostgreSQL regression cases, retaining the original forty cases.
- `docs/engineering/identity-foundation.md`: document current MFA, reset and admission contracts.
- `docs/engineering/stage-2-remediation.md`: mark the earlier verdict and rollback behavior as superseded.
- `docs/engineering/stage-2-final-corrections.md`: this final report.

All changes are within the existing uncommitted Stage 2 implementation. Existing migrations, schema, package versions and installed Better Auth implementation were not modified by these corrections.

## Authoritative MFA decisions

Installed Better Auth 1.7.7 was inspected directly:

1. `dist/db/internal-adapter.mjs`, `findUserByEmail`, calls the adapter's `findOne` for `user`, including credential accounts, and constructs a user snapshot from that result.
2. `dist/api/routes/sign-in.mjs` captures that user, then invokes the configured password verification callback, then creates a session and sets the cookie using the same user snapshot.
3. `dist/plugins/two-factor/index.mjs` checks `ctx.context.newSession.user.twoFactorEnabled` in its sign-in after-hook. It converts the provisional session into a challenge only when that snapshot says MFA is enabled.
4. The disable endpoint reads its session user and validates the password, then updates `twoFactorEnabled` to false. The APEX pre-endpoint assurance check must therefore use authoritative state before allowing this mutation.

The supported adapter interface permits observing the exact user result without replacing authentication logic. The decorator records its MFA flag in request-local state. During sign-in password verification, APEX acquires the user row lock, rechecks the exact password hash and reads the current MFA flag. A missing captured flag or a mismatch fails verification with the generic 401 flow before any session creation. No vendor snapshot is mutated and no response-phase authorization repair is used. A retry reads the now-current MFA state and receives the normal challenge.

The lock remains held through verification, session/challenge processing and outer COMMIT. Concurrent enrollment requires that same user lock; PostgreSQL user updates also conflict with it. Thus an enrollment cannot commit between the authoritative comparison and issuance. Enrollment that commits first makes the stale login fail; a login that locks first completes before enrollment.

Authenticated factor-management checks re-read `auth_user.two_factor_enabled` after obtaining the user lock. When enabled, disable, TOTP-secret access and backup-code generation require a persisted factor timestamp less than fifteen minutes old. The stale session object's MFA flag cannot skip this check. Existing status, session lifetime and credential validation remain enforced.

## Lock set and deadlock prevention

Token reset is authorized only by its subject-bound reset token. It needs the token subject's lock, not the unrelated cookie owner's authority. After resolving and locking that subject, the APEX before-hook returns without loading, locking, revoking or validating an unrelated cookie session. Better Auth still rechecks/consumes the token, changes the credential and revokes the subject's sessions within the same business transaction. Required reset auditing remains in that transaction with a null actor.

Password sign-in similarly uses its credential subject and does not add a cookie-owner lock. Its target status is still checked by the locked session-creation hook. No global authentication lock or multi-user lock ordering was introduced. Existing administrative ordering and last-SUPERADMIN protection remain unchanged.

The inverse-reset test starts both requests with the other user's valid cookie and pauses each only after PostgreSQL has acquired its own subject lock. Both then finish with 200. It asserts exactly one subject lock per request, no increase in the database deadlock counter, both new passwords usable, both old sessions invalid and one audit event for each subject. This verifies positive completion and the minimized lock set rather than treating a long timeout as success. A separate test verifies that an unrelated suspended cookie does not affect reset or cause that user's session/audit rows to change.

## Independent rate-limit admission

The HTTP facade now performs admission before opening the credential transaction. A conditional PostgreSQL UPSERT on the root database atomically admits and increments, resets an expired bucket, or rejects an exhausted bucket. Successful admission is autocommitted before any credential processing or identity lock. Consequently no authentication rollback, vendor 5xx or failure at outer COMMIT can undo it. There is no extra connection awaited while holding the authentication transaction for admission.

Better Auth's limiter is disabled. Every exposed HTTP request has one APEX admission; the read-only trusted server `getSession` API retains its existing internal behavior. The policy preserves the exposed vendor defaults, two-factor plugin rules and prior APEX overrides:

| Route                                    | Limit            |
| ---------------------------------------- | ---------------- |
| Sign-in email                            | 10 / 60 seconds  |
| Sign-up email                            | 5 / 60 seconds   |
| Reset request and verification resend    | 3 / 60 seconds   |
| Password change and all two-factor paths | 3 / 10 seconds   |
| Other exposed paths                      | 100 / 60 seconds |

Admission failures stop processing with a safe dependency response. No process-local fallback is used. Rejected requests do not increment or extend the exhausted bucket. The existing real concurrency test admits exactly ten of twelve simultaneous login attempts and rejects two, both on first insertion and after window rollover. Factor account-lockout behavior remains in the vendor plugin.

## Regression evidence

The suite increased from 40 to **48 cases**. New cases prove:

1. Enrollment versus login: a captured MFA-disabled vendor user cannot issue a session after MFA becomes enabled; the denied request sets no cookies, changes no sessions and writes no audit event. A fresh login challenges.
2. Enrollment versus disable: an otherwise valid separate session with no factor assurance cannot disable newly enabled MFA; enrollment, sessions and audit state remain intact.
3. Inverse resets: both token-authorized requests complete without a lock cycle and persist the correct credentials, revocations and audits.
4. Unexpected password callback error: the business operation fails without cookies and its admitted attempt remains counted once.
5. Vendor 5xx from real PostgreSQL deletion failure: credential/session/audit work rolls back while the admitted attempt remains counted once.
6. Deferred PostgreSQL audit trigger failure at COMMIT: a response prepared by the vendor cannot escape with cookies; the business operation rolls back and admission survives.
7. Unavailable rate persistence: a real PostgreSQL admission trigger failure prevents password verification and session creation, returning 503 without cookies.
8. Token reset with an unrelated suspended cookie: reset succeeds and does not change the cookie owner's sessions or audit history.

Tests use actual Better Auth endpoints, native password verification, PostgreSQL row locks, TOTP enrollment, persisted outcome queries, Promise barriers and test-only database triggers in UUID-named disposable databases. No authentication decision or locking is mocked. The original stale-password, atomic credential/session/audit rollback, verification-token, generic response, staff MFA, privileged caller revalidation, last-active-SUPERADMIN and privacy tests all passed unchanged.

## Final quality gates

| Gate                       | Result                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------- |
| `npm ci`                   | PASS, pinned lockfile, Node 24.12.0 / npm 11.6.2                                       |
| `npm run typecheck`        | PASS                                                                                   |
| `npm run lint`             | PASS, zero warnings                                                                    |
| `npm run format:check`     | PASS                                                                                   |
| `npm run test:run`         | PASS, 40 tests / 6 files                                                               |
| `npm run db:generate`      | PASS, no schema changes                                                                |
| `npm run db:check`         | PASS                                                                                   |
| `npm run db:migrate`       | PASS, newly created disposable database removed afterward                              |
| `npm run test:integration` | PASS, 48 tests on PostgreSQL 17.11; isolated child created, migrated twice and removed |
| `npm run build`            | PASS, production build including the Node auth route                                   |
| `npm run test:e2e`         | PASS, 15 Chromium tests after production build                                         |
| `npm audit --omit=dev`     | PASS, zero production vulnerabilities                                                  |
| `git diff --check`         | PASS                                                                                   |

Restricted npm installation stalled and was stopped; the subsequent network-enabled `npm ci` completed successfully. Local PostgreSQL/browser access required running the gates outside restricted process/network access. The initial five intentionally failing pre-correction regressions are reproduction evidence, not claimed passes. The initial implementation typecheck caught a generic adapter typing error; it was corrected before the final gates. No diagnostics were suppressed. Inherited Node color-environment notices are not lint warnings. CI itself was not dispatched.

## Risks and technical debt

- New maintenance obligation: explicit route admission policy must be reviewed with Better Auth upgrades or endpoint changes. The adapter snapshot observation also depends on the pinned vendor read flow; upgrades must run the real contracts and review the source. Missing capture fails closed.
- A login racing an MFA-state change can receive a generic 401 and must retry. This is intentional fail-closed behavior, not automatic snapshot refresh.
- `npm ci` reports five high-severity development advisories. The production dependency audit is clean. No unrelated dependency update or audit suppression was applied.
- Existing deferred retention, deployment pool sizing, trusted ingress configuration, live Neon/Resend verification and non-durable deferred email delivery remain operational work. No deployment was performed.

## Final Git status

Branch: `foundation/database-auth`. HEAD: `538612d7e5328e640a0e9aadcf9d1abfb6d84a6a`, unchanged. All existing Stage 2 work remains uncommitted and unstaged, along with these corrections. No commit, merge, reset, rebase, branch switch, discard or history rewrite occurred.

```text
 M .env.example
 M .github/workflows/ci.yml
 M .gitignore
 M .prettierignore
 M README.md
 M eslint.config.js
 M next.config.ts
 M package-lock.json
 M package.json
 M src/i18n/messages/az.json
 M src/i18n/messages/en.json
 M src/lib/env-schema.test.ts
 M src/lib/env-schema.ts
 M src/server/config/env.ts
 M vitest.config.ts
?? compose.test.yml
?? docs/engineering/identity-foundation.md
?? docs/engineering/stage-2-completion.md
?? docs/engineering/stage-2-final-corrections.md
?? docs/engineering/stage-2-remediation.md
?? drizzle.config.ts
?? drizzle/
?? scripts/
?? src/app/api/
?? src/db/
?? src/lib/authorization.test.ts
?? src/lib/authorization.ts
?? src/lib/database-safety.test.ts
?? src/lib/database-safety.ts
?? src/lib/identity.ts
?? src/server/auth/
?? src/server/email/
?? src/server/identity/
?? src/server/logging/
?? tests/integration/
?? tests/support/
?? vitest.integration.config.ts
```

**PASS WITH NOTES:** all three reviewed concerns were reproduced and corrected, all required gates passed, and the remaining maintenance/operational notes are explicit. Stop here; no commit or Stage 3 work is authorized.
