# Stage 3 PostgreSQL integrity remediation

Verified on Windows against local PostgreSQL 17.11 on 2026-10-08 (Asia/Baku).

**Verdict: PASS WITH NOTES.** The four reported publication-integrity bypasses are corrected within the ordinary SQL/DML security boundary. All required local gates pass. The notes concern deliberate taxonomy/URL policy limits, write contention, development dependency advisories, and local-only verification; they are not known publication bypasses.

## Repository and scope

Before and after: branch `feature/exercise-catalog`, HEAD `2f824519b9dcf14f664dc5190cf4077eef38676d`. The initial tree contained 14 modified tracked files and the existing untracked Stage 3 implementation. That work was preserved. The final tree remains uncommitted, with the corrective migration, tests and report added. No commit, merge, push, reset, rebase, branch switch or Stage 4 work occurred. No committed Stage 1/2 migration changed. The existing Stage 3 migrations 0005–0007 were also preserved.

Reviewed the Stage 3 completion report, migration SQL and metadata, Drizzle schema, domain contracts, repository, authorized services, public detail rendering, catalog fixture and relevant tests. No schema/model redesign, dependency change, UI redesign, media pipeline or future training feature was introduced. Source links retain their existing presentation; malformed references are omitted safely.

## Reproduction evidence and root causes

The baseline regression run used a fresh isolated database with the original 0000–0007 chain: **36 tests, 16 passed and 20 failed**. All 13 existing catalog workflow tests passed. New direct-SQL rejection assertions exposed successful bypasses. Each destructive regression used a dedicated transaction, forced deferred constraints to evaluate with `SET CONSTRAINTS ALL IMMEDIATE`, and rolled back, so one reproduced defect could not poison later tests.

1. **Relationship reassignment.** Updating `exercise_id` on translations, muscle assignments or equipment requirements succeeded when moving rows from a published exercise to a draft. The deferred trigger selected `COALESCE(NEW.exercise_id, OLD.exercise_id)`, which checked only the draft destination. The published source lost its mandatory relationships. All three reassignment regressions failed against the original SQL.
2. **Taxonomy and TRUNCATE.** Taxonomy translation deletion did not enqueue any publication check. Row triggers also never ran for TRUNCATE. All five child-table TRUNCATE assertions failed against the original SQL. The retained upgrade test separately applies 0000–0007, commits blank-label updates and translation deletions for both a referenced muscle and referenced equipment, asserts the stored mutation and still-published status, and restores the taxonomy before testing the upgrade. These are executed reproductions, not source-only conclusions.
3. **Concurrency.** Two independent connections deleted different primary muscles. Without early parent synchronization, each validation could see the other transaction's still-visible original row. A temporary baseline reproduction executed A-delete, B-delete, A-`SET CONSTRAINTS ALL IMMEDIATE`, B-`SET CONSTRAINTS ALL IMMEDIATE`, A-commit, B-commit. Both committed; a third connection's persisted-state assertion found `{status: 'published', primaries: 0}`. The repaired suite retains the corresponding two-connection rejection and final-state tests under initially deferred and explicit immediate constraints. The original reproduction test was temporary because its expected outcome is an invalid publication; it is not a disabled regression.
4. **Arrays and URLs.** SQL three-valued logic made predicates such as `s NOT LIKE 'https://%'` and `btrim(s) = ''` miss NULL elements. Default `btrim` also missed tab/newline-only instructions. Prefix matching accepted `https://`, repaired-looking authorities, whitespace in hosts, out-of-range ports and malformed percent escapes. Baseline tests reproduced NULL source/instruction elements, tab/newline instructions and those malformed URLs. Ordinary empty/space-only instructions and empty sources were already rejected; the remediation preserves that behavior. The retained upgrade test also commits a publication containing `https://` under 0007, then proves 0008 refuses to accept that persisted state.

## SQL corrections

The additive custom migration is `drizzle/0008_exercise_integrity.sql`.

- `protect_catalog_relationship` runs BEFORE INSERT/UPDATE/DELETE on all three exercise child tables. Relationship ownership is immutable: reassignment raises SQLSTATE `23514`. The application replaces relationships within their existing parent and has no ownership-transfer workflow.
- The same function rejects statement-level TRUNCATE for exercise translations, muscle assignments and equipment requirements, including when the table is empty.
- `protect_catalog_taxonomy` runs BEFORE INSERT/UPDATE/DELETE on both taxonomy translation tables. Existing `(code, locale)` identities cannot change or be deleted; labels must remain meaningful. Nonempty label corrections and new translation inserts remain allowed. Statement-level guards reject TRUNCATE. This treats the existing versioned taxonomy as an append-only identity set, including unused translations; deletion is deliberately not an ordinary editorial operation.
- Foreign keys continue to protect taxonomy base identities in use. `TRUNCATE ... CASCADE` through muscle, equipment or exercise reaches the guarded tables and is rejected. No table is silently exempted via CASCADE.
- The replacement publication function reads the persisted final exercise and relationships and retains every existing approval, reviewer, translation, primary-muscle, equipment, tracking and taxonomy requirement.
- `meaningful_exercise_text` trims the ECMAScript `String.trim` whitespace set, including vertical tab, nonbreaking space, Unicode spaces and BOM. Explicit `chr(11)` handles vertical tab correctly in PostgreSQL escape strings. SQL/application parity is tested.
- Published instructions must be a one-dimensional array of 2–20 non-NULL meaningful strings, each at most 1000 characters. Names, descriptions and cautions retain meaningful-content requirements and enforce the existing application bounds of 160/2000/2000 characters. Provenance must be meaningful and at most 4000 characters.
- Published sources must be a one-dimensional array of 1–12 non-NULL references, each at most 2048 characters and accepted by `valid_exercise_source`.

Draft exercises may still store incomplete content and relationships. They cannot transition into publication with malformed persisted data. The service now parses the reconstructed persisted input before validation/publication, rather than assuming it still conforms to an input accepted earlier. Archiving remains possible even if legacy draft/publication content requires repair.

## Concurrency, lock policy and deadlocks

Each relationship mutation selects its single immutable parent `FOR NO KEY UPDATE NOWAIT`, then executes a real non-key MVCC update (`updated_at = updated_at`) before changing the relationship. The parent lock lasts until transaction end. The no-op assignment does not change editorial timestamps, application versions or canonical identity.

The real write matters: a repeatable-read or serializable transaction with a snapshot predating a committed relationship change must fail with `40001`, rather than merely acquire a lock and validate an obsolete snapshot. Read-committed volatile trigger queries inspect current committed state plus their own changes. See PostgreSQL's [consistency-check guidance](https://www.postgresql.org/docs/17/applevel-consistency.html) and [trigger visibility rules](https://www.postgresql.org/docs/17/trigger-datachanges.html).

The policy is consistent for insert/update/delete and for every relationship type: one parent, immediate nonwaiting lock acquisition, real parent write, deferred final validation. Parent-row updates already synchronize direct exercise metadata/lifecycle writes. Taxonomy changes cannot remove localization completeness, so they need no traversal or locking of all referencing parents. Valid label corrections can proceed while an exercise is being edited.

Arbitrary SQL can visit multiple parents in any order. The guard deliberately **never waits for a conflicting parent lock**; it rejects with `55P03`. Thus opposite parent visitation orders cannot introduce a parent-lock waiting cycle, and unrelated exercises are not globally serialized. The regression suite executes reversed parent order and verifies rollback plus persisted edits. Application workflows already lock their parent before replacing children. `55P03` is mapped to the existing public `CONFLICT` result.

PostgreSQL may acquire a target child tuple lock before invoking a BEFORE ROW trigger. Two statements targeting the same child tuple can therefore wait before reaching the guard. That is ordinary row contention, not a failure of parent serialization. The parent-contention tests intentionally mutate different child rows, and impose a two-second statement timeout so unintended waits fail. No claim is made that this eliminates every deadlock a caller can construct with arbitrary cross-table SQL. PostgreSQL aborts detected deadlocks; the guards ensure no successful combination leaves an invalid publication. Fail-fast parent acquisition avoids adding a waiting edge to the parent/child inversion in application versus direct-SQL workflows.

Early synchronization, deferred/immediate validation, repeatable-read/serializable stale snapshots, all relationship mutation types, independent parents and reverse parent visitation were verified against real PostgreSQL. The broader argument for arbitrary successful SQL combinations is source-level reasoning supported by those deterministic interleavings, not exhaustive enumeration of every schedule.

## URL policy and rendering

SQL and Zod now share a conservative URI grammar: lowercase `https://`, ASCII DNS labels with an alphabetic final label, DNS name length at most 253, optional TCP port 1–65535, and RFC 3986 URI characters or valid percent escapes. Credentials, IP literals, backslashes, whitespace, missing hosts, browser repair syntax and malformed percent escapes are rejected. Punycode subdomain labels are accepted; nonalphabetic/punycode top-level labels are outside this policy. References requiring another format need an explicit policy extension and corresponding SQL/application tests.

This validates reference syntax. It does not prove DNS resolution, remote availability, scientific relevance, licensing or human editorial approval. The application never fetches submitted references. Editorial approval and accountable reviewer attribution remain required.

`safeSourceReference` validates before parsing a URL and catches parsing failures. The server-rendered `SourceLinks` component omits malformed stored values. An actual React server-rendering test supplies NULL, `https://`, a script URI and a valid reference; it verifies that rendering succeeds and emits only the valid link. SQL/Zod corpus tests cover valid URLs and malformed hosts, ports, escapes, whitespace and overly long DNS names.

## Archive fixture

`scripts/catalog-e2e-server.ts` now throws unless publication succeeds, throws unless archiving succeeds, then queries PostgreSQL and requires `status = 'archived'`. The existing browser test subsequently asserts HTTP 404 and localized not-found content for the archived route in AZ and EN. A draft can no longer impersonate a successful archive fixture.

## Migration discipline and metadata

Appending 0008 was safer than editing an existing uncommitted migration: it preserves the reviewed 0005–0007 bytes and supports already-applied disposable databases as well as empty databases. Drizzle CLI generated the custom migration's snapshot and journal entry. Table definitions do not change; custom functions/triggers remain migration SQL, as with 0006. Snapshot 0008 represents the same tables as 0007 with the correct snapshot chain identity. Drizzle generation reports no changes; metadata checking passes.

The upgrade checks existing taxonomy labels and enqueues validation of every existing published exercise. Invalid existing publication data rolls back the entire migration, including its functions/triggers and journal entry; it is not silently demoted or accepted. The upgrade test proves rollback at eight applied migrations, repair of the malformed reference, successful upgrade to nine migrations, replay without duplication, identity/status preservation and subsequent malformed-reference rejection.

All writes used UUID-named child databases of the identified local test cluster (`127.0.0.1:55432`, base `apexpro_test`, PostgreSQL 17.11). Child databases were dropped after use. The base was not reset or migrated; no unidentified or production database was used. The actual migration CLI applied all nine migrations twice to a new empty child database, then checked the persisted journal count.

## Regression coverage and gates

The catalog suite now has 62 tests, including the original 13 workflows. The separate upgrade test and original 48 identity/security tests bring integration coverage to 111 tests. Added coverage proves reassignment rejection for all three relationships; taxonomy destructive mutation rejection and valid corrections; direct and cascading TRUNCATE rejection; NULL/blank/Unicode-whitespace instruction rejection; malformed source rejection and grammar parity; instruction shape/bounds; persisted draft validation; early synchronization for all relationship DML; deferred/immediate primary removal; stale-snapshot aborts; independent parents; reversed parent order; and retained historical taxonomy reproduction plus safe upgrade.

| Gate                                                         | Final result                                   |
| ------------------------------------------------------------ | ---------------------------------------------- |
| Node / npm                                                   | 24.12.0 / 11.6.2                               |
| `npm ci`                                                     | PASS; pinned lockfile unchanged                |
| `npm run typecheck`                                          | PASS                                           |
| `npm run lint`                                               | PASS, zero warnings                            |
| `npm run format:check`                                       | PASS                                           |
| `npm run test:run`                                           | PASS, 9 files / 75 tests                       |
| `npm run db:generate`                                        | PASS, no schema changes                        |
| `npm run db:check`                                           | PASS                                           |
| Fresh migration chain and CLI replay                         | PASS, 9 migrations, applied twice              |
| `npm run test:integration`                                   | PASS, 3 files / 111 tests                      |
| Historical taxonomy / upgrade test after its final extension | PASS, 1 test                                   |
| `npm run build`                                              | PASS                                           |
| `npm run test:e2e` after build                               | PASS, 15 foundation + 8 catalog Chromium tests |
| `npm audit --omit=dev`                                       | PASS, zero production vulnerabilities          |
| `git diff --check`                                           | PASS                                           |

Initial restricted attempts encountered registry optional-metadata resolution, Windows temporary-file errors, local-network denial and a build directory permission error. Normal-host retries passed; no lockfile regeneration or disabled tests were used. Intermediate fixture errors and overly broad row-contention expectations were corrected. The complete install reported five high-severity advisories in the broader dependency tree; the required production-only audit reported zero. Dependency upgrades were outside this targeted remediation.

## Exact files changed by this remediation

Existing Stage 3 files modified:

- `drizzle/meta/_journal.json`
- `scripts/catalog-e2e-server.ts`
- `src/app/[locale]/exercises/[slug]/page.tsx`
- `src/features/exercises/domain/catalog.ts`
- `src/features/exercises/server/service.ts`
- `tests/integration/catalog-database.ts`
- `tests/integration/exercises.test.ts`
- `docs/engineering/stage-3-completion.md` (links this corrective report)

New files:

- `drizzle/0008_exercise_integrity.sql`
- `drizzle/meta/0008_snapshot.json`
- `src/features/exercises/domain/source-reference.ts`
- `src/features/exercises/domain/source-reference.test.ts`
- `src/features/exercises/ui/source-links.tsx`
- `src/features/exercises/ui/source-links.test.ts`
- `tests/integration/catalog-upgrade.test.ts`
- `docs/engineering/stage-3-integrity-remediation.md`

All other initial modified/untracked Stage 1–3 files remain prior work. Ignored local logs and disposable verification helpers are not deliverables.

## Remaining limits and debt

- The guarantee assumes ordinary DML with enabled triggers and restrictive foreign keys. Superusers, owners performing DDL, trigger disabling, replication-mode changes or replacing validation functions are outside the supported boundary. Runtime roles must not have those powers.
- Taxonomy identity removal/rekeying is intentionally unavailable, including unused translation rows. A future reviewed taxonomy migration can introduce retirement/replacement semantics. Draft exercise editing, initial seed behavior, taxonomy additions and nonempty label corrections remain available.
- Contending direct relationship writers may receive `55P03`; stale snapshot writers may receive `40001`. Whole transactions should be retried when appropriate. The existing application exposes a conflict without raw SQL exceptions. Real parent writes add WAL/dead-tuple overhead; relationship replacement can enqueue repeated publication checks. Optimizing that overhead is deferred.
- Browser verification used Chromium on Windows. Remote Linux CI and additional browsers were not executed. No production deployment or production data repair was performed. E2E teardown can log sanitized dependency failures while disposable database connections are forcibly closed; all browser assertions passed.
- Reference grammar is deliberately conservative and mirrored in SQL and TypeScript. Parity tests guard the current policy; future changes must update both. No remote reference fetching or scientific/editorial verification was added.
- Existing human content approval requirements and the deferred Stage 4 feature set remain unchanged.
