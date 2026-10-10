# Stage 5 SQL integrity and publication remediation

Date: 2026-10-10 (Asia/Baku). Work remains uncommitted for a separate final security audit.

This report records the 0014 remediation. The subsequent independent audit found
two remaining catalog/timestamp dependencies; its findings and the current final
verification verdict are in [Stage 5 dependency security remediation](stage-5-dependency-security-remediation.md).

## Repository state and scope

Starting and final branch: `feature/training-programs`.
Starting and final HEAD: `9ce6fd9c967e14155c53e7cc4a3125285df28dbb`.
The starting tree had 12 modified tracked files and 18 untracked status entries
(some represented directories), containing the existing Stage 5 implementation.
The final tree has 12 modified tracked files and 36 untracked files: 48 source and
documentation files in total, including the preexisting Stage 5 work.
Those changes were preserved. No commit, merge, push, reset, rebase, checkout or
change to `main`/`apexpro-v2` occurred. No Stage 6 work was introduced.

Reviewed the supplied findings, original completion document, migrations 0011–0013,
program schema, domain contracts, repository, services, actions, editor and existing
integration/browser tests. Read the installed Next.js Server Actions and `use server`
guides before changing the action. This is an integrity correction, not a Stage 5
model or UI redesign.

All database writes and migrations used UUID-named child databases of the isolated
PostgreSQL 17.11 test cluster at `127.0.0.1:55432/apexpro_test`. The helper verifies
the test target, creates an empty child, migrates it and drops it afterward.
An ephemeral non-login regression role was created only on that test cluster,
granted access to its disposable database, then revoked and dropped in `finally`.
No persistent development or production database was migrated, reset or modified.
The stopped persistent development server was left stopped.

## Executed reproductions and root causes

All three MAJOR findings were reproduced against the retained original 0013 chain
in a separate disposable database. These tests commit the invalid operations and
query their resulting persisted state; they do not infer a bypass from a rejected
operation or an unrelated FK failure.

1. **TRUNCATE bypass.** The test connection actually had TRUNCATE permission.
   `TRUNCATE planned_exercise` committed and removed nested prescriptions while
   sealed revisions and publication pointers remained identical. The row-level
   immutability triggers never ran. This is PostgreSQL's documented behavior:
   [TRUNCATE fires TRUNCATE triggers rather than DELETE triggers](https://www.postgresql.org/docs/17/sql-truncate.html).
2. **Publication deletion/reassignment.** Deleting a published program's pointer
   committed with the parent still `published`. Moving another pointer to a valid
   reviewed destination also committed and left its OLD parent published without
   a pointer. The original deferred trigger covered only INSERT/UPDATE and selected
   only NEW.program_id. No event revalidated the previous parent.
3. **Publication readiness.** A sealed revision with reviewer identity/time and
   complete editorial metadata, but no days, committed with a publication pointer
   and `published` status. Original SQL checked sealing, review attribution and
   ownership of references, but not structural/editorial eligibility.

The baseline databases are dropped after reproduction. Upgrading their corrupt
publication states now fails, with the migration transaction and journal rolled
back. The retained upgrade tests separately prove a valid applied-0013 upgrade and
isolate an otherwise complete no-days publication as an upgrade rejection.

## SQL and application corrections

`drizzle/0014_program_integrity.sql` is an additive custom procedural migration.
It adds no tables or columns. The immutable revision model and all application
authorization paths remain in place.

### TRUNCATE and privilege strategy

Unconditional BEFORE TRUNCATE statement guards protect `training_program`,
`program_revision`, `program_day`, `planned_exercise` and `template_publication`.
They raise SQLSTATE `23514` with the program-specific guard error, including on
empty tables. Direct leaf truncation, explicit multi-table truncation and CASCADE
through program parents cannot remove protected records. Upstream exercise/auth
cascades also fail; existing catalog/audit guards may reject them first, and tests
assert those actual existing errors separately rather than crediting them to the
new program guard.

The migration revokes TRUNCATE from PUBLIC on all five tables. It does not guess
deployment role names or revoke arbitrary existing explicit grants. Runtime roles
must receive SELECT/INSERT/UPDATE/DELETE rather than ALL, and have no ownership,
persistent-schema CREATE, trigger-disabling or administrative privileges. The
regression provisions precisely that non-owner role, checks its actual effective
TRUNCATE/ownership/schema-CREATE privileges, successfully authors and publishes,
then verifies a direct TRUNCATE raises `42501` and leaves content intact. Separate
owner/test-administrator SQL regressions verify the statement guard raises `23514`
even when TRUNCATE is permitted by ACLs.

The existing ignored local provisioning script specifies DML-only grants and
DML-only default privileges for `apexpro_dev`. This is static provisioning evidence,
not a new live ACL assertion: the persistent server was stopped and was not started
for this work. Deployment operators should independently check actual effective
role membership/default grants before rollout. The program guards protect ordinary
SQL even if an ACL mistakenly permits TRUNCATE, provided triggers cannot be disabled.

### Pointer invariant and locking

A `published` program must have a valid current publication pointer at commit.
Any retained pointer must belong to a template whose lifecycle is `published` or
`archived`, reference its own sealed reviewed revision, match that revision's
reviewer and not point to a revision beyond the program's current head version.
The composite FK continues enforcing program/revision identity.

Reassignment is explicitly rejected: `template_publication.program_id` cannot
change. Thus every permitted pointer event has one affected parent; DELETE uses OLD,
INSERT/UPDATE use NEW. A BEFORE pointer trigger locks that parent with
`FOR NO KEY UPDATE NOWAIT` and performs a real no-op `updated_at` write before
mutation. Program lifecycle/head writes already lock the same row. The no-op write
preserves timestamps and versions while forcing stale repeatable-read/serializable
writers to fail instead of validating obsolete state. This follows the repository's
catalog synchronization convention and PostgreSQL's
[explicit-lock consistency guidance](https://www.postgresql.org/docs/17/applevel-consistency.html).
Lock contention maps to the existing safe application `CONFLICT` result (`55P03`).

Deferred final checks cover pointer INSERT, UPDATE and DELETE, plus program
INSERT/UPDATE. They inspect persisted final state. Deleting and reinserting a valid
pointer within one transaction works; committing a missing published pointer fails.
Draft saving can advance the editorial head while retaining an older public revision.
Publication atomically changes that pointer. Archival retains the existing pointer
and immutable history, and withdraws public visibility through status. SQL does not
require archived programs to have a publicly current pointer, so archival is not
blocked by the published-parent requirement.

NOWAIT avoids introducing parent-wait cycles in arbitrary multi-parent pointer SQL.
PostgreSQL may still detect caller-created cross-table/tuple deadlocks; those abort
the transaction and do not commit inconsistent data. Application transactions retain
their established identity-before-program-before-catalog lock order.

### Database readiness guarantees

The deferred check enforces these deterministic properties on the public revision:

- Correct template/program/revision identity and compatible lifecycle/head version.
- Sealed revision; non-null reviewer identity, matching pointer reviewer and finite
  non-null review timestamp. Existing FKs require a real reviewer account.
- Meaningful bounded title, declared objective and provenance of 40–4000 units.
- AZ and EN JSON string fields: name 1–160, description 40–4000, audience 20–2000,
  limitations 20–2000 and review notes 80–4000 units.
- At least one day; every day has nonempty bounded AZ/EN names and prescriptions.
- At most 200 planned entries; required sets and repetition ranges for repetition
  modes, duration for duration modes, and distance for distance-duration.
- Meaningful bilingual exercise snapshots. Existing bounds, range, unit-pairing,
  tracking-compatibility, ordering and composite day/revision constraints remain.
- On pointer INSERT/UPDATE or transition into `published`, canonical exercises must
  currently be published and match snapshot version, tracking and bilingual names.
  Canonical rows are locked in stable ID order through commit.

The SQL trim helper matches ECMAScript whitespace. The length helper counts UTF-16
units, including supplementary characters, to match JavaScript string lengths.
An executed parity corpus verifies whitespace, AZ characters, supplementary
characters and long content. Application parsing still supplies normal input
shape validation and editorial feedback.

Canonical availability/version/name checks apply when publishing, not to historical
snapshots on subsequent draft saves or archival. Immutable history must survive
later catalog changes. Structural/editorial checks still apply to retained pointers.
All checks run after the transaction can create children, seal the revision and set
the pointer; valid intermediate authoring states are not rejected prematurely.

An additional ordinary-SQL concern was closed during final review: temporary tables
could shadow unqualified program tables inside trigger functions. New program
functions and existing revision/child/sealing functions now fix search_path to
`pg_catalog, public, pg_temp`. Runtime cannot create objects in the persistent public
schema. Tests create misleading temporary revision, parent, pointer and day tables
and verify the real sealed children, missing pointer and missing days still reject.

### Localized publication feedback

The service already returned readiness issue keys in safe `fieldErrors`.
`submitProgram` discarded them into `fields`, which ProgramActions did not display.
The action now forwards only the five recognized publication issue keys through its
existing `issues` contract. The UI already maps these keys to AZ/EN messages; no
new copy or layout is needed. Generic errors, authorization, server validation,
pending states and editor values remain intact. No SQL messages, private IDs,
staff-only details or tokens enter action results.

The real MFA staff browser workflow now first attempts incomplete publication in
both locales, verifies localized day/editorial instructions and confirms an unsaved
title survives the error, then authors and successfully publishes a complete template.

## Migration compatibility

Committed migrations 0000–0010 remain byte-identical. Original uncommitted 0011–0013
also remain unchanged. Drizzle CLI generated the custom 0014 snapshot and journal
entry. Its snapshot represents the same table shapes as 0013; procedural definitions
live in SQL, consistently with the earlier catalog integrity migration.

The full fresh chain is 15 migrations and is replayed idempotently in disposable
fixtures. The Stage 4 upgrade starts at 0010, applies the full chain and verifies
preexisting identities, exercise data and fitness preferences remain identical.
Valid applied-0013 data upgrades without changing revision, children, pointer or
lifecycle metadata. An invalid existing publication causes the entire migration to
roll back, leaving 14 applied migrations and no partially installed new guard.

An already-corrupted applied-0013 database needs explicit operator remediation or
restoration from trusted data before retrying 0014. The migration never fabricates
children/reviews or silently demotes content. Lost historical personal draft content
cannot be distinguished from legitimately empty drafts merely by inspecting SQL;
this migration does not claim to reconstruct previously destroyed content. No such
persistent target was encountered or changed in this task.

## Regression coverage and executed gates

The new suites use successful complete baselines before changing individual fields.
Rejected mutations assert the intended SQLSTATE/message or named constraint and
compare actual persisted program, revision, day, entry and pointer state after
rollback. Coverage includes all tracking modes, each required localized editorial
field, objective/provenance, sealing, reviewer identity/time, canonical snapshot
version/names/tracking, private mutation protection and pointer ownership.

Numeric regressions use valid mutable revision/day parents and assert `planned_bounds`.
The existing nested rollback test now uses a real valid foreign day from another
revision and asserts `planned_day_fk`, `planned_bounds` or `day_order` specifically.
The old numeric test that only hit a sealed-revision guard was removed; stronger
isolated numeric regressions replace it without relaxing any database rule.

Separate-connection races cover direct pointer/lifecycle contention, stale
repeatable-read and serializable snapshots, and publication-versus-archival in both
orders. The service race uses different staff identities, observes actual blocking
with `pg_blocking_pids`, then commits the winner and checks the losing stale action
returns CONFLICT. Arbitrary sleeps are not the evidence for concurrency.

| Gate                                             | Newly executed result                                         |
| ------------------------------------------------ | ------------------------------------------------------------- |
| Node/npm                                         | 24.12.0 / 11.6.2, matching repository requirements            |
| `npm ci`                                         | Passed with unchanged pinned lockfile                         |
| `npm run typecheck`                              | Passed                                                        |
| `npm run lint`                                   | Passed, zero warnings                                         |
| `npm run format:check`                           | Passed                                                        |
| `npm run test:run`                               | 146 passed in 12 files                                        |
| `npm run db:generate`                            | No schema changes                                             |
| `npm run db:check`                               | Passed                                                        |
| Full fresh/Stage 4/applied-0013 migration checks | Passed in disposable databases                                |
| `npm run test:integration`                       | 240 passed in 9 files (165 existing + 75 new SQL regressions) |
| `npm run build`                                  | Passed; production source compiled                            |
| `npm run test:e2e`                               | 42 passed: 16 foundation, 17 catalog/profile, 9 programs      |
| `npm audit --omit=dev --json`                    | Zero production vulnerabilities                               |
| `git diff --check`                               | Passed                                                        |
| Lockfile and migrations 0000–0013                | Unchanged by remediation                                      |

Sandboxed npm registry resolution, PostgreSQL sockets and Vitest worker temporary
files failed initially. Authorized host runs resolved those restrictions. The first
E2E run passed foundation tests but stopped because test certificate environment
paths were omitted; the final run uses the existing test-only certificates. These
incomplete runs are not counted as final passing gates. Full npm installation still
reported five high-severity development-tree advisories; no forced upgrade or audit
fix was performed. The production-only audit passed independently.

## Threat and editorial boundaries

These guarantees cover ordinary supported SQL operations with triggers enabled and
a restricted runtime role. A superuser or sufficiently privileged owner can disable
triggers, alter functions, rewrite schema, grant privileges or manipulate storage.
No claim is made that PostgreSQL can prevent those administrators from deliberately
bypassing protections. Migration ownership and administrative connections must not
be application runtime credentials. Arbitrary SQL permission is also not a substitute
for the application's owner/session/staff/MFA authorization checks.

Non-null review attribution, length thresholds and reviewer attestations prove
neither actual human review nor scientific expertise, research quality, suitability
or professional AZ/EN linguistic approval. Those remain accountable human editorial
responsibilities. This work does not produce or publish genuine curated advice.
No human manual acceptance, production rollout or new independent audit is claimed.

## Changed/created file inventory

Files changed specifically by this remediation (existing uncommitted implementation
files are identified as modified, even though Git still reports them as untracked):

| File                                                   | Remediation action                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| `drizzle/0014_program_integrity.sql`                   | Created corrective SQL                                             |
| `drizzle/meta/0014_snapshot.json`                      | Created through Drizzle CLI                                        |
| `drizzle/meta/_journal.json`                           | Appended 0014 entry                                                |
| `src/features/programs/server/actions.ts`              | Forwarded allowlisted publication issues                           |
| `src/features/programs/server/service.ts`              | Mapped `55P03` to CONFLICT                                         |
| `tests/integration/program-integrity-fixture.ts`       | Created isolated raw-SQL/upgrade fixtures                          |
| `tests/integration/programs-integrity.test.ts`         | Created focused SQL/privilege/concurrency regressions              |
| `tests/integration/programs-integrity-upgrade.test.ts` | Created baseline reproductions and 0013 upgrade regressions        |
| `tests/integration/programs.test.ts`                   | Strengthened foreign-day/numeric/head assertions                   |
| `tests/catalog-e2e/programs.spec.ts`                   | Extended MFA editorial test with AZ/EN actionable failure feedback |
| `docs/engineering/stage-5-completion.md`               | Linked superseding integrity evidence                              |
| `docs/engineering/stage-5-integrity-remediation.md`    | Created this report                                                |

Other existing Stage 5 modifications/untracked implementation files were preserved;
the original completion report contains their inventory. Ignored build, PostgreSQL
test logs and browser artifacts are not source changes.

## Final handoff

Final verdict: **PASS WITH NOTES**. All three reproduced integrity defects are
closed within the ordinary runtime SQL boundary, the focused invariants were
independently exercised, and all required Stage 1–5 gates pass. The 75 new SQL tests
comprise 72 focused integrity/privilege/concurrency tests and 3 retained reproduction
and upgrade tests. Counts above are from newly executed final runs, not the original
completion report or accumulated retries.

Stage 5 is ready for a **new independent final security audit**. Live deployment ACL
verification, human editorial/scientific/native-language acceptance and privileged
administrator controls remain the stated operational boundaries, not fabricated
verification. No persistent database rollout was performed.
Commit and merge remain explicitly withheld pending a separate final security audit.
