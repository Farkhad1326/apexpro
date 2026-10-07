# Stage 2 completion report

**Historical pre-remediation report.** The independent review withdrew the verdict below. Current security behavior and verification are recorded in [Stage 2 remediation](stage-2-remediation.md); historical assertions here are not evidence for the remediated implementation.

Status: **PASS WITH NOTES**. All required local gates passed. Changes remain uncommitted for human architecture review. Notes concern inherited development-tool advisories and deployment/UX/retention work explicitly outside Stage 2.

1. **Starting Git state:** `foundation/database-auth`, HEAD `538612d7e5328e640a0e9aadcf9d1abfb6d84a6a`, clean working tree. Verified before modification.
2. **Final Git state:** same branch and HEAD; uncommitted changes retained for architecture review. No commit, branch switch, merge, rebase, reset or history rewrite.
3. **Runtime:** Node v24.12.0, npm 11.6.2.
4. **Runtime dependencies added:** Better Auth, its official Drizzle adapter, Drizzle ORM, node-postgres and the approved native Argon2 binding.
5. **Exact dependency versions:** better-auth 1.7.7; @better-auth/drizzle-adapter 1.7.7; drizzle-orm 0.45.3; pg 8.23.1; @node-rs/argon2 2.2.2. Development: drizzle-kit 0.31.11; @types/pg 8.23.1; tsx 4.23.15; @better-auth/utils 0.4.2. Scoped esbuild 0.28.2 override fixes Kit's legacy loader advisory. Direct framework pins and all pre-existing locked package versions remain unchanged.
6. **PostgreSQL driver:** pg, chosen for Node.js, genuine transactions, bounded TCP pools, standard PostgreSQL semantics and Neon pooled runtime compatibility. No Neon-specific repository dependency.
7. **Directory tree:** shown below. Pure policies/contracts are under lib; identity application workflows and repositories are focused server modules.
8. **Drizzle configuration:** PostgreSQL; schema `src/db/schema/identity.ts`; output `drizzle/`; pinned CLI; explicit generation/check/migration scripts; no request/startup/build migrations.
9. **Tables:** auth_user, auth_account, auth_session, auth_verification, auth_two_factor, user_role, auth_rate_limit, security_audit. Only identity/security data.
10. **Migration files:** 0000_optimal_carlie_cooper.sql, 0001_identity_invariants.sql, 0002_broken_dakota_north.sql, plus generated snapshots/journal.
11. **SQL review:** enums; UUID defaults; timestamptz; normalized email CHECK; unique email/provider pair/session token/verification identifier/role assignment; explicit cascade versus restrict FKs; lookup/expiry indexes. Custom SQL makes USER initialization atomic and audit history append-only. No old migration was rewritten to hide the UUID omission found by integration tests.
12. **Connections:** DATABASE_URL runtime pool; DATABASE_DIRECT_URL explicit migration connection; DATABASE_TEST_URL isolated local test connection. Production connections require TLS. No fallback between purposes.
13. **Local/test PostgreSQL:** pinned Compose 17.11-bookworm with loopback binding, health check, tmpfs data. This machine had no Docker/PostgreSQL on PATH, so verification used official EDB PostgreSQL 17.11 Windows binaries in ignored `.stage2-local/`, with no system service/cloud provisioning. Every integration run created an empty UUID-named child DB and dropped it afterward; base database preserved. Local-only safety guard rejects remote hosts, unsafe names, query overrides and runtime/direct aliases.
14. **Better Auth:** official 1.7.7 PostgreSQL Drizzle adapter with transactions, Node auth route, canonical origin, explicit CSRF/origin enforcement, minimal backend endpoint allowlist and APEX-owned safe HTTP outputs. No global AuthContext.
15. **Passwords:** Argon2id v19, 65,536 KiB, 3 iterations, parallelism 1, 32-byte output and random salts. Local five-run hash timings 172–196 ms; verify timings 167–183 ms. Encoded PHC parameters verified by tests. Deployment load benchmarking remains an operational prerequisite.
16. **Verification:** required for login and Actor access; one-hour emailed JWT with an additional atomic hashed PostgreSQL claim for single use; captured test delivery; no auto-login.
17. **Reset:** generic known/unknown response; 30-minute token; supported hashed verification identifiers; atomic library consumption; invalid/expired/consumed rejection; old password rejected after success; all sessions revoked. Official same-origin reset callback supported. No reset UI.
18. **Sessions:** PostgreSQL-backed opaque host-only HttpOnly cookies, SameSite=Lax, Secure in production, Path=/ for server rendering. Seven-day rolling expiry with daily refresh; no cookie cache/browser token storage. rememberMe=false follows Better Auth's shorter one-day behavior. Login, logout, revoke-all, password change/reset and suspension verified.
19. **Absolute lifetime:** APEX denies product Actors and authenticated mutations 30 days after session creation, regardless of rolling expiry. Fresh authentication/MFA rotation may create a new session; routine refresh does not reset creation.
20. **Actor:** cookie/session adapter resolves identifiers, then focused repository re-reads session, active status, verification and current DB roles. Actor has only identifiers, typed roles/permissions and trusted authentication/MFA timestamps. No password/provider/session tokens.
21. **Roles:** USER, ADMIN, SUPERADMIN PostgreSQL assignments; USER initialized by a same-transaction database trigger. Signup authority fields rejected; duplicate assignments constrained. No production seeds or public role-changing API.
22. **Permissions:** explicit code-defined dotted vocabulary; USER no staff capabilities; ADMIN explicit staff set; SUPERADMIN adds roles.manage. No editable matrix, wildcard or privacy bypass.
23. **Ownership:** pure ownership check plus owner-ID scope helper; future repositories must include owner ID in SQL WHERE. SUPERADMIN does not bypass ownership. No fake product tables.
24. **MFA:** stable Better Auth TOTP/recovery-code plugin, required schema and bounded lockout. Staff permissions require completed session-specific second factor. Successful enrollment/verification/challenge tested; invalid attempts do not stamp assurance. Trusted-device bypass rejected. Disabling MFA revokes sessions. No polished MFA UI or custom TOTP crypto.
25. **Recent authentication:** 15-minute server-session creation policy; privileged suspension also requires recent MFA. MFA secret/recovery management requires recent factor assurance once enrolled. Last active SUPERADMIN suspension is refused under an administrative transaction lock.
26. **Rate limiting:** Better Auth's atomic durable PostgreSQL implementation, enabled in tests and production; login 10/60s, signup 5/60s, reset/resend 3/60s, general 100/60s plus factor rules. Concurrent first-insert/increment behavior verified. Trusted ingress must overwrite the configured IP header; missing/malformed IP fails closed. No memory limiter as production authority.
27. **Audit/logging:** append-only safe audit rows for application revoke-all and suspension, atomic with mutations. Allowlisted structured logs contain request ID/operation/status/duration/category only. Vendor general logging disabled; no passwords, tokens, SQL, raw errors, bodies or URLs in APEX logs. Built-in protocol operations are logged but not all audited.
28. **Email:** small injected APEX EmailDelivery boundary; production Resend HTTP adapter with timeout and AZ/EN text; tests capture messages in memory without external delivery. No live Resend credentials used.
29. **Environment:** extended centralized Zod validation and safe messages; DATABASE_URL, DATABASE_DIRECT_URL, DATABASE_TEST_URL, AUTH_SECRET, RESEND_API_KEY, EMAIL_FROM, AUTH_IP_HEADER plus existing PUBLIC_SITE_URL. Secrets remain server-only. Production backend requires HTTPS, TLS, delivery and trusted ingress configuration. Public builds require no backend credentials. Updated placeholder-only .env.example. CLI environment supplied explicitly, not loaded implicitly from .env.local.
30. **CI:** preserved all Stage 1 gates; PostgreSQL service, migration metadata check, explicit empty base-DB migration, fresh-child integration suite and production dependency audit added. No production deployment/migration or continue-on-error.
31. **Unit tests:** 40 passing tests across six files. Added role/permission/privacy checks, ownership scope, recent-auth/MFA/lifetime boundaries, safe DTO selection, Argon2 correctness, DB target guards and environment validation. Existing foundation tests retained.
32. **PostgreSQL integration tests:** 21 cases against actual PostgreSQL; no database/repository mocks or substitute SQL engines. Includes integrity constraints, transactional rollback, safe cookie outputs, suspension and immediate role re-evaluation.
33. **Auth flow results:** registration→verification→login→Actor→logout; reset→credential/session invalidation; password change; revocation; TOTP enrollment→challenge→recovery-code completion; rejected escalation, unsafe origins/redirects and durable concurrent limits. Final results listed below.
34. **E2E:** existing production-build Playwright Chromium smoke suite retained; final result below. Identity protocols use real HTTP Request/Response integration tests instead of a production auth UI.
35. **Empty DB migrations:** proven in each integration run, including second-run no-op; explicit db:migrate CLI also applied successfully to the empty local base test database.
36. **Production build:** final result below. Dynamic Node auth route included; public locale/SEO routes still build without credentials.
37. **Lint/typecheck/format:** final results below. No diagnostic suppressions. Only generated metadata, output folders and temporary PostgreSQL files excluded from formatting/lint discovery.
38. **Production audit:** npm audit --omit=dev reports zero vulnerabilities. Full development audit retains five high-severity advisory entries in the pre-existing braces→micromatch→fast-glob→Next ESLint chain; npm audit offers a breaking ESLint configuration downgrade. No forced framework/tool downgrade was applied. npm emits upstream deprecated-loader notices for Kit; these are dependency notices, not lint warnings.
39. **Security review:** runtime environment reads confined to config boundary; no auth browser storage, raw row DTOs, client role authority, UI SQL, startup migrations, mock SQL integration substitute or universal admin bypass. Auth endpoint is excluded from locale proxy. Safe baseline headers added. HSTS is an HTTPS-ingress responsibility; full CSP deliberately deferred until real script/media surfaces are known.
40. **Known limitations/debt:** no live Neon/Resend/ingress provisioning/testing; required production secrets/email sender/overwrite-only IP header/TLS/HSTS configuration; deployment password throughput benchmarking; auth/MFA/reset UI and account bootstrap/recovery operations absent; scheduled expired-data retention deferred; vendor logger disabled in favor of safe envelopes; raw Better Auth session client-hook payloads intentionally unsupported by the APEX HTTP adapter; five inherited dev-only advisories. An early Windows install/build overlap failed and was corrected by sequential clean installation and rerun; interrupted checks are not counted as passes.
41. **Exact changed files:** generated inventory below, including all new files and this report.
42. **Git diff:** tracked diff statistics and full new-file inventory below; git diff --stat excludes untracked file contents by Git design. No staging or commit performed.
43. **Final git status:** captured below; branch/HEAD remain the requested values.
44. **Deferred to later stages:** all fitness product domains, auth/settings/role/admin UX, production homepage, billing/store/blog/AI, media/upload pipeline, analytics, legacy data import, cloud provisioning/deployment and production seed credentials. No Stage 3 work started.

```text
src/
  app/api/auth/[...all]/route.ts
  db/client.ts
  db/schema/identity.ts
  lib/identity.ts
  lib/authorization.ts
  lib/database-safety.ts
  lib/env-schema.ts
  server/auth/{actor,create-auth,http,password,runtime}.ts
  server/config/env.ts
  server/email/delivery.ts
  server/identity/{repository,security-service}.ts
  server/logging/security.ts
drizzle/{0000_*.sql,0001_*.sql,0002_*.sql,meta/}
scripts/migrate.ts
tests/integration/identity.test.ts
tests/support/server-only.ts
compose.test.yml
drizzle.config.ts
vitest.integration.config.ts
.github/workflows/ci.yml
```

Architecture and operational instructions: [identity foundation](identity-foundation.md).

## Final verification

| Gate                     | Actual result                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------- |
| npm ci                   | PASS, final clean lockfile installation                                                 |
| npm run typecheck        | PASS                                                                                    |
| npm run lint             | PASS, zero lint warnings                                                                |
| npm run format:check     | PASS                                                                                    |
| npm run test:run         | PASS, 40 tests across six files                                                         |
| npm run db:generate      | PASS, no schema changes after final generation                                          |
| npm run db:check         | PASS                                                                                    |
| npm run db:migrate       | PASS, explicit migration of empty local PostgreSQL base database                        |
| npm run test:integration | PASS, 21 cases against PostgreSQL 17.11, including fresh DB migration and reapplication |
| npm run build            | PASS, final build includes hashed verification identifiers                              |
| npm run test:e2e         | PASS, 15 Chromium tests against the final production build, 15.6 seconds                |
| npm audit --omit=dev     | PASS, zero vulnerabilities                                                              |
| git diff --check         | PASS                                                                                    |

The test runner emitted Node's inherited NO_COLOR/FORCE_COLOR environment notices. These did not fail browser tests and are distinct from lint diagnostics. No checks were skipped or marked continue-on-error. GitHub Actions was configured but was not dispatched; local equivalent gates were executed. No live email or cloud database was contacted. The temporary loopback PostgreSQL process was stopped after verification; ignored binaries remain available locally for reruns.

## Final Git inventory

Branch: `foundation/database-auth`. HEAD: `538612d7e5328e640a0e9aadcf9d1abfb6d84a6a`. 15 tracked files modified; 33 new files untracked. No staged changes.

Exact status/file inventory:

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
?? drizzle.config.ts
?? drizzle/0000_optimal_carlie_cooper.sql
?? drizzle/0001_identity_invariants.sql
?? drizzle/0002_broken_dakota_north.sql
?? drizzle/meta/0000_snapshot.json
?? drizzle/meta/0001_snapshot.json
?? drizzle/meta/0002_snapshot.json
?? drizzle/meta/_journal.json
?? scripts/migrate.ts
?? src/app/api/auth/[...all]/route.ts
?? src/db/client.ts
?? src/db/schema/identity.ts
?? src/lib/authorization.test.ts
?? src/lib/authorization.ts
?? src/lib/database-safety.test.ts
?? src/lib/database-safety.ts
?? src/lib/identity.ts
?? src/server/auth/actor.ts
?? src/server/auth/create-auth.ts
?? src/server/auth/http.ts
?? src/server/auth/password.test.ts
?? src/server/auth/password.ts
?? src/server/auth/runtime.ts
?? src/server/email/delivery.ts
?? src/server/identity/repository.ts
?? src/server/identity/security-service.ts
?? src/server/logging/security.ts
?? tests/integration/identity.test.ts
?? tests/support/server-only.ts
?? vitest.integration.config.ts
```

Tracked diff statistics (new-file contents are listed above and excluded from Git diff statistics until staged):

```text
 .env.example               |   15 +
 .github/workflows/ci.yml   |   19 +
 .gitignore                 |    1 +
 .prettierignore            |    2 +
 README.md                  |   36 +-
 eslint.config.js           |    1 +
 next.config.ts             |   12 +
 package-lock.json          | 6077 +++++++++++++++++++++++++++++---------------
 package.json               |   44 +-
 src/i18n/messages/az.json  |    4 +
 src/i18n/messages/en.json  |    4 +
 src/lib/env-schema.test.ts |   14 +
 src/lib/env-schema.ts      |   28 +-
 src/server/config/env.ts   |   47 +
 vitest.config.ts           |    9 +-
 15 files changed, 4224 insertions(+), 2089 deletions(-)
```
