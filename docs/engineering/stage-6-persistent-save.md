# Stage 6 — Persistent per-exercise Save and resume (S6-D)

Date: 2026-10-15 (Asia/Baku). Status: **S6-D implementation and required engineering
gates passed; approved temporary certificate cleanup verified; ready for independent
security/concurrency review**. Independent acceptance is separate.

Follow-up 2026-10-18: the operator confirmed independent S6-D acceptance with
PASS WITH NOTES and no P0/P1/P2 blockers. The remaining P3 diagnostic-classification
note is addressed by the separately authorized [S6-E lifecycle implementation](stage-6-lifecycle.md).

## Authority and baseline

The operator authorized S6-D and the two S6-C P3 corrections after independently
accepting S6-B/C, with no remaining P0/P1/P2 blocker. Work began on clean
`stage6/workout-sessions` at `003120e0229a2e348b4d2899df303c35076015a8`.
Stable `apexpro-v2` remains `5db3884bbb011084f24bdac5b7f1a860620aca69`;
`main` remains `ced4ff2c0205796906cfd64b537b9d4813b7fdbb`.

The [architecture](stage-6-architecture.md), [decisions](stage-6-design-decisions.md)
and [acceptance plan](stage-6-acceptance.md) remain authoritative. This work uses
the accepted four-table schema and installed SQL guards. It changes no migration,
schema, dependency, authentication policy, privileged-function owner or persistent
database. No S6-E/F/G implementation is authorized here.

## D0 — S6-C P3 corrections

The common ticket verifier now compares decoded JSON bytes with the exact
serialization of validated claims. Both START and SAVE reject duplicate fields,
whitespace, reordered properties, alternate numeric spellings and any other
representation the signer would not emit. Existing canonical START tickets remain
valid. HMAC domains, constant-time signature/binding checks, strict schemas and
the 2048-character token bound remain intact. No custom JSON parser is introduced.

Database errors become ordinary conflicts only for recognized serialization,
deadlock and lock-unavailable SQLSTATEs (40001/40P01/55P03), or 23505 naming the
existing `workout_one_unfinished` unique index. A competing unfinished Start is
the recognized unique business conflict. Other UNIQUE/FK/CHECK violations indicate
unexpected failures under the service's locks and validation, and return safe
DEPENDENCY_UNAVAILABLE. Internal names, SQL, messages and input never cross the
result boundary. Unexpected transaction errors log only a fresh unrelated request
UUID and fixed operation/status/category through the existing logging envelope.

Before extension, focused hardening checks passed 23 unit/action tests and the
29 existing Start PostgreSQL tests. Failure-injection assertions now require the
safe dependency outcome while retaining complete rollback proofs.

## D1 — Authenticated reads and resume

`getActiveWorkout` discovers the actor's unfinished workout without an owner
parameter. `getPersonalWorkout` accepts only workout ID and render proof. Foreign
and missing IDs return identical NOT_FOUND results. Direct terminal editor reads
return CONFLICT/terminalSession; there is no history-management endpoint.
The existing lightweight S6-C `getWorkoutResume` navigation contract is preserved.

Services take identity then owner-scoped parent locks, revalidate the actor and
render proof, and read persisted data afresh. There is no React memoization,
`use cache`, unstable_cache, persistent result cache or global private-data store.
Actions use request headers and the existing authoritative Better Auth resolver.
Post-wait DB-time admission also protects reads. Future S6-F routes must retain
the approved dynamic/noindex and browser private-boundary conventions; these
server reads do not implement browser liveness or conceal already-delivered data.

Three bounded projection queries retrieve the sealed historical header, up to
50 ordered source entries, and up to 2500 slots, grouped without N+1 queries.
No current program head or catalog publication is used to reinterpret a session.
DTOs expose workout version/state, program/revision/day identity, original title
and day names, frozen exercise AZ/EN names/version/tracking/order, prescriptions,
exact set ordinals/status/actual values and ISO UTC metadata timestamps.
They exclude owner/auth identifiers, receipts, generation, internal seals,
biometrics and signing information. Parent locking keeps multi-query projections
consistent with parent-first mutations; raw writes retain existing NOWAIT guards.

## D2 — Exact observations and SAVE tickets

`domain/observations.ts` separates actual observations from planned prescriptions.
Every submitted slot explicitly supplies status and nullable observation fields.
Unknown fields, duplicate ordinals, empty batches and batches over 50 fail.
Ordinals sort before digest computation. The frozen database tracking mode decides
required/forbidden fields, never a browser-supplied tracking value.

COMPLETED shapes and bounds exactly match S6-B: reps 0–1000; duration 1–86400;
load/assistance 0–2000 with kg/lb; distance 0–1000000 meters. PENDING/SKIPPED
require every observation null. Reset/skip submissions must explicitly clear old
values; invalid mixed submissions are rejected rather than silently repaired.
Zero attempts remain distinct from skipped/unrecorded sets.

Decimal observations travel as strings. One dot or comma is accepted; surrounding
whitespace and redundant leading/trailing zeros normalize deterministically.
Grouping, scientific notation, signs, blank values, nonfinite values and more
than six fractional places reject before normalization. Scaled BigInt comparisons
enforce bounds without floating-point conversion, rounding or unit conversion.
Required integer observations remain bounded integer JSON numbers.

`issueWorkoutSaveTicket` validates an existing owned IN_PROGRESS parent, displayed
session version and frozen exercise membership. It creates a fresh request UUID,
never renewing a request. SAVE binds protocol/key, operation, opaque owner/auth
bindings, workout ID, planned entry ID, expected session version and DB-issued
absolute timestamps. Lifetime is at most 24 hours; START cannot authorize SAVE.
The existing server-only HMAC implementation is shared, with distinct `save-ticket`
and `save-request` domains. Secret rotation invalidates outstanding tickets; no
multi-key rotation subsystem is added.

## D3 — Atomic Save and no-op policy

`savePersonalWorkoutExercise` accepts only render proof, SAVE ticket and the full
replacement of that exercise's observations. It never accepts owner, operation,
request ID, tracking, source overrides or privileged transaction options.

The transaction locks identity then the owner-scoped parent, revalidates current
authority and ticket time, compares an existing receipt digest before replay,
and otherwise requires IN_PROGRESS and the signed expected version. It locks
the intended exercise slots in ordinal order, validates exact prescribed shape
and all mode predicates, then rechecks admission after waits.

A changed exercise uses one parameterized UPDATE FROM VALUES, bounded to its
owner/workout/entry and at most 50 ordinals. Exact returned-row count is mandatory.
The installed UPDATE statement trigger alone advances the parent version once;
the service verifies that result and never increments it itself. No other exercise
is updated. A changed Save at maximum session version fails versionExhausted.

An unchanged canonical replacement issues no observation UPDATE, leaves version,
generation and set/session timestamps unchanged, and records one ordinary SAVE
APPLIED receipt at the existing version. This is compatible with the installed
receipt guard. It prevents the same request identity later changing intent while
avoiding artificial version increments. An unchanged Save still requires the
current version; it cannot overwrite or conceal a stale editor conflict.

Time/session authority is checked again after slot work. Receipt insertion,
observation effects and trigger-owned versioning commit atomically. Any failure
Result aborts the entire transaction, including partial/suppressed updates,
receipt errors, expired admission and deferred commit errors. Save never consumes
owner generation and never creates a missing workout or slot.

## D4 — Retry and concurrency semantics

The keyed request digest includes every signed claim plus sorted unique ordinals,
desired statuses and all normalized observations/units. No raw payload or plain
measurement hash is stored. Same request/different canonical payload returns
CONFLICT/requestKeyReused before any recorded outcome is returned.

Exact retries require current actor/render/ticket validity and return without an
observation UPDATE, version advancement or receipt renewal. Results carry both
the original committed `resultVersion` and the current owner-authorized `session`
ID/version/state. After an intervening Save, these versions may differ: callers
must reload through the authenticated read, not apply the old payload as current.
Terminal-state replay can reconcile an earlier successful Save minimally; new
terminal writes are denied. Physically absent sessions return NOT_FOUND.

Two effective distinct Saves at version V serialize: one advances V+1 and the
other gets staleVersion, including when they target different exercises. Concurrent
identical requests produce one effect plus replay. No-op receipts do not consume
an observation version. Revocation winning identity serialization denies a queued
request; a legitimate mutation serializing first may commit before later revocation.
Ticket/session expiry after parent or slot waits denies effects, including replay.
No program/catalog locks are introduced for Save, avoiding a new source-lock cycle.

Real-connection proofs cover the existing raw child-first NOWAIT path, parent-first
Save, revocation, parent-lock ticket/session expiry, terminal transition, identical
and distinct concurrent requests, updated/terminal replay, failure at a later slot,
receipt insertion, deferred commit, suppressed affected-row counts and a genuine
restricted runtime LOGIN. Large-session proof reads 2500 slots and saves exactly
one 50-slot exercise. Test-only terminal/deletion SQL is fixture cleanup/proof,
not an implemented S6-E endpoint or browser workflow.

## D5 — Verification and limitations

| Command                                                                                                      | Result                                                                                                       |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `npm run test:run -- src/features/workouts`                                                                  | PASS: 50 tests in four files                                                                                 |
| `npm run test:integration -- tests/integration/workout-save.test.ts tests/integration/workout-start.test.ts` | PASS: 61 tests, including 32 new Save/read tests                                                             |
| `npm run test:run`                                                                                           | PASS: 213 tests in 17 files                                                                                  |
| `npm run test:integration`                                                                                   | PASS: 369 tests in 14 files                                                                                  |
| `npm run typecheck`                                                                                          | PASS                                                                                                         |
| `npm run lint`                                                                                               | PASS: zero warnings                                                                                          |
| `npm run format:check`                                                                                       | PASS                                                                                                         |
| `npm run db:check`                                                                                           | PASS                                                                                                         |
| `npm run build`                                                                                              | PASS                                                                                                         |
| `npm run test:e2e`                                                                                           | PASS: 65 tests (16 foundation +17 catalog/profile/account +32 programs), operator-terminal execution, exit 0 |
| `node node_modules/@playwright/test/cli.js test --config playwright.config.ts`                               | PASS: 16 foundation browser tests after build                                                                |
| `git diff --check`                                                                                           | PASS                                                                                                         |

All database tests explicitly select the verified PostgreSQL 17.11 test cluster
at 127.0.0.1:55432 and safety-checked disposable UUID child databases. Runtime and
direct URLs are overridden with unused test-only targets to exclude local
persistent development configuration. Port 55433/apexpro_dev is untouched.
No dependencies, migrations, source guards, TLS verification or authentication
protections were weakened. Browser binaries are already available in the existing
pinned shared cache; the test certificate is absent from inspected Windows Root
stores. Temporary enrollment requires separate explicit operator approval.

The operator granted that approval for exactly the existing Current User Root
certificate SHA-1 `FAD9205B3469A5726210B69465EE7527360AC224`, with mandatory
removal afterward and no Local Machine change. Tool-side Import-Certificate
returned 0x80092004. Certutil then reported successful enrollment, but separate
PowerShell/certutil checks could not see it (NTE_NOT_FOUND). No verified browser
trust or user-visible trust cleanup is inferred from these inconsistent views.
The already documented S6-C environment limitation therefore remains applicable.

The ignored `.stage2-local/s6d-e2e-interactive.ps1` helper was prepared for the
operator's normal PowerShell terminal. It checks the exact public certificate and
pinned browser, verifies/enrolls only the approved Current User Root certificate,
runs unchanged `npm run test:e2e` against disposable fixtures, restores process
environment settings and removes that exact certificate in finally. It records
a run ID, actual exit code, trust-before-tests and absence-after-cleanup evidence
without private keys. Its PowerShell syntax passed.

The operator executed the helper successfully in the normal PowerShell terminal.
Saved run `a8280882339a4944951a1c7f773db9b5` spans 2026-10-15 23:01:46–23:10:21
Asia/Baku. The JSON result reports exit 0, account Farhad, the exact approved
thumbprint, verified Current User Root trust before testing, absence after finally
cleanup, null helper failure, and Local Machine absence both before and after.
The certificate was already present in that terminal's trust view when the helper
started; the helper removed that exact approved certificate afterward. This does
not contradict the tool process's different store observations or establish their
underlying Windows cause.

Independent inspection matched the run ID in the log and JSON, counted all 65
passing test-case lines and the three summaries (16, 17, 32), and found no failed
test summary. Existing safe dependency-disconnection envelopes at disposable
fixture teardown do not change the successful exit. The actual helper source
records absence only after exact-thumbprint removal in finally. Separate subsequent
tool-side checks also found the certificate absent in Current User and Local Machine
Root. This is inspected operator-terminal test and cleanup evidence, not a claimed
tool-launched full browser pass. No TLS override or verification weakening was used.

After the completed full integration suite and again after the full browser gate,
read-only inventory exactly matched
the start: base apexpro_test plus the same two preexisting UUID child databases,
only the original apexpro_test role, and no remaining test-client connections.
The preexisting databases were left untouched. All completed final suites had no
skipped tests. Production build and the 16 HTTP-only foundation browser cases
passed; these provide existing-feature regressions, not S6-D workout UX evidence.

Initial D4 failures exposed fixture setup errors: reassignment of the last
SUPERADMIN and attempted completion while a second exercise remained pending.
Fixtures now create separate foreign identities and resolve every prescribed slot
before the terminal proof. No database guard was changed. Lint also caught two
unused test bindings, corrected without suppression. Final focused rerun passed
all 61 cases with no skips.

## Remaining boundaries

S6-E owns authenticated Complete/Cancel/Delete and operational cleanup invocation.
S6-F owns AZ/EN workout UX/history, dirty-state recovery, private browser liveness,
keyboard/mobile/accessibility behavior. S6-G owns final acceptance, human QA and
release regressions. S6-D tests do not claim browser workout UX coverage.
Production ACLs/TLS/ingress, active-secret consistency/rotation, cleanup schedules,
retention monitoring, backup expiry and approved restore reconciliation remain
separate operational obligations. No account erasure or backup deletion guarantee
is introduced. No architecture amendment was needed.

Technical checks used the installed Next.js data-security guide, official
[Next.js request data guidance](https://nextjs.org/docs/app/getting-started/fetching-data),
[PostgreSQL UPDATE/RETURNING](https://www.postgresql.org/docs/17/sql-update.html),
[statement trigger semantics](https://www.postgresql.org/docs/17/sql-createtrigger.html)
and [Zod v4 migration guidance](https://zod.dev/v4/changelog).
