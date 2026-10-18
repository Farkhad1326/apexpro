# Stage 6 — Workout lifecycle and operational receipt cleanup (S6-E)

Date: 2026-10-18 (Asia/Baku). Status: **implementation and backend/build gates
complete; strict HTTPS browser regression blocked by existing certificate trust;
ready for independent security/lifecycle review**.

## Authorization and baseline

The operator authorized S6-E and the accepted S6-D P3 logging correction, including
one scoped commit, without merge/push or S6-F/G work. Starting branch was clean
`stage6/workout-sessions` at `f1917fd07d170a376d024a966e6d2dfd3ebe845d`, whose
parent is accepted S6-C `003120e0229a2e348b4d2899df303c35076015a8`.
Stable `apexpro-v2` is `5db3884bbb011084f24bdac5b7f1a860620aca69`;
`main` is `ced4ff2c0205796906cfd64b537b9d4813b7fdbb`.

The [architecture](stage-6-architecture.md), [decisions](stage-6-design-decisions.md)
and [acceptance plan](stage-6-acceptance.md) remain authoritative. Accepted
[database](stage-6-postgresql-foundation.md), [Start](stage-6-authenticated-start.md)
and [Save/resume](stage-6-persistent-save.md) foundations are retained. No schema,
migration, database guard, dependency version or authentication policy changes.

## E0 — Internal diagnostics

The existing logging envelope gains an optional, fixed `failureKind` allowlist and
fixed actual workout operation names. Expected serialization/deadlock/NOWAIT and
recognized unfinished-workout conflicts log `denied`; unexpected integrity,
privilege, connection, other database and JavaScript failures log `failed` with
distinct fixed categories. Unknown errors still fail closed. Cause traversal is
bounded, including circular adapter causes.

After cryptographic verification, logs use the server-generated mutation request
UUID to correlate retries. Before verification, reads, issuance and operational
cleanup use a per-invocation UUID. No client-supplied diagnostic ID is accepted.
Public Results remain unchanged. Logs never contain raw SQL, parameters, exception
messages, constraint names, claims, tickets, HMACs, auth-session IDs or observations.
Tests cover classification, hostile error properties and correlation. The E0
checkpoint passed 51 focused unit/action tests before lifecycle implementation.

## E1 — Fixed authority and contracts

Six new fixed actions issue and execute COMPLETE, CANCEL and DELETE:

| Operation | Ticket action                | Mutation action           | Additional explicit evidence       |
| --------- | ---------------------------- | ------------------------- | ---------------------------------- |
| COMPLETE  | `issueWorkoutCompleteTicket` | `completePersonalWorkout` | `skippedSetsAcknowledged: boolean` |
| CANCEL    | `issueWorkoutCancelTicket`   | `cancelPersonalWorkout`   | `confirmed: true`                  |
| DELETE    | `issueWorkoutDeleteTicket`   | `deletePersonalWorkout`   | `confirmed: true`                  |

Issuance accepts render context, session UUID, expected session version and the
operation's evidence. Execution accepts context, ticket and evidence only. Every
schema is strict. Owner, actor, operation, request UUID, source, observations and
privileged settings cannot be supplied as authority.

The existing server-only HMAC infrastructure signs protocol 1 / `auth-v1`, exact
operation, fresh server request UUID, opaque owner/authentication-session bindings,
session UUID, expected version, database-time issuance/absolute expiry and evidence.
Lifetime is at most 24 hours. COMPLETE/CANCEL/DELETE each have separate ticket and
request-digest domains, also distinct from START/SAVE/render proofs. Shared canonical
byte/base64url validation, size bounds, constant-time comparisons and key-replacement
invalidation remain intact. Tickets are nonrenewable and contain no observations.

Each action resolves Better Auth with the established cookie-cache bypass. Services
lock/re-resolve current identity and verify render binding. Database-time admission
is repeated after waits and effects. Staff permissions never bypass ownership.
Foreign/missing targets return the same NOT_FOUND result; expired or revoked
authority cannot obtain a protected replay outcome.

## E2 — Atomic terminal transitions

Both operations lock identity then the owned parent. Without a matching receipt,
the parent must be IN_PROGRESS at the ticket's exact version and below integer
version exhaustion. COMPLETE additionally requires every prescribed slot resolved,
at least one COMPLETED attempt and explicit acknowledgement if any slot is SKIPPED.
Zero repetitions are a valid completed attempt. Pending/all-skipped batches are
not silently transformed into completion.

One owner/state/version-scoped UPDATE sets the terminal state and version V+1.
This is required by the installed parent guard: the observation-statement trigger
does not run on parent lifecycle updates. The parent guard independently validates
readiness/immutability and assigns update/end timestamps. There is no second version
increment, child UPDATE, generation consumption or source mutation. Cancellation
preserves all completed, skipped and pending observations and timestamps.

Exact cardinality and returned version are checked. An APPLIED receipt is inserted
in the same transaction. Any failure Result aborts; deferred COMMIT errors also
return only a safe dependency result. Exact valid retries reconcile before ordinary
state/version checks, returning original result version and current authorized
session facts without writing again. Changed acknowledgement or immutable intent
cannot reuse the receipt. Terminal sessions cannot reopen, switch terminal states,
or accept new Save observations.

## E3 — Owner-confirmed physical deletion

Deletion requires `confirmed: true` at both issuance and execution, bound to the
exact operation/session/version in its signed authority and keyed digest. There is
no implicit cancellation and no endpoint that accepts another owner's authority.
The future S6-F confirmation UI must obtain explicit user consent and handle dirty
drafts; a backend boolean alone is not a claim of completed browser consent QA.

Lock order is identity -> persistent owner state -> owned parent -> receipt. A new
Delete requires COMPLETED/CANCELLED, the expected version, current authority and
nonexhausted generation. The service inserts minimal DELETED evidence predicting
G+1, deletes exactly one parent, verifies trigger-owned G+1 and rechecks admission.
Installed FK/guard paths remove every set and ordinary APPLIED receipt, including
unexpired ones. Sources and unrelated workouts remain. Owner generation survives;
no application increment or reset is introduced.

The DELETED receipt has no live-session FK, former state/version, names or
observations. The installed guard retains it through its own expiry and at least
24 hours after deletion. Exact currently authorized, unexpired replay returns only
`{deleted: true, replayed: true}`. A different Delete request encountering absence
returns NOT_FOUND. An expired ticket never regains authority from a receipt. After
eligible cleanup there is no permanent already-deleted promise. Old START remains
blocked from resurrection by persistent generation, even after ordinary receipts
have cascaded away. Live removal makes no backup/log erasure guarantee.

## E4 — Protected operational cleanup invocation

The server-only `cleanupWorkoutReceipts` boundary accepts one explicit operator
target owner and batch 1–1000, and invokes only the existing
`public.workout_cleanup_receipts(uuid, integer)` function. No public Server Action,
HTTP endpoint, scheduler or workout-retention policy is added.

CLI invocation:

```powershell
npm run workouts:cleanup -- --apply OWNER_UUID 100
```

The CLI requires `WORKOUT_CLEANUP_DATABASE_URL`, read through `server/config/env.ts`.
It never falls back to runtime/migration credentials. Production URLs retain the
existing database TLS requirement. Deployment must supply an actual dedicated
restricted LOGIN, public-schema USAGE and explicit EXECUTE on the cleanup function.
It must have no privileged function-owner membership, schema CREATE, workout-table
DML, initializer EXECUTE or administrative attributes. Provisioning/secret storage
is an operator responsibility; this implementation executes no deployment grants.

Before invocation, the application checks effective connection role, session role,
attributes, function authority, owner membership and separation from runtime DML.
Superusers, SET ROLE impersonation, runtime and migration-style credentials fail
closed. PostgreSQL separately enforces EXECUTE and the definer's narrow existing
permissions. The routine locks identity then eligible receipts in stable order,
removes at most the batch size and never removes unexpired evidence, sessions,
observations or generation. Returned counts are validated inside the transaction;
errors are sanitized and roll back. Repeated drained cleanup returns zero.

Actual scheduling, production effective ACL verification, monitoring/backlogs,
retention SLA, TLS/secret operations, backup expiry and restore reconciliation are
separate deployment/release responsibilities. No automatic history expiry,
unfinished-workout cancellation or account erasure is implemented.

## E5 — PostgreSQL and concurrency evidence

Lifecycle tests use actual identities, source revisions and service transactions.
Only signing configuration is fixture-specific. Separate connections establish
observable blocking through `pg_blocking_pids`, including transitive waiter chains;
expiry release is gated by PostgreSQL `clock_timestamp()`, not guessed sleeps.

Coverage includes completion eligibility/acknowledgement, exact retry and changed
intent, ordinary USER authority, anonymous/foreign/staff denial, account-session
switches, revocation, new/replay expiry, both Save/terminal serialization orders,
competing COMPLETE/CANCEL, identical concurrent operations, Delete/terminal replay,
new Start issuance/cancellation races, raw child-first NOWAIT compatibility,
unexpired cascades, old Start after physical absence, terminal SQL immutability,
write/receipt/deferred failure rollback and suppressed parent-write cardinality.
Expiry during a cascading-child wait restores the entire aggregate, receipts and G.

A genuine restricted runtime LOGIN proves terminal updates and aggregate cascades
work without direct child/receipt DELETE, owner-state DML or cleanup EXECUTE.
A different genuine operational LOGIN proves bounded cleanup and runtime denial.
Historical expired receipts are seeded on a disposable applied-0016 database before
installing unchanged procedural guards; no trigger is disabled and no immutable
receipt is rewritten. Cleanup failure, repeated batches, retained unexpired evidence,
concurrent cancellation and durable generation are inspected against persistence.

## E6 — Verification and environment

All test mutations target safety-checked UUID child databases under the verified
PostgreSQL 17.11 cluster at `127.0.0.1:55432`, system identifier
`7694015569374878188`. Its existing stopped instance was restarted using its existing
data directory and TLS configuration. Persistent `127.0.0.1:55433/apexpro_dev` was
never a test, connection, migration or mutation target. Runtime/direct environment
URLs are explicitly replaced by unused test-only targets for gates.

Initial inventory: base `apexpro_test`, preexisting children
`apexpro_test_a4e2fbef9522435a8bfcaa62e111ec39` and
`apexpro_test_dac4402a2764498faba7fc5f63ef32bb`, and only the original
`apexpro_test` test-role prefix. Existing children are not modified or removed.

| Executed command                                                                                                                                         | Result                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:run -- src/features/workouts`                                                                                                              | PASS: E0 checkpoint 51; subsequent lifecycle unit/action run 54                                                             |
| `npm run test:integration -- tests/integration/workout-lifecycle.test.ts tests/integration/workout-save.test.ts tests/integration/workout-start.test.ts` | PASS: 108, including the initial 47 lifecycle proofs                                                                        |
| `npm run test:integration -- tests/integration/workout-cleanup.test.ts`                                                                                  | PASS: one comprehensive restricted operational LOGIN proof                                                                  |
| `npm run test:integration -- tests/integration/workout-lifecycle.test.ts tests/integration/workout-cleanup.test.ts`                                      | PASS: 59 before the final three rollback additions                                                                          |
| `npm run test:run`                                                                                                                                       | PASS: 217 tests in 17 files                                                                                                 |
| `npm run test:integration`                                                                                                                               | PASS: 431 tests in 16 files, including all 61 final lifecycle cases and cleanup                                             |
| `npm run typecheck`                                                                                                                                      | PASS: Next route type generation and strict TypeScript                                                                      |
| `npm run lint`                                                                                                                                           | PASS: zero warnings                                                                                                         |
| `npm run format:check`                                                                                                                                   | PASS                                                                                                                        |
| `npm run db:check`                                                                                                                                       | PASS: no migration metadata errors                                                                                          |
| `npm run build`                                                                                                                                          | PASS: production webpack build                                                                                              |
| `npm run test:e2e`                                                                                                                                       | Exit 1: foundation 16 PASS; HTTPS catalog/profile 17 FAIL with ERR_CERT_AUTHORITY_INVALID; chained 32 program cases not run |
| `npm run workouts:cleanup` without required arguments                                                                                                    | Expected exit 1 and fixed usage message; no database connection                                                             |
| `git diff --check`                                                                                                                                       | PASS                                                                                                                        |

The successful backend suites had no skipped tests. Their signing tests cover all
three new operations' unsupported keys/protocols, canonical encodings, operation
substitution, target/version binding and lifetime bounds. Browser failures are not
counted as backend or application-security proof, and no previous browser run is
represented as a pass for this commit.

The first database probe found port 55432 stopped. Offline control data and the
existing startup configuration identified the test cluster before restart; its
normal crash recovery completed and its live system identifier/port/version then
matched. Initial implementation checks found two TypeScript generic-inference
errors in replay-result unions and two union-valued test-helper calls; explicit
result types and correctly typed helper calls resolved them without suppression.
All final backend/static/build gates passed. No test failed due to a weakened guard
or missing database fixture.

After the full integration and strict browser runs, read-only inventory exactly
matched the initial three test databases and single original test-role prefix,
with no remaining test-client connections. No newly created fixture role/database
remained. The verified test cluster was then stopped cleanly to restore its original
stopped state; the persistent development cluster was not operated.

The pinned browser is available. Existing public certificate SHA-1
`FAD9205B3469A5726210B69465EE7527360AC224` is valid through 2026-10-22
16:16:06 Asia/Baku, but read-only checks found it absent from Current User and
Local Machine Root stores. No certificate trust change is authorized or performed.
TLS verification remains enabled. Browser regressions cover existing functionality,
not a workout lifecycle UI, which does not exist in S6-E.

## Remaining work and references

S6-F owns AZ/EN workout pages/history, dirty-state handling, confirmations, private
browser liveness, accessibility and mobile/keyboard behavior. S6-G owns final
acceptance/human QA/release regressions. Independent S6-E lifecycle/security review
is required; engineering completion is not production approval.

Implementation consulted the installed Next.js data-security guide and official
[PostgreSQL UPDATE](https://www.postgresql.org/docs/17/sql-update.html),
[DELETE](https://www.postgresql.org/docs/17/sql-delete.html) and
[locking](https://www.postgresql.org/docs/17/explicit-locking.html) documentation.
No architecture amendment was required.
