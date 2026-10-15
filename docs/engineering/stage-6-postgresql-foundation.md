# Stage 6 — PostgreSQL foundation (S6-B)

Date: 2026-10-15 (Asia/Baku). Status: **S6-B database implementation verified;
independent database review pending**.

Audit update: independent review subsequently blocked S6-B on migration preflight
F1 and an expired local browser-test certificate. The [targeted hotfix report](stage-6-hotfix-f1.md)
records remediation and current verification status. Results below describe the
original implementation run, not independent acceptance or the hotfix rerun.

## Scope and baseline

Implementation is limited to the database foundation authorized for S6-B. The
starting branch is `stage6/workout-sessions`, HEAD
`f5b52ef246657278bee5ae901cb541a3830106ff`. The stable Stage 5 branch remains
`apexpro-v2` at `5db3884bbb011084f24bdac5b7f1a860620aca69`.

The [architecture](stage-6-architecture.md),
[decisions](stage-6-design-decisions.md) and
[acceptance plan](stage-6-acceptance.md) remain the approved contracts. This report
describes executable database behavior and evidence; it does not mark all 42
functional criteria or all 20 adversarial scenarios complete.

No workout service, Server Action, ticket signer, frontend, cleanup scheduler,
account-erasure workflow or backup recovery system is implemented here.

## Relational implementation

`src/db/schema/workouts.ts` defines four tables and is registered with the existing
database client. `0016_workout_sessions.sql` adds the two approved source candidate
keys and creates the tables, constraints and indexes. `0017_workout_integrity.sql`
adds the procedural guards and protected functions. Existing migrations 0000–0015
are unchanged.

| Table                      | Implemented database contract                                                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `workout_owner_state`      | UUID owner, account FK, nonnegative BIGINT generation; protected zero initialization, exact transactional advancement and continuity after history/receipt removal                                         |
| `workout_session`          | Own active personal source at Start, exact sealed current revision/day, one unfinished workout, immutable source identity, initialization seal, positive version, server timestamps and terminal lifecycle |
| `workout_session_set`      | Composite owner/session/revision/day FK; source entry/tracking/count FK; one ordinal per prescribed slot, null initial observations, exact numeric results and terminal protection                         |
| `workout_mutation_receipt` | Owner/request key, keyed digest storage, operation/outcome shape, nullable MATCH SIMPLE live FK, original ticket times, retry-retention boundaries and minimal deletion evidence                           |

The source keys are `training_program(owner_id,id)` and
`planned_exercise(revision_id,day_id,id,tracking,sets)`. Nullable draft prescriptions
remain legal. No old immutable source trigger is replaced. A migration-time
`SET CONSTRAINTS ALL IMMEDIATE` drains previously queued Stage 5 audits before the
additive source DDL; deferred mode is restored afterward. This matters when Drizzle
applies multiple migrations in one transaction from an earlier baseline.

Actual decimals use unconstrained PostgreSQL `numeric` plus bounds and scale
CHECKs; a fixed typmod would round excess precision before validation. Drizzle
represents observations as decimal strings and generations as JavaScript `bigint`.
SQL fixtures compare BIGINT strings/BigInt without Number conversion.

Completed observations use the five existing tracking identifiers. Reps permit
0–1000, duration 1–86400 seconds, load/assistance 0–2000 kg/lb and distance
0–1000000 meters. Decimal scale is at most six; NaN and both infinities are rejected.
Each required field is explicitly non-null, each forbidden field null, and the
shape expression must be TRUE. Pending/skipped rows contain no observations.
Explicit zero is an attempt and is never substituted for missing input.

## Executable transaction guards

Initialization acquires the authoritative identity lock, creates owner state only
at zero and locks its generation. Start validates generation and locks source
program/catalog rows before creating an unsealed IN_PROGRESS parent. Source
publication is required at Start; later catalog changes do not reinterpret results.
The deferred final-state check requires the seal and exact prescribed slot counts.
Every slot is constrained to its source membership and ordinal range.

Raw child writes acquire the current parent with `FOR NO KEY UPDATE NOWAIT`.
Terminal parents reject results; slot identity cannot change. The observation
UPDATE statement trigger uses its transition relation to increment each affected
parent exactly once. Zero rows produce zero increments. DELETE has no version
trigger. Initialization stays version 1; Complete/Cancel advance once. All guards
and mutating helpers are VOLATILE (N2).

Completion requires every set resolved, at least one completed attempt, and explicit
acknowledgement if any set was skipped. Cancellation retains persisted results.
Neither terminal state can be reopened or edited.

Physical deletion requires a terminal initialized parent and a matching minimal
DELETED receipt predicting the next owner generation. Parent DELETE advances
generation exactly once and cascades sets and ordinary receipts, including
unexpired receipts. Direct leaf removal is denied. The nullable live reference
leaves the minimal deletion receipt outside the cascade. Deferred guards re-fetch
final rows and accept aggregate/ordinary-receipt absence only with valid evidence.
A failed cascade rolls back parent, children, receipts and generation together.

Production services must follow the approved identity-first lock order. NOWAIT
failures are retryable conflicts, not authorization success. The tests deliberately
exercise opposite-order raw SQL and stale RR/serializable snapshots. PostgreSQL
structural integrity is not browser-user authentication.

## Provisioning and privilege boundary (N1)

Before migration 0017, an operator must provision two distinct dedicated NOLOGIN
function owners and set database settings `apexpro.workout_owner_role` and
`apexpro.workout_cleanup_owner_role` to their exact role names. The migration
rejects missing, identical, LOGIN, superuser, CREATEDB, CREATEROLE, replication,
BYPASSRLS, inheriting or member-of-other-role owners. These settings are used only
at migration time; changing a runtime GUC cannot reassign an installed function.

The migration executor needs legitimate authority to grant the listed permissions
and transfer function ownership. With a non-superuser executor, arrange necessary
temporary membership/schema CREATE authority under deployment control and revoke
it afterward. Never make the runtime or cleanup caller a member of either owner,
and never use the migration login implicitly as the permanent owner. Verify actual
production ACLs, memberships, schema CREATE privileges and role attributes before
deployment; fixture provisioning is not production provisioning.

Both owners have public schema USAGE and SELECT/UPDATE(id) on identity for row
locking. The generation owner has SELECT/INSERT/UPDATE on the two-column owner
state, plus receipt SELECT on owner, target, outcome and generation evidence only.
It has no session SELECT grant. The cleanup owner has session SELECT(id), receipt
SELECT on owner/request/retention/target/outcome, DELETE and UPDATE(request_id) for
SELECT FOR UPDATE; the receipt guard rejects actual UPDATE. It has no owner-state
read/write grant. PostgreSQL requires an UPDATE privilege
on at least one column for row-locking SELECT, as documented in
[PostgreSQL 17 SELECT](https://www.postgresql.org/docs/17/sql-select.html).

The three SECURITY DEFINER functions have fixed `pg_catalog, public, pg_temp`
resolution, qualified persistent objects and revoked PUBLIC EXECUTE. Protected
generation advancement is trigger-only. Runtime receives initializer EXECUTE;
only a distinct operational caller receives cleanup EXECUTE. Neither receives
arbitrary privileged-owner membership. Runtime table grants remain separately
provisioned: SELECT required projections, session INSERT/UPDATE/DELETE, sets
INSERT/UPDATE, receipts INSERT; no state DML, child/receipt DELETE, TRUNCATE or DDL.
Source/identity locking requires narrowly scoped existing locking privileges.

Lifecycle fixtures create non-login restricted runtime/cleanup callers and execute
DML under SET ROLE. A supplementary real restricted LOGIN connection verifies
`current_user = session_user`, denies assumption of both privileged owner roles and
denies counter writes, cleanup/advancement invocation and public schema CREATE.
The superuser migration connection is not treated as runtime permission proof.
Definer-owner flags, volatility, PUBLIC execution and trigger event scope are
inspected. TEMP shadowing does not redirect privileged functions or the UPDATE
transition relation to caller tables.

## Ticket, idempotency and cleanup boundary

The database stores a 64-character lowercase hexadecimal keyed digest, not a raw
request or workout payload. It validates operation/outcome/result/generation shape,
current issuance/expiry admission and absolute lifetime at most 24 hours. Applied
retention covers expiry/creation; deleted retention covers expiry and at least 24
hours from the database-assigned deletion-event timestamp. Receipt UPDATE is
forbidden. Retry does not renew request identity or retention.

Cleanup accepts one owner and a batch of 1–1000, locks identity first and deletes
only eligible receipts. It neither resets generation nor expires workout history.
Eligibility does not promise purge at an exact time. Expired cleanup fixtures are
seeded before procedural guards on an isolated applied-0016 database; no guards
are disabled and no live immutable receipt is rewritten to accelerate time.

Database checks do not prove a ticket signature, confirmation intent, canonical
payload equality, authoritative browser actor, expected service version or exact
request replay dispatch. Those remain mandatory S6-C/D/E responsibilities. A
service must reconcile receipts before effects, perform session-wide expected-version
comparison under parent lock and issue one observation UPDATE per accepted exercise
Save without separately incrementing its parent.

Owner generation is independent of tombstone lifetime. Old signed Start requests
must present their original generation; a missing receipt is not authority to
allocate a new generation or silently reinterpret an old request.

## Evidence and release boundaries

`tests/integration/workouts.test.ts` proves fresh migrations, tracking shapes,
numeric boundaries, initialization, restricted runtime lifecycle/deletion,
generation/version behavior, deferred final absence, failure rollback, maximum-day
population and separate-connection lock/snapshot races.
`workouts-upgrade.test.ts` proves applied-0015 preservation/replay, unsafe-owner
rollback, expired cleanup under a separate caller and BIGINT exhaustion. Existing
integration fixtures provision/drop unique owner roles with their UUID databases;
browser database fixtures do the same to preserve existing regression execution.

All database mutations in this work use generated disposable child databases of
`127.0.0.1:55432/apexpro_test`. The base is not migrated/reset. Persistent development
at port 55433 is not a migration/test target. No production database is used.

Final command results are recorded below after execution. Existing browser
regressions exercise Stage 1–5 only; there is no Stage 6 UI to validate yet. Independent
database review remains required. Later service cryptography/auth/replay, owner-only
DTOs, browser flows, AZ/EN and human mobile/accessibility QA remain incomplete.

No automatic workout expiry, complete account erasure or immediate backup deletion
is promised. Production role provisioning, cleanup scheduling/monitoring, retention
SLA, backup expiry and safe restoration reconciliation remain operational release
obligations under the canonical policy. No development/production migration or
privilege deployment is authorized by this implementation.

## Database acceptance mapping

This mapping records the database portions of the canonical acceptance plan. A
database pass does not complete an acceptance row that also requires service,
browser, operator or human evidence.

| Canonical obligation                          | S6-B evidence                                                                                                                                                                                          | Later evidence still required                                                                                           |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Creation/source/seal; A1, A2, A8, A9, A20     | Composite FK failures, exact 2500-slot day, incomplete seal rejection, generation rollback, observed Start lock race, final-state deferred validation                                                  | Actor/ticket issuance, action retry reconciliation and normal UI Start                                                  |
| Tracking/results; A11, A13, A14               | Five-mode exact strings, independent required/forbidden fields, zero/null separation, integer/decimal bounds, nonfinite and excess-scale rejection, zero/one/50-row version assertions                 | Input lexical validation, explicit per-exercise action and AZ/EN rendering                                              |
| Terminal/deletion; A6, A8, A9, A15, A17       | Completion resolution/acknowledgement, terminal denial, restricted-runtime cascades with unexpired receipts, minimal survivor, injected cascade rollback, observed Finish/Delete/cleanup serialization | Confirmation, owner-scoped endpoint, identical Delete replay, safe private errors and resource-liveness UI              |
| Generation; A2, A4, A5 and cleanup continuity | Protected state, exact advances, failed transaction rollback, competing generations, BIGINT boundary, post-purge stale generation rejection                                                            | Authenticated nonrenewable ticket binding and replay dispatch                                                           |
| Concurrency; A10 and stale snapshots          | Observed parent/child lock edge, NOWAIT loser, terminal recheck, RR and serializable rejection                                                                                                         | Expected-version service comparison, lost-response retry and expiry/auth checks after waits                             |
| N1/N2; A16                                    | Dedicated owner flags, VOLATILE, fixed paths, PUBLIC revocation, actual restricted DML and cascade execution, TEMP attack and cleanup caller isolation                                                 | Independent review and production effective-role/ACL provisioning verification                                          |
| A12, A18, A19                                 | Persistence/constraints only; **service protocol not executed**                                                                                                                                        | Crypto, changed-payload key reuse, exact replay without UPDATE, authoritative auth and final admission after lock waits |
| Acceptance 40/41                              | **Not implemented or tested**                                                                                                                                                                          | Separately approved recovery/exporter/restoration operational architecture                                              |

No architecture amendment was required. Implementation details added within the
approved contracts are explicit migration-time owner-role configuration, the
minimal locking UPDATE grant on the cleanup owner, and draining existing deferred
audits before source-key DDL. New FK dependencies reject some source TRUNCATE
commands before Stage 5 triggers; regression tests assert that rejection and also
use CASCADE to prove the unchanged source guards execute. No old guard is weakened.

## Executed verification

| Command / evidence                                | Final result                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                               | PASS, route generation and strict TypeScript                                                                  |
| `npm run lint`                                    | PASS, zero warnings                                                                                           |
| `npm run format:check`                            | PASS                                                                                                          |
| `npm run test:run`                                | PASS, 163 tests in 13 files                                                                                   |
| `npm run test:integration`                        | PASS, 301 tests in 12 files: 254 existing regressions and 47 Stage 6 tests                                    |
| `npm run db:check`                                | PASS                                                                                                          |
| `npm run db:generate`                             | PASS, 28 tables; no further schema changes/migration generated                                                |
| `npm run build`                                   | PASS, existing application production build                                                                   |
| `npm run test:e2e`                                | PASS, 16 foundation +17 catalog/profile/account-transition +32 program tests =65 existing browser regressions |
| Fresh migration and applied-0015 upgrade          | PASS within integration tests; 18 journal entries, repeat migrator, sealed source/guard equality              |
| Restricted runtime/cleanup and concurrency proofs | PASS within integration tests; no superuser runtime substitution                                              |
| `git diff --check`                                | PASS                                                                                                          |

The final focused `workouts-upgrade.test.ts` rerun passed all four tests after
correcting the expired seed's original issuance/creation/expiry chronology. This
changed test data only; the database implementation is the one exercised by the
301-test full-suite pass.

No tests in the final runs were skipped. Stage 6 service/UI acceptance tests and human
workout QA have not been implemented or executed; the existing browser passes do
not imply those features exist.

Final read-only cleanup inventory found no Stage 6 fixture owner roles. Two inactive
UUID-named test databases with only the 16 Stage 1–5 migration entries remained;
they were not attributed to this implementation and were left untouched.

The first sandboxed unit run failed on missing worker transform-cache files; its
host rerun passed. PostgreSQL tests required host execution because sandbox socket
access was denied. Early proof runs exposed the cleanup locking privilege,
deferred-audit DDL conflict, changed FK/TRUNCATE rejection precedence and TEMP-test
shadowing mistake documented above; all were corrected before the final passes.
A nullable test-fixture array annotation was also corrected after typecheck caught
it. No diagnostics or guards were suppressed to pass gates.

The final BIGINT proof consumes the last available Start generation and verifies
both further Start and physical Delete fail without overflow or partial removal.
Expired tombstone cleanup leaves generation intact and stale Start rejected.
The source-change test proves catalog unpublication and source program archival
do not prevent saving an existing session or change its sealed revision, while
new Start is denied for ineligible sources.
