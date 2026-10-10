# Stage 5 final dependency security remediation

Date: 2026-10-10 (Asia/Baku). Work remains uncommitted for a focused independent final audit.

## Scope and starting state

Verified branch `feature/training-programs` and HEAD
`9ce6fd9c967e14155c53e7cc4a3125285df28dbb` before editing. The existing Stage 5
implementation, migrations 0011–0014 and their regression tests were uncommitted.
Reviewed tracked diffs, the untracked Stage 5 implementation and migration/test
infrastructure, the previous integrity report, migration 0008, migrations 0011–0014,
catalog trigger dependencies, program schema, repository, service and DTO mapping.
Read the installed Next.js Server/Client Components guide; no App Router, UI,
scientific content or application authorization changes were needed.

The two independent audit findings were reproduced with actual PostgreSQL 17.11 before
adding correction 0015. All writes used UUID-named disposable child databases on
the existing local PostgreSQL test cluster, `127.0.0.1:55432/apexpro_test`.
The base was used to create/drop children, not migrated or populated. No persistent
`apexpro_dev` or production database was changed. No Stage 6 work was introduced.

## Executed historical reproductions

Historical tests retain the complete applied-0014 chain, rather than mocking
functions or dropping guards. Fixtures first publish valid canonical exercises.

1. **MAJOR: publication shadowing.** Archive a valid exercise; on a restricted
   DML/TEMP connection create `pg_temp.exercise` from that row and set its status
   to draft. Directly update `public.exercise` to published with empty provenance.
   Under 0014 this committed; a separate connection confirmed the real persisted
   row was published with empty provenance. The deferred publication function
   inspected the temporary draft row and returned early. A complete S5 template
   referencing this corrupted real canonical row then published and loaded through
   `publicProgram`: this demonstrates the actual downstream trust dependency.
2. **MAJOR: relationship synchronization.** A second connection explicitly locks
   the real exercise with `FOR UPDATE`. The DML/TEMP connection edits a real
   translation's non-key description with a draft temporary exercise present.
   Under 0014 that edit commits despite the real parent lock: both the relationship
   guard's lock and its no-op MVCC write were redirected to the temporary parent.
   No FK key change is involved, avoiding accidental FK lock evidence.
3. **MINOR: publication timestamps.** Otherwise valid complete published templates
   accept `published_at = 'infinity'` and `'-infinity'` separately under 0014.
   SQL text queries confirm the persisted value in each case; real `publicProgram`
   calls reject with `RangeError` when `toISOString()` encounters the invalid Date.

The first pre-correction execution passed all three historical reproduction tests.
Later final-chain runs retain these historical reproductions and separately verify
corrected behavior. All reproduction databases and temporary roles are cleaned up.

## Root causes and exact corrections

Migration `0015_catalog_dependency_security.sql` is additive. Committed migrations
0000–0010 and original Stage 5 migrations 0011–0014 remain byte-identical.

`protect_catalog_relationship()` and `enforce_exercise_publication()` from 0008
used unqualified persistent relation references and had no fixed function
search_path. The latter also resolves `exercise%ROWTYPE` and the catalog
translation/muscle/equipment tables. This lets temporary relations precede public
relations under the caller's default execution context.

0015 uses `ALTER FUNCTION public.<name>(...) SET search_path TO pg_catalog, public,
pg_temp` for both affected functions. It fixes the same execution context for
`protect_catalog_taxonomy()`, `meaningful_exercise_text(text)` and
`valid_exercise_source(text)`, the directly related guard/helpers. Taxonomy and
text/source helpers do not themselves read catalog tables; no additional temporary
relation exploit is claimed for them. `protect_exercise_identity()` only compares
trigger OLD/NEW values and needs no relation-resolution correction.

This resolves built-ins through pg_catalog, persistent catalog tables/types and
helpers through trusted public, and places pg_temp explicitly last. Caller-defined
schemas and `$user` are excluded. It follows PostgreSQL's documented requirement
to explicitly put the temporary schema after trusted schemas in sensitive function
resolution ([CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html)).
The function bodies, owners, trigger bindings and invoker security remain unchanged:
upgrade regressions compare `prosrc`, `proowner` and `prosecdef` before/after, and
assert all five `proconfig` values. No SECURITY DEFINER or authorization bypass
was introduced.

The publication timestamp column was non-null but lacked a finite-value check.
0015 adds validated CHECK `publication_timestamp_finite` on
`public.template_publication`, with `isfinite(published_at)`. The Drizzle
`templatePublication` schema declares the matching check. PostgreSQL documents
`isfinite(timestamp)` as excluding timestamp infinities
([date/time functions](https://www.postgresql.org/docs/17/functions-datetime.html)).
Defaults and actual stored valid publication times are preserved; the service still
serializes the real timestamp with `toISOString()`. No fabricated fallback date or
client-side masking was added.

## SQL privileges and locking

Runtime must be a non-owner with appropriate SELECT/INSERT/UPDATE/DELETE grants;
catalog relationship edits also require the existing parent UPDATE/lock privileges.
TEMP is permitted and deliberately granted in the regression. Runtime must have
no persistent-public-schema CREATE, ownership, superuser, role/database creation,
replication, BYPASSRLS or trigger/function alteration capabilities. Migration
credentials must own the affected functions/tables or have legitimate deployment
authority; migration does not change their ownership or guess deployment role names.

Each relevant restricted-role test grants SELECT plus DML only on the exercised
catalog/program tables, and database TEMP. The NOLOGIN role is exercised by SET ROLE
on a test-administrator connection; SQL executes as the restricted current_user.
Tests assert effective DML/TEMP, no public CREATE/TRUNCATE, no exercise ownership
and all administrative role flags false. RESET ROLE, DROP OWNED and DROP ROLE
clean up only that UUID-named test role and its disposable-database grants/temporary
objects. Test administrative credentials are not a recommended runtime identity.

The public schema must remain trusted, including inherited privileges and grants
to PUBLIC. Existing local provisioning separates runtime and deployment roles;
the previous 0014 report records its DML-only grants. Live persistent deployment
ACLs were deliberately not queried or altered. Operators must verify that actual
deployment role memberships/default grants satisfy these assumptions.

Two independent connections now prove real-parent synchronization in both orders:
holding the real exercise FOR UPDATE makes a shadowed relationship edit fail with
`55P03`, including the exercise relation lock message; holding an actual relationship
edit transaction makes the second connection's real-parent FOR UPDATE NOWAIT fail
with `55P03`. Locks are acquired explicitly before the competing command; no
arbitrary sleep or mocked lock implementation is used. The original NOWAIT/no-op
MVCC synchronization policy is preserved.

Invalid shadowed republication now fails with `23514` and exact message
`Incomplete exercise publication`. Persisted real row state is identical after
rejection. Temporary approved translations cannot conceal a real approval removal.
Valid republication succeeds in the same temporary-shadow session, and a valid S5
template still publishes and loads. A temporary published exercise cannot make an
archived real canonical exercise eligible (`Publication canonical snapshot
ineligible`), and attempting invalid republication plus template publication in a
single transaction rejects through the catalog guard and persists neither change.

## Migration compatibility and operator recovery

Drizzle CLI generated snapshot 0015 and journal entry 15. Snapshot comparison shows
only `publication_timestamp_finite`, apart from snapshot identity/parent metadata;
all 24 table shapes, indexes, foreign keys and other constraints are unchanged.
Procedural function settings remain in custom SQL, following existing conventions.
Regeneration reports no further schema changes; Drizzle check passes.

Fresh fixtures apply all 16 migrations and replay the migrator idempotently.
The existing committed-0010 upgrade regression applies 0011–0015 and verifies
identity, exercise and fitness preference data preservation. Valid applied-0014
data upgrades/replays without changing program revisions, children, publication
pointer or lifecycle metadata; function owners/bodies/security are preserved.
The prior applied-0013 regression now expects 16 successful migrations while its
invalid-0013 rollback assertions remain unchanged.

The finite CHECK validates existing rows immediately. Separate infinity and
negative-infinity upgrade regressions fail with `23514` and the named constraint,
retain all original persisted data and 15 journal entries, and verify function
settings rolled back. Explicit test-operator correction of the offending value in
the disposable database allows a successful retry. That demonstrates recoverability,
not a production repair or a fabricated timestamp policy.

0015 also makes a timestamp-preserving no-op write to every published catalog row
so corrected deferred guards revalidate preexisting published content. An actually
shadow-corrupted applied-0014 catalog fails at commit with `23514`/`Incomplete
exercise publication`; its row, journal, original function settings and absence of
the new timestamp constraint are verified after complete rollback. Operators must
review and remediate invalid data from trusted evidence before retrying; migration
does not silently demote publications or fabricate provenance/content.

## Regression and gate results

The new real-PostgreSQL suite contains 12 tests. It includes three historical
reproductions, publication/downstream checks, both lock orders, real translation
validation, separate infinity/negative-infinity insert/update rejection and upgrade
rollback, valid serialization, valid upgrade ownership/context preservation and
corrupted-catalog upgrade rollback. Each timestamp insert test creates a complete
sealed reviewed fixture, attempts its published lifecycle plus pointer insertion,
then repeats the same fixture/SQL with only a finite timestamp; the normal case
commits. Invalid updates assert the named constraint and preserve full persisted
program state. All negative cases assert the intended SQLSTATE/message or constraint.

| Gate                                               | Result                                                   |
| -------------------------------------------------- | -------------------------------------------------------- |
| Node/npm                                           | 24.12.0 / 11.6.2                                         |
| npm ci                                             | Passed; pinned lockfile unchanged                        |
| npm run typecheck                                  | Passed                                                   |
| npm run lint                                       | Passed, zero warnings                                    |
| npm run format:check                               | Passed                                                   |
| npm run test:run                                   | 146 passed in 12 files                                   |
| npm run db:generate                                | No further schema changes                                |
| npm run db:check                                   | Passed                                                   |
| Fresh/0010/0013/0014 migration and rollback checks | Passed in disposable databases                           |
| npm run test:integration                           | 252 passed in 10 files (240 retained + 12 new)           |
| Final tightened-fixture focused PostgreSQL run     | 12 passed in 1 file                                      |
| npm run build                                      | Passed                                                   |
| npm run test:e2e after build                       | 42 passed: 16 foundation, 17 catalog/profile, 9 programs |
| npm audit --omit=dev --json                        | Passed, zero production vulnerabilities                  |
| git diff --check                                   | Passed                                                   |

The sandbox initially denied PostgreSQL sockets and could not read Vitest worker
temporary files. Host runs with approved escalation resolved those infrastructure
failures; incomplete sandbox runs are not credited as passing gates. `npm ci`
reports five existing high-severity development-tree advisories. No dependency
versions, lockfile, rate limits, auth settings or checks were weakened to pass.

## Preserved guarantees and limitations

0014 SQL and the 240 preexisting integration tests remain intact; all pass with 0015. Program revision immutability, TRUNCATE guards, publication-pointer
consistency, SQL readiness, versioned adoption, private owner authorization,
staff/recent MFA, session-bound HMAC mutation protection, Stage 4 biometric privacy,
AZ/EN content and editorial feedback retain their established coverage. Only one
existing successful-upgrade assertion changed from 15 to 16 migrations. No
previous negative assertion was removed or relaxed.

The demonstrated shadowing attack requires direct SQL DML access and TEMP. No web
authorization bypass has been established. These protections assume enabled
triggers and trusted persistent schemas/deployment owners; sufficiently privileged
administrators can intentionally alter/disable them. Timestamp finiteness is not
an editorial date-validity policy. SQL readiness and review attribution do not
establish actual scientific validation, human review, suitability or linguistic
acceptance. Development-tree advisories remain outside this focused production
dependency correction.

## Changed files and final Git state

Files changed/created by this focused remediation:

- `drizzle/0015_catalog_dependency_security.sql` (new).
- `drizzle/meta/0015_snapshot.json` (new, generated).
- `drizzle/meta/_journal.json` (new entry only).
- `src/db/schema/programs.ts` (finite publication timestamp check).
- `tests/integration/catalog-dependency-security.test.ts` (new, 12 tests).
- `tests/integration/programs-integrity-upgrade.test.ts` (successful count 15 → 16).
- `docs/engineering/stage-5-integrity-remediation.md` (current-report pointer).
- `docs/engineering/stage-5-dependency-security-remediation.md` (this report).

Ignored verification logs and a starting file-hash inventory are under
`.stage2-local/stage5-dependency-*`; build/test generated output remains ignored.
The preexisting Stage 5 implementation stays in the working tree. Hash comparison
confirms unrelated starting files, migrations 0000–0014, their earlier snapshots
and the pinned lockfile unchanged. Final branch remains `feature/training-programs`;
HEAD remains `9ce6fd9c967e14155c53e7cc4a3125285df28dbb`. There are 12 modified
tracked files and 40 untracked files (52 total), including all preserved starting
work. A final read-only test-cluster query found zero disposable child databases
and zero dependency-test roles remaining. No commit, merge, push, reset, rebase,
branch switch or operation on `main`/`apexpro-v2` was performed.

Verdict: **PASS WITH NOTES**. Both findings reproduced and corrected; every required
gate passes. Notes are the preexisting development-tree advisories and deployment
operator privilege/data review described above. Work stops here with everything
uncommitted, awaiting the focused independent final audit.

## Complete uncommitted working tree inventory

Includes the preserved Stage 5 implementation and preexisting design context:

```text
.21st/design.json
.21st/DESIGN.md
docs/engineering/stage-5-completion.md
docs/engineering/stage-5-dependency-security-remediation.md
docs/engineering/stage-5-integrity-remediation.md
docs/engineering/stage-5-manual-qa.md
drizzle/0011_sticky_sinister_six.sql
drizzle/0012_yummy_rictor.sql
drizzle/0013_green_sleepwalker.sql
drizzle/0014_program_integrity.sql
drizzle/0015_catalog_dependency_security.sql
drizzle/meta/_journal.json
drizzle/meta/0011_snapshot.json
drizzle/meta/0012_snapshot.json
drizzle/meta/0013_snapshot.json
drizzle/meta/0014_snapshot.json
drizzle/meta/0015_snapshot.json
package.json
playwright.catalog.config.ts
playwright.programs.config.ts
scripts/catalog-e2e-server.ts
src/app/[locale]/admin/programs/[id]/page.tsx
src/app/[locale]/admin/programs/page.tsx
src/app/[locale]/my-programs/[id]/page.tsx
src/app/[locale]/my-programs/page.tsx
src/app/[locale]/programs/[slug]/page.tsx
src/app/[locale]/programs/page.tsx
src/db/client.ts
src/db/schema/programs.ts
src/features/exercises/ui/shell.tsx
src/features/profile/ui/shell.tsx
src/features/programs/domain/contracts.test.ts
src/features/programs/domain/contracts.ts
src/features/programs/server/actions.ts
src/features/programs/server/repository.ts
src/features/programs/server/service.ts
src/features/programs/ui/editor.tsx
src/features/programs/ui/plan-detail.tsx
src/features/programs/ui/private-pages.tsx
src/features/programs/ui/shell.tsx
src/i18n/messages/az.json
src/i18n/messages/en.json
src/lib/identity.ts
tests/catalog-e2e/programs.spec.ts
tests/integration/catalog-dependency-security.test.ts
tests/integration/identity.test.ts
tests/integration/profile-upgrade.test.ts
tests/integration/program-integrity-fixture.ts
tests/integration/programs-integrity-upgrade.test.ts
tests/integration/programs-integrity.test.ts
tests/integration/programs-upgrade.test.ts
tests/integration/programs.test.ts
```
