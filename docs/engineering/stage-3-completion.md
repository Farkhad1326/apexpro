# Stage 3 — Exercise Catalog completion report

The publication-integrity findings discovered after this report are addressed in the [PostgreSQL integrity remediation report](stage-3-integrity-remediation.md). Its verification and policy notes supersede the corresponding integrity claims below.

Verified locally on Windows, 2026-10-08. Verdict: **PASS WITH NOTES**. The complete database-backed workflow passes the required local gates. The initial editorial candidates still require human scientific/language approval before production publication; production deployment and a remote Linux CI run were not performed.

## 1. Repository state

Branch: `feature/exercise-catalog`. Starting and final HEAD: `2f824519b9dcf14f664dc5190cf4077eef38676d`. The starting working tree was clean and matched the requested safety checkpoint. Implementation is uncommitted; the exact modified/new file inventory appears below. No branch switch, commit, merge, push, reset, history rewrite or modification of `main`/`apexpro-v2` was performed. Existing Stage 1/2 migrations and historical documentation were preserved.

## 2. Schema and migrations

Eight new tables: `exercise`, `exercise_translation`, `muscle`, `muscle_translation`, `equipment`, `equipment_translation`, `exercise_muscle`, `exercise_equipment`. Seven focused enums describe lifecycle, tracking, resistance, movement, mechanics, laterality and muscle contribution. Restricted foreign keys preserve canonical and editorial references; uniqueness protects code, slug and relationship identities. Multiple primary muscles are supported. Taxonomy entries may explicitly represent anatomical groups.

- `0005_mushy_marvel_zombies.sql`: catalog schema, checks, foreign keys and query indexes.
- `0006_exercise_invariants.sql`: immutable identity/deletion guards, deferred publication checks and bilingual baseline taxonomy (11 muscle/group entries, 5 equipment types).
- `0007_exercise_search.sql`: indexed generated localized search key, including Azerbaijani I handling and PostgreSQL Unicode case mapping.

Generated SQL and snapshots were inspected. Drizzle generation subsequently reports no schema changes; metadata checking passes. Custom trigger/seed SQL remains in migrations, outside table snapshots. The complete eight-migration chain was applied twice to empty disposable databases, both through integration setup and the actual migration CLI.

Equipment rows in the same positive configuration number are jointly required (AND); different configurations are alternatives (OR). Configuration zero is optional. Optional items cannot also be required and do not match equipment filters. There are at most six configurations. This models the reviewed setups without a generic rule engine. The Romanian deadlift's two-dumbbell quantity is stated in instructions; quantity-specific equipment machinery is deferred.

## 3. Architecture

`features/exercises/domain` contains pure strict Zod contracts, publication rules and the six content candidates. `server/repository` owns SQL and explicit projections. `server/service` owns authorized transactional workflows. `server/actions` adapts forms to those contracts; pages compose localized UI. Server infrastructure imports `server-only`. There are no mixed barrels, generic repositories or empty feature layers.

The existing PostgreSQL client includes the catalog schema alongside identity. Existing permissions and auth infrastructure are reused. No dependency was added or upgraded and the lockfile is unchanged. Client boundaries are limited to the interactive admin form and native-search submission feedback. Data remains in PostgreSQL rather than browser storage.

## 4. Canonical identity and future compatibility

Exercises have generated immutable UUIDs and immutable machine codes. Names/translations/media do not define identity. Slugs are unique across locales and lifecycle states; a draft slug may change, but first publication permanently freezes it. Published slug changes require a separately designed redirect/migration workflow. No silent URL renaming is offered.

Lifecycle: draft → reviewed publication → archive. Saving published content returns it to draft and clears publication review attribution. Archived edits remain archived; restoration is not implemented. UUID, code, slug and first-publication timestamp survive archiving. Database triggers prohibit physical deletion/truncation, including drafts. This intentionally favors durable identity over cleanup convenience.

Future modules should reference the UUID with restrictive foreign keys and snapshot the content/version, prescription and units used when historical interpretation matters. A mutable reference catalog is not a workout-history snapshot. No routine, workout, performance, analytics, nutrition or payment tables were introduced.

## 5. Scientific content and editorial policy

Publication requires complete approved AZ/EN names, descriptions, cautions and at least two nonempty instruction steps; primary muscle involvement; valid bilingual taxonomy; appropriate resistance/equipment and load/assistance tracking; provenance; HTTPS references; and editorial approval. Database-authoritative publishing staff identity and review time are recorded, alongside the last editor. Drafts may remain incomplete. Deferred PostgreSQL checks prevent published content losing required translations/relationships within the transaction.

Approval is an accountable editorial judgment. Validation establishes structural consistency, not scientific truth, actual reading of a reference, or individual suitability. HTTPS sources are stored as references; the server never fetches arbitrary submitted URLs. Corrections follow edit → review → publish. There is no elaborate scientific publication/revision system.

The six candidates contain original bilingual wording prepared after inspecting these technique references on 2026-10-08:

- [ACE bodyweight squat](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/).
- [NASM push-up](https://www.nasm.org/resource-center/exercise-library/push-up).
- [NASM plank](https://www.nasm.org/resource-center/exercise-library/plank).
- [NASM dumbbell Romanian deadlift](https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift).
- [NASM band-assisted pull-up](https://www.nasm.org/resource-center/exercise-library/band-assisted-pull-up).
- [NASM goblet squat](https://www.nasm.org/resource-center/exercise-library/goblet-squat).

These are technique references, not exercise-specific systematic reviews. Some inspected pages contain broad safety/suitability claims and unrelated boilerplate; those claims were not adopted. No credentialed human exercise-science validation or native-language editorial sign-off is claimed. Source-inspection dates are not human approval evidence. Imported candidates remain unapproved drafts until a staff reviewer approves both translations and content. Automated test approvals exist only in disposable databases and are explicitly identified as fixtures.

Guidance avoids rankings, invented activation percentages, guaranteed safety, medical equivalence and prescriptions. Muscle involvement is described as practical primary/secondary contribution, not exclusivity. Detail pages explain recording conventions: repetitions; total external mass in kilograms plus repetitions; assistance reference plus repetitions; seconds; or metres plus seconds. External mass sums both dumbbells or a bar and plates where applicable; body mass is separate. Band references are not invented kilogram equivalents or comparable across bands/machines. Actual workout logging and prescription algorithms remain deferred.

## 6. Administration and authorization

Functional localized screens list all lifecycle states, create drafts, edit metadata/translations/relationships, validate saved content, publish and archive. Forms preserve submitted fields on validation failure and provide localized publication requirements, error summaries and pending feedback. Published slug/code fields are read-only as appropriate; the server/database independently enforce immutability.

Every management service locks the Actor's user row and re-resolves session, active status, email verification, current roles/permissions and recent staff MFA inside its transaction. Caller-owned permission fields are ignored. Existing `exercises.read` and `exercises.write` permissions are used; there is no new role or universal SUPERADMIN bypass. No unrelated private fitness-data access was granted.

Exercise mutations also lock the exercise row and compare a supplied version. Different administrators competing with the same version produce one success and one conflict. Relationship replacement and lifecycle changes commit together; constraint failures roll back the entire edit. Strict explicit contracts reject uncontrolled mass assignment. Clients receive only allowlisted error codes, never raw SQL/provider exceptions.

A polished login/MFA UI remains outside this slice. Management consumes the real existing Better Auth session and returns localized denial when absent/insufficient. Browser tests authenticate through actual password and TOTP endpoints; no runtime bypass was introduced.

## 7. AZ/EN public behavior

Routes: `/az/exercises`, `/en/exercises`, and `/{locale}/exercises/{slug}`. Both languages have public cards/details, filters, empty/error/loading feedback, taxonomy labels and full management copy. The existing homepage links to the library. Canonical/alternate metadata includes both locales; robots permits library paths and the sitemap includes the foundation/library entry pages. Dynamic detail URLs are deliberately omitted from the static sitemap.

Public SQL predicates require published/approved state. DTOs explicitly exclude provenance notes, reviewer/editor identity and private management metadata. Draft/archived direct URLs return HTTP 404 in both locales. No public catalog API was added. The feature works without images. Initial HTML and filtering also work without JavaScript; search uses native GET navigation with a small client pending indicator. A streaming loading boundary was removed after browser testing proved it stranded no-JavaScript users.

## 8. Search, filtering and pagination

`q` is a literal localized name prefix, bounded to 100 characters. `muscle`, `equipment`, `tracking` and `page` are shareable URL parameters. Pages are bounded to 12 rows; page numbers are 1–10000. Name/UUID ordering stabilizes pagination. Invalid arrays/values receive localized errors; unknown valid taxonomy codes produce no matches. Wildcards, backslashes and SQL-injection strings are treated literally through escaped, parameterized SQL.

Equipment filtering matches any required item in any configuration, not possession of a complete setup; details show the complete AND/OR requirements. Optional equipment is excluded. Muscle filters include meaningful primary or secondary contributions.

The generated search key uses PostgreSQL 17 UTF8 `pg_c_utf8`, with explicit Azerbaijani dotted/dotless I mapping, independent of an ASCII-only host/database C locale. See [PostgreSQL's collation documentation](https://www.postgresql.org/docs/17/collation.html). Prefix/tracking and relationship indexes support actual queries. There is no fuzzy/substring/accent-insensitive engine, Redis or search service. A major PostgreSQL/Unicode upgrade requires validating/recomputing generated search keys and indexes.

## 9. Legacy data assessment

Read-only reference: `65be4880b38083d14085e7d283f609950625b4f1`. The JSON inventory records 250 exercises, no exact duplicate IDs/case-folded English names, no AZ translations and 50 missing image mappings. The old provider used static records and per-user localStorage, which was not restored.

Free-text equipment mixes commas, slashes, OR and optional annotations; automatic punctuation splitting would lose setup meaning. Near variants such as Farmer's Walk Hold versus Farmer's Walk (Heavy), and Renegade Row versus its bodyweight-labelled variant, need semantic review. Legacy mechanics/force mix “Isolation,” “Static,” “Isometric” and movement direction. Muscle targets combine regional labels and groups; difficulty labels lack an evaluation method. Provenance, approval, source review and explicit tracking conventions are absent from the observed schema. None of these records was silently treated as verified production truth.

## 10. Initial content and import

Six candidates: bodyweight squat, push-up, forearm plank, dumbbell Romanian deadlift, band-assisted pull-up and goblet squat. They cover repetitions, loaded repetitions, assisted repetitions and duration; goblet squat demonstrates dumbbell OR kettlebell, and assisted pull-up demonstrates bar AND band. All launch import approvals are false.

`npm run exercises:import -- USER_UUID SESSION_UUID [--dry-run|--apply]` uses an explicit `DATABASE_DIRECT_URL` and a real verified staff session with recent MFA. Dry-run is the default. The importer validates the full bounded batch before writing, detects duplicate codes/slugs/localized names, checks taxonomy and serializes competing imports with an advisory lock. Inserts are transactional drafts with approvals cleared. Existing matching code/slug records are preserved without overwriting edits; mismatching identity collisions fail. Repeat imports are no-ops for existing entries. This imports curated candidates, not the unreviewed legacy collection. Semantic near-duplicate review remains human work.

## 11. Legacy media and deferral

The reference actually contains 203 exercise-related raster files totaling 1,137,730,877 bytes (~1.14 GB / 1.06 GiB): 202 PNGs (1,131,963,757 bytes) and one JPG (5,767,120 bytes). Two hundred are record-associated public PNGs; the remainder includes page/background artwork. No exact duplicate blobs/shared record-image mappings were found. Extensions describe the inventory; two sampled public assets had genuine PNG signatures and dimensions 2752 × 1536. This was not a full perceptual/biomechanical/licensing audit.

The sampled bench-press illustration has an apparently inclined backrest despite the flat-bench record, warranting review. Stylized muscle highlighting cannot establish exclusive involvement, measured activation or a correct movement sequence. No reuse/licensing rights were inferred from possession in Git.

All original assets remain recoverable and unchanged. No collection was copied into Next `public` or PostgreSQL. Two ignored local inspection copies were used for visual assessment. There are no approved media references yet, so no speculative media table/reference field was added. A later `exercise_media` relation can reference exercise UUID plus independent asset identity and carry order, role, review, provenance/licence and optimized variants. R2, transcoding, uploading and delivery pipelines remain deferred without requiring changes to canonical exercise identity.

## 12. Publication and cache consistency

All reads/writes use the same PostgreSQL source. Public queries are dynamic with no persistent catalog data/response cache or static generation. Count/page/detail hydration uses repeatable-read, read-only transactions; relationship queries execute sequentially on each transaction connection. Admin pages are dynamic and noindex. Publication and archive visibility changes were verified without restart/rebuild in a separate anonymous browser context. Previously delivered browser documents cannot be remotely erased.

## 13. Executed test counts

| Suite                             | Actual successful result                              |
| --------------------------------- | ----------------------------------------------------- |
| Unit                              | 7 files, 58 tests                                     |
| PostgreSQL integration            | 2 files, 61 tests (48 identity/security + 13 catalog) |
| Existing production browser suite | 15 Chromium tests                                     |
| Catalog production browser suite  | 8 Chromium tests                                      |
| Combined E2E gate                 | 23 tests                                              |

Catalog integration covers migration replay, taxonomy, strict authorization/forged privilege rejection, fresh MFA/current role/status, drafts, publication, both locales, public DTO projection, AND/OR equipment, editing/demotion, archive/identity guards, two-admin conflicts, FK/uniqueness/locale/deferred checks, transaction rollback, Unicode search, bounded pagination, literal wildcard/injection inputs and idempotent imports.

Browser tests cover AZ/EN browsing/detail, combined filters/search, shareable empty/invalid queries, pagination, unpublished/archived HTTP 404, anonymous/member management denial, real staff MFA create/edit/validate/publish/archive, cross-context visibility, and 375px/no-JavaScript browsing. Desktop/mobile screenshots were visually inspected. Chromium on Windows was executed; other browsers and remote Linux CI were not executed in this session.

## 14. Quality gates and environment

| Gate                           | Actual result                                          |
| ------------------------------ | ------------------------------------------------------ |
| Node / npm                     | 24.12.0 / 11.6.2                                       |
| `npm ci`                       | PASS with the existing pinned lockfile                 |
| `npm run typecheck`            | PASS                                                   |
| `npm run lint`                 | PASS, zero warnings                                    |
| `npm run format:check`         | PASS                                                   |
| `npm run test:run`             | PASS, 58 tests                                         |
| `npm run db:generate`          | PASS, no pending schema differences                    |
| `npm run db:check`             | PASS                                                   |
| Migration CLI                  | PASS twice against a fresh disposable child database   |
| `npm run test:integration`     | PASS, 61 real PostgreSQL tests                         |
| `npm run build`                | PASS, public/admin catalog routes dynamically rendered |
| `npm run test:e2e` after build | PASS, 15 + 8 tests                                     |
| `npm audit --omit=dev`         | PASS, zero production vulnerabilities                  |
| `git diff --check`             | PASS                                                   |

The first restricted `npm ci` could not resolve optional package metadata; the registry-enabled retry passed without changing dependencies/lockfile. A restricted unit run encountered a Windows sandbox temporary-file failure; the normal-host rerun passed. Earlier implementation/test-fixture failures were corrected, including filter SQL parentheses/escaping, the extended migration table inventory, Unicode folding, empty auth redirects, self-signed test CA trust, test environment parsing, ambiguous alert locators, publication timing assertions and no-JavaScript streaming. Final passing gates did not skip tests or weaken auth/security assertions.

All migration/integration/browser data writes targeted new UUID-named child databases of the verified local PostgreSQL 17.11 test instance. The base was not reset or migrated during verification. No production/unidentified database was touched. Local test TLS was explicitly configured with a short-lived certificate; keys and transient credentials are ignored and not committed.

## 15. Operational instructions and trade-offs

Apply reviewed migrations only to an explicitly identified target with `DATABASE_DIRECT_URL`; application startup/build never migrates. Runtime uses the existing backend environment and ingress/auth requirements. Import candidates in dry-run mode, then apply as a staff reviewer, review both locales in `/{locale}/admin/exercises`, save, validate and publish. Internal user/session UUIDs for the importer are not bearer session tokens; do not paste cookies/tokens into command history.

Integration needs the existing isolated `DATABASE_TEST_URL`. The full E2E gate additionally needs a TLS-enabled disposable local PostgreSQL 17 UTF8 cluster, localhost certificates, and ports 3000/3001/3443 free. With OpenSSL available:

```sh
export DATABASE_TEST_URL=postgresql://apexpro_test:local-test-only@127.0.0.1:55432/apexpro_test
node --conditions=react-server --import=tsx scripts/prepare-catalog-test-tls.ts --configure-test-cluster
export CATALOG_TEST_CERT="$PWD/.stage2-local/tls/server.crt"
export CATALOG_TEST_KEY="$PWD/.stage2-local/tls/server.key"
npm run build
npm run test:e2e
```

The explicit TLS setup command modifies only the disposable test cluster's TLS configuration and reloads it. PostgreSQL COPY creates its certificate/key files with server ownership and mode 0600. It is not an application/migration side effect. Windows can reuse equivalent local certificates using `--reuse-certificate`; this session generated them with the bundled Python cryptography library. Never run this setup against a non-disposable cluster. CI includes the setup step and certificate paths; that remote job remains unexecuted here.

Catalog E2E starts a production `next start` behind a test-only HTTPS proxy that overwrites the trusted IP header. PostgreSQL runtime uses `verify-full` and the fixture certificate as CA. The original Stage 3 run allowed the self-signed certificate in the browser. This historical setting is superseded by the [S6-B TLS recovery](stage-6-hotfix-f1.md): browser/readiness verification remains enabled and requires explicit test-certificate trust, including Node's additional CA file. Setup registers/verifies users and enrolls/verifies real TOTP through Better Auth with captured test email. ADMIN grants and simulated content approvals exist only in the isolated child DB. No email-provider delivery or runtime auth bypass is used.

Teardown drops only the recorded generated child DB and deletes ephemeral credential manifests. Interrupted runs can invoke `node --conditions=react-server --import=tsx scripts/catalog-e2e-cleanup.ts`; it validates the local test URL and UUID-shaped database name before cleanup. Forced fixture teardown can log safe pool-disconnection envelopes during shutdown. Screenshots/traces remain under ignored `test-results`.

## 16. Remaining limitations

Human scientific/native-AZ editorial approval of candidates is pending. Source references are not clinical validation. No general legacy importer, perceptual media/license review, production media, media infrastructure, taxonomy editor, revision archive, restore operation or polished login/MFA UI was added. Search is prefix-based; taxonomy is intentionally small and versioned. Dynamic queries prioritize consistency over caching; no large-scale performance/load benchmark was run. Detail sitemap expansion and future historical snapshots need separate design. No production deployment/migration/import and no remote CI execution were performed. Stage 4 was not started.

## 17. Exact changed/created file inventory

<!-- inventory -->

45 files: 31 created, 14 modified. No tracked file was deleted.

| Change   | Repository-relative file                           |
| -------- | -------------------------------------------------- |
| Modified | `.github/workflows/ci.yml`                         |
| Modified | `README.md`                                        |
| Modified | `drizzle.config.ts`                                |
| Modified | `drizzle/meta/_journal.json`                       |
| Modified | `package.json`                                     |
| Modified | `src/app/[locale]/(marketing)/page.tsx`            |
| Modified | `src/app/robots.ts`                                |
| Modified | `src/app/sitemap.ts`                               |
| Modified | `src/db/client.ts`                                 |
| Modified | `src/i18n/locales.test.ts`                         |
| Modified | `src/i18n/messages/az.json`                        |
| Modified | `src/i18n/messages/en.json`                        |
| Modified | `tests/e2e/foundation.spec.ts`                     |
| Modified | `tests/integration/identity.test.ts`               |
| Created  | `docs/engineering/stage-3-completion.md`           |
| Created  | `docs/engineering/stage-3-legacy-inventory.json`   |
| Created  | `drizzle/0005_mushy_marvel_zombies.sql`            |
| Created  | `drizzle/0006_exercise_invariants.sql`             |
| Created  | `drizzle/0007_exercise_search.sql`                 |
| Created  | `drizzle/meta/0005_snapshot.json`                  |
| Created  | `drizzle/meta/0006_snapshot.json`                  |
| Created  | `drizzle/meta/0007_snapshot.json`                  |
| Created  | `playwright.catalog.config.ts`                     |
| Created  | `scripts/catalog-e2e-cleanup.ts`                   |
| Created  | `scripts/catalog-e2e-server.ts`                    |
| Created  | `scripts/catalog-e2e-teardown.ts`                  |
| Created  | `scripts/import-exercises.ts`                      |
| Created  | `scripts/prepare-catalog-test-tls.ts`              |
| Created  | `src/app/[locale]/admin/exercises/[id]/page.tsx`   |
| Created  | `src/app/[locale]/admin/exercises/page.tsx`        |
| Created  | `src/app/[locale]/exercises/[slug]/page.tsx`       |
| Created  | `src/app/[locale]/exercises/page.tsx`              |
| Created  | `src/db/schema/exercises.ts`                       |
| Created  | `src/features/exercises/domain/catalog.test.ts`    |
| Created  | `src/features/exercises/domain/catalog.ts`         |
| Created  | `src/features/exercises/domain/initial-content.ts` |
| Created  | `src/features/exercises/server/actions.ts`         |
| Created  | `src/features/exercises/server/repository.ts`      |
| Created  | `src/features/exercises/server/service.ts`         |
| Created  | `src/features/exercises/ui/editor.tsx`             |
| Created  | `src/features/exercises/ui/search-form.tsx`        |
| Created  | `src/features/exercises/ui/shell.tsx`              |
| Created  | `tests/catalog-e2e/catalog.spec.ts`                |
| Created  | `tests/integration/catalog-database.ts`            |
| Created  | `tests/integration/exercises.test.ts`              |

## 18. Final verdict

**PASS WITH NOTES.** The authorized staff-MFA create/edit/publish workflow, localized public reading and search/filter/pagination, archive visibility, real PostgreSQL integrity and the full regression gate are verified. Human scientific/native-AZ content approval, deployment and remote CI execution remain explicitly pending. The work is ready for human code/content review; no Stage 4 work, commit or merge was performed.
