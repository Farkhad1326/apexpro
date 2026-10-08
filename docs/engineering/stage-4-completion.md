# Stage 4: private fitness profile and biometrics

> Historical implementation report. The subsequent independent audit blocked account-transition behavior. See [Stage 4 privacy remediation](stage-4-privacy-remediation.md) for the reproduced findings, corrective architecture, additive migration 0010 and current verification verdict. The original results below describe the pre-remediation implementation.

Subsequent human-operated local acceptance results are recorded in [Stage 4 manual QA closure](stage-4-manual-qa.md), including operator-reported application of migrations 0009 and 0010, evidence limits and open follow-ups. That documentation does not change the historical results below or close Stage 3's remaining manual checks.

Review date: 2026-10-08 (Asia/Baku). Changes remain uncommitted for architecture/security review.

## Repository and scope

Starting branch: `feature/profile-biometrics`. Starting HEAD: `b2496889f880b5459ef457e295c2b07f356fc57b`. Starting working tree: clean. The final branch and HEAD are unchanged. No commit, branch switch, merge, push, reset or rebase was performed.

The implementation adds a private, owner-scoped profile and anthropometric observation workflow. Existing Better Auth identity, database-authoritative Actor resolution, identity locking, Drizzle infrastructure, localized equipment taxonomy, design tokens, Button primitive, development QA console and isolated database/browser infrastructure are reused. No additional dependencies or authentication bypasses were introduced. Committed migrations 0000–0008 are unchanged.

## Persistence and migration

`0009_fitness_profile_biometrics.sql`, its generated snapshot and journal entry introduce:

| Table                        | Integrity and ownership                                                                                                                                                     |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fitness_profile`            | Random UUID primary key; unique user FK; nullable objective, experience, frequency, duration and environment; unit preference; positive version; creation/update timestamps |
| `profile_equipment`          | Composite owner/equipment key; owner references the unique profile owner; equipment references existing catalog code; equipment lookup index                                |
| `anthropometric_observation` | Random UUID; identity owner FK; explicit type, decimal value, canonical unit, method, observation time, entry/update metadata and positive version                          |

Profile CHECKs enforce 1–7 weekly sessions, 10–240 session minutes, metric/imperial display units and positive versions. Enum types restrict objective, experience, environment, observation type and estimation method. Equipment selection does not create equipment or duplicate its identity.

Observation CHECKs enforce the type/unit/bounds matrix below, decimal scale of at most six, positive version, method compatibility, finite observation time from 1900 onward and observation time no later than record update time. The owner/date/UUID descending index supports bounded history queries. Numeric bounds reject nonfinite numeric values. The `numeric` column intentionally has no precision/scale typmod: `CHECK (scale(value) BETWEEN 0 AND 6)` rejects excess input precision instead of rounding it silently inside PostgreSQL. Application writes supply six fractional digits.

Profile/equipment and observation ownership FKs cascade when the actual identity row is deleted; equipment taxonomy deletion is restricted while referenced. This does **not** establish an operational account-deletion product: existing identity role/audit FKs can restrict account deletion, and no account-erasure workflow was added.

Migrations run only in fresh disposable test child databases. Neither the persistent development database nor production was migrated. An interrupted sandbox generation was repaired by regenerating only the new, uncommitted Stage 4 artifacts; the final schema/journal/snapshot must pass Drizzle checks and no-change generation.

## Profile semantics and lifecycle

Objective: strength, hypertrophy, general fitness or endurance. Experience: self-reported beginner/intermediate/advanced. Frequency and duration describe the user's preferred availability, not physiological recovery capacity. Environment: home, gym, outdoors or mixed. No environment implies equipment access. Equipment availability neither matches exercises nor proves exercise suitability.

Before first save, there is no profile row and metric display is the default. All training fields are nullable, equipment can be empty, and an entirely unspecified profile is valid. The page explicitly offers skipping setup to measurements. A saved partial profile shows unspecified fields as blank; there is no fabricated completion score or personalization promise. Observations do not require a profile row. Subsequent saves replace the explicitly editable preferences and equipment atomically with an expected version. Version zero means initial creation; concurrent duplicate creation conflicts.

## Measurement contract and units

| Type                            | Canonical unit | Inclusive data-quality bounds |
| ------------------------------- | -------------- | ----------------------------- |
| Body weight                     | kg             | 1–700                         |
| Height                          | cm             | 30–280                        |
| Waist, chest, hip circumference | cm             | 10–350                        |
| Upper-arm circumference         | cm             | 5–150                         |
| Thigh circumference             | cm             | 5–200                         |
| Body-fat estimate               | %              | 1–75                          |

These deliberately broad safeguards reject unusable records; they are not diagnostic thresholds, normal ranges or clinical screening. Nothing infers health, fat loss, muscle gain or programming suitability from these inputs. No birth date, sex, injury, diagnosis or medication information is collected.

Input is a positive decimal string with a decimal point and at most six fractional digits; scientific notation, nonfinite values, unsupported types/units and forged owner fields fail strict Zod parsing. Units must match the selected type. Body-fat estimation methods are unspecified/user estimate, BIA, skinfold or DEXA. Other observations use unspecified method only. The method identifies reported provenance, not clinical validity or accuracy.

Conversions use integer arithmetic and exact rational factors: 1 lb = 0.45359237 kg; 1 in = 2.54 cm. Values round once, half-up, to a canonical millionth before canonical bounds validation. Canonical persistence uses PostgreSQL decimal strings, with no binary floating-point storage. Display conversion is derived from the canonical value, rounded for history to three decimals. Display preferences never rewrite observations. Corrections initially show the full stored canonical value and unit, avoiding repeated persistence of rounded imperial display values. Users may deliberately enter another compatible unit when correcting a record.

## Time, history and correction policy

All observation entry fields and history timestamps are explicitly UTC. The datetime control is labeled UTC; the action adds the explicit UTC suffix, independent of the browser timezone. Minute, second and millisecond ISO precision are supported. Invalid calendar dates, ambiguous timezone-less application inputs, pre-1900 and future observations are rejected. Backdated observations are supported. Observation time differs from the server-generated creation and update timestamps.

History orders by observation timestamp descending, then UUID descending for stable ties. Multiple same-day and identical-time records are independent observations; inserting never replaces a prior observation. The UI retrieves 20 rows and one next-page sentinel, bounded to page 1–10000, with no N+1 row queries. Offset pagination is intentionally simple: changing the dataset between page requests can move page boundaries; it is not a frozen snapshot across navigation.

Correction updates that individual record, increments its version, preserves creation metadata and changes update metadata. It is **not** an immutable revision ledger; old values are not retained as separate revisions. Deletion requires a separately checked confirmation in the UI, expected version and owner predicate. It physically removes one application row. Repeated deletion or a foreign/missing record yields the same unavailable result. Stale versions conflict. Deletion cannot be undone through this UI; backups and their retention remain an operator responsibility. No regulatory-compliance or backup-erasure claim is made.

## Privacy, security and concurrency

Server Components obtain a request-local `currentActor` through real Better Auth. Server Actions resolve it again rather than accepting owner IDs or serialized Actors. Each application operation opens a transaction, locks the Actor's identity row and re-resolves the current session, user status, verification and authority from PostgreSQL before private reads or writes. Revoked, expired, suspended and unverified identities are denied, including an operation queued behind a revocation transaction.

Repositories scope every profile, equipment and observation read/write by the trusted owner ID. Observation mutations additionally scope by record UUID and expected version. ADMIN and SUPERADMIN do not bypass ownership. Personal access uses no staff permission and imposes no additional staff-MFA requirement on ordinary users. No cross-owner rows are fetched for in-memory filtering. Public catalog DTOs are unchanged.

Identity locking serializes each owner's private operations against existing security mutations. Optimistic versions then reject stale forms rather than silently accepting last-writer-wins changes. Equipment replacement and preference update share one transaction; failure rolls back both. Known foreign/missing UUIDs use indistinguishable unavailable errors. Errors return allowlisted result codes and field identifiers, never submitted values, raw SQL errors or exceptions.

Private routes are dynamic, excluded from indexing, and have private/no-store response policy. No shared private-data cache, analytics, measurement logging, browser storage or new global provider was added. Observation UUIDs may appear in edit URLs; measurement values and owner IDs do not. Existing Server Function argument logging remains disabled. Local capture and QA access retain their development-only guards and are denied by production regression tests.

## Interfaces

- `/{locale}/profile`: optional onboarding and later editing of preferences, equipment and display units; links to skip setup and measurements.
- `/{locale}/profile/measurements`: server-rendered, bounded history with converted display values, observation/entry/correction timestamps, method labels, paging and edit links.
- `/{locale}/profile/measurements/new`: adds an independent observation.
- `/{locale}/profile/measurements/{id}`: owner-only correction and intentional deletion.

Both `/az` and `/en` use next-intl messages with matching keys. Native labeled selects/inputs, semantic fieldsets, touch-sized controls, focus styles, pending buttons, empty states, safe errors and focused linked validation summaries use the existing tokens. Client boundaries are limited to interactive forms. The homepage, global navigation and Exercise Library design are not redesigned. New profile navigation exists within the private profile shell.

## Verification results

Only executed local checks are claimed; no remote CI or production verification is implied.

| Gate                       | Observed result                                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                   | PASS; pinned Node 24.12.0 / npm 11.6.2; unchanged lockfile                                                             |
| `npm run typecheck`        | PASS                                                                                                                   |
| `npm run lint`             | PASS, zero warnings                                                                                                    |
| `npm run format:check`     | PASS                                                                                                                   |
| `npm run test:run`         | PASS, 119 tests in 11 files (36 new domain tests)                                                                      |
| `npm run db:generate`      | PASS; final repeat reports no schema changes                                                                           |
| `npm run db:check`         | PASS; generated SQL, snapshot and journal are consistent                                                               |
| Full fresh migration chain | PASS within disposable PostgreSQL integration fixtures; chain is applied twice to prove idempotent migration execution |
| `npm run test:integration` | PASS, 142 tests in four files (30 new profile/measurement tests)                                                       |
| `npm run build`            | PASS; dynamic localized private routes compile in the production build                                                 |
| `npm run test:e2e`         | PASS, 30 tests: 16 foundation + 8 existing catalog + 6 new profile tests                                               |
| `npm audit --omit=dev`     | PASS, zero vulnerabilities                                                                                             |
| `git diff --check`         | PASS                                                                                                                   |

Unit tests cover optional profiles, forged fields, equipment duplicates, all type bounds, decimal/nonfinite rejection, conversions/round trips and UTC/calendar policy. PostgreSQL coverage proves unique/partial profiles, equipment FKs, same-day/tied/backdated observations, deterministic ordering, exact unit storage, version conflicts, explicit correction/deletion, foreign/forged owners, ordinary-user and unrelated ADMIN/SUPERADMIN isolation, anonymous denial, invalidated sessions, atomic rollback, bounded pagination and direct constraint violations. A queued mutation is synchronized using PostgreSQL's actual blocking graph; revocation before lock release prevents the insert. Existing identity/catalog regressions remain intact; their expected table inventory and final migration count were extended for Stage 4 without removing their integrity assertions.

Initial sandbox invocations could not access temporary test modules, network registry metadata or the local PostgreSQL socket. Host reruns resolved those environment restrictions. One initial full browser run passed all existing foundation/catalog tests and the primary data workflows but caught missing client-form translation messages in the stale-conflict assertion; the forms now receive only their Profile message namespace, and AZ/EN label assertions guard that regression. Decimal storage review added a direct SQL excess-precision rejection test and the final migration was regenerated before the passing full database run. Screenshot review also exposed native form resets after unsuccessful Server Actions; the forms now preserve draft controls on validation/conflict results, and browser assertions verify retained values and observation times. A browser stale-tab test was synchronized with the actual edit-form navigation before opening its second tab. The final full browser rerun passed. These intermediate failures are not reported as final passing gates.

## Local manual QA after review

The persistent development database was deliberately preserved, so profile pages require an operator-approved application of migration 0009 before local development use. After architecture/security review, use the existing migration process in `local-development.md`, verifying **exactly** `127.0.0.1:55433/apexpro_dev` for the direct URL. Do not use test credentials or reset the cluster. Shell migration tools do not automatically load `.env.local`.

```powershell
Set-Location D:\Final-React\apex-website
$stage4DirectLine = Get-Content .env.local | Where-Object { $_.StartsWith('DATABASE_DIRECT_URL=') }
$env:DATABASE_DIRECT_URL = $stage4DirectLine.Substring('DATABASE_DIRECT_URL='.Length)
$stage4Target = [Uri]$env:DATABASE_DIRECT_URL
if ($stage4Target.Host -ne '127.0.0.1' -or $stage4Target.Port -ne 55433 -or $stage4Target.AbsolutePath -ne '/apexpro_dev') {
  throw 'Unexpected Stage 4 development migration target'
}
$env:NODE_ENV = 'development'
try { npm run db:migrate } finally { Remove-Item Env:DATABASE_DIRECT_URL, Env:NODE_ENV }
```

1. Start the existing development cluster/application as described in the local-development runbook. Use `http://localhost:3000`, the configured canonical auth origin.
2. For a **new ordinary USER**, register through `/en/qa` or `/az/qa`, privately open its captured verification email file, follow the verification URL, then sign in. Do not run the administrator grant tool. No hidden account or production credential was created for Stage 4.
3. Open `/en/profile`. Skip to measurements, then return and save only an objective or available equipment. Reload and verify unspecified fields remain blank. Repeat in AZ.
4. Add weight in lb and a circumference in inches, including backdated and same-day observations. Confirm history keeps separate entries, canonical edit inputs are exact, and displayed dates are UTC.
5. Change display preference in the profile. Verify history changes units while canonical edit values stay unchanged. Correct one record; explicitly confirm deletion of another.
6. Open the same profile/record in two tabs. Save in one tab; attempt a stale save/delete in the other and expect a conflict. Reload before retrying.
7. Sign out, register/verify another ordinary account through the same real flow and revisit a copied observation URL. Expect unavailable content and no edit form. An unrelated staff account should receive the same outcome. Do not share private values, credentials, enrollment secrets or captured email URLs in screenshots or logs.

Production QA pages remain unavailable; this task does not add a full production registration/login UI or email-provider configuration. Existing human Stage 3 follow-ups (AZ/EN exercise details, combined catalog search/filter review, archiving/public removal, logout/ordinary-account review) remain separately documented and are not claimed completed by these Stage 4 checks.

## Trade-offs, extension and deferred work

The fixed domain contracts give future training modules explicit preferences and dated observations without guessing capability, recovery or suitability. No exercise matching, programming, workouts, analytics, nutrition, medical assessment or AI coaching was added. No speculative feature tables or generic mutation repositories were introduced.

UTC entry favors unambiguous storage over automatic local-time convenience. Canonical edit units favor exact preservation over editing rounded display conversions. Per-owner identity locking favors security consistency over concurrent throughput for the same account. Versioning protects conflicts but does not preserve a full revision ledger. Offset pages are bounded but not snapshot-stable across intervening inserts/deletions. No automatic measurement retention expiry or account-erasure workflow exists. AZ copy is implemented and exercised, without claiming professional linguistic or scientific editorial approval. Independent architecture/security review and human QA remain required before promotion.

The dependency versions and lockfile are unchanged. `npm ci` reports five existing high-severity findings in the complete dependency tree; the separate production-only audit is reported with gate results. No forced dependency fix was applied.

## Exact changed/created file inventory

Modified files:

```text
drizzle/meta/_journal.json
next.config.ts
scripts/catalog-e2e-server.ts
src/db/client.ts
src/i18n/messages/az.json
src/i18n/messages/en.json
tests/integration/catalog-upgrade.test.ts
tests/integration/identity.test.ts
```

Created files:

```text
docs/engineering/stage-4-completion.md
drizzle/0009_fitness_profile_biometrics.sql
drizzle/meta/0009_snapshot.json
src/app/[locale]/profile/page.tsx
src/app/[locale]/profile/measurements/page.tsx
src/app/[locale]/profile/measurements/[id]/page.tsx
src/db/schema/profile.ts
src/features/profile/domain/contracts.ts
src/features/profile/domain/contracts.test.ts
src/features/profile/domain/form-state.ts
src/features/profile/server/actions.ts
src/features/profile/server/repository.ts
src/features/profile/server/service.ts
src/features/profile/ui/forms.tsx
src/features/profile/ui/shell.tsx
tests/catalog-e2e/profile.spec.ts
tests/integration/profile.test.ts
```

Generated `.next` artifacts, ignored test screenshots/traces and disposable test fixtures are not source changes. No persistent manual QA credentials, captured emails, secret configuration, package manifest or lockfile are included in the diff.

## Final verdict

**PASS WITH NOTES.** The real authenticated profile and measurement workflow passes all local gates, including owner/staff isolation and concurrency checks. The branch and HEAD remain unchanged, with eight modified and seventeen new source/documentation/migration files left uncommitted. Persistent development data was not migrated or reset; migration 0009 requires explicit operator application after review before manual development use. No production deployment, migration, remote CI run, professional scientific review or human Stage 3 follow-up completion is claimed. Existing full-tree development dependency advisories and the retention/account-erasure limits described above remain. Stop here for independent human architecture/security review; Stage 5 has not begun.
