# APEXPRO v2 — Stage 6 architecture specification v1.1

Date: 2026-10-14 (Asia/Baku). Status: **S6-A approved design lock; feature
unimplemented at design lock**. This is the canonical technical specification for
Personal Workout Sessions & History. It preserves the complete essential v1.1 Candidate
contracts from the architecture conversation, incorporates independent re-review
notes N1/N2, and records the operator-approved 24-hour ticket maximum.

The [decision record](stage-6-design-decisions.md) records approval, scope and audit
disposition. The [acceptance plan](stage-6-acceptance.md) preserves all 42 criteria
and 20 adversarial scenarios. Those are requirements, not passing test results.
S6-B was separately authorized. Its database implementation and execution evidence
are recorded in the [S6-B foundation report](stage-6-postgresql-foundation.md)
(2026-10-15). Services and UI remain unimplemented; S6-C and later work require
separate authorization. The approved technical contracts below are unchanged.

## 1. Verified baseline and architectural reuse

- Repository: `D:\Final-React\apex-website`.
- Base branch: `apexpro-v2`.
- Base HEAD: `5db3884bbb011084f24bdac5b7f1a860620aca69`.
- S6-A branch: `stage6/workout-sessions`, created from that exact commit.
- Working tree was clean before branch creation; no target local or remote-tracking
  branch existed.
- [Stage 5 formal closure](stage-5-integration-closure.md) remains authoritative.
- Stack: Next.js 16.4.0, React 19.3.0, TypeScript 5.9.3, Drizzle ORM 0.45.3,
  node-postgres 8.23.1, PostgreSQL 17 foundation, Better Auth 1.7.7, next-intl and
  Tailwind v4. Node 24 LTS and the existing npm lockfile remain required.
- Existing migrations 0000–0015 are unchanged. No Stage 6 application module,
  schema, migration, test or database record is established by this document.

Reuse thin App Router composition, Server Components, focused interactive client
boundaries, pure feature contracts, server-only services/repositories, strict Zod
inputs, safe `Result<T>` errors, owner-scoped SQL and request-local authority.
Environment reads continue through `server/config/env.ts`. No new dependency,
global provider, browser-storage draft persistence or authentication-role redesign
is required.

### Repository evidence

| Existing foundation               | Source                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Program owner/lifecycle           | [programs schema](../../src/db/schema/programs.ts), line 23                                                        |
| Revision/day/entry identities     | Same schema, lines 62, 102 and 123                                                                                 |
| Planned contracts/completeness    | [program contracts](../../src/features/programs/domain/contracts.ts), lines 12 and 59                              |
| Current revision resolution       | [program repository](../../src/features/programs/server/repository.ts), line 192                                   |
| Sealed revision/child guards      | [migration 0013](../../drizzle/0013_green_sleepwalker.sql), lines 4 and 14                                         |
| Search-path/truncation protection | [migration 0014](../../drizzle/0014_program_integrity.sql)                                                         |
| Canonical tracking identifiers    | [catalog contracts](../../src/features/exercises/domain/catalog.ts), line 4                                        |
| Identity serialization            | [identity repository](../../src/server/identity/repository.ts), line 6                                             |
| Actor resolution                  | [actor resolver](../../src/server/auth/actor.ts), line 8                                                           |
| Cookie-cache bypass               | [auth runtime](../../src/server/auth/runtime.ts), line 26                                                          |
| Transaction-time revalidation     | [program service](../../src/features/programs/server/service.ts), line 35                                          |
| Render-context binding            | [render context](../../src/server/auth/render-context.ts), line 6                                                  |
| Private lifecycle/navigation      | [PrivateBoundary](../../src/components/private-boundary.tsx), [PrivateLink](../../src/components/private-link.tsx) |
| Fixed lifecycle actions           | [program actions](../../src/features/programs/server/actions.ts), line 192                                         |

The historical Stage 5 results (163 unit, 254 integration and 65 E2E tests, plus
production gates) were not rerun during S6-A. They do not prove Stage 6 behavior.

## 2. Approved domain and lifecycle

A workout executes exactly one selected day of the current sealed revision of an
actor-owned ACTIVE personal program. The program's persisted version must match
the displayed version. The authoritative source is the personal revision, not an
adopted template revision, browser-submitted plan, current catalog prescription or
unsaved program editor.

Multiple active personal programs remain supported. There is at most one
IN_PROGRESS workout per owner across them.

### Session lifecycle

```text
IN_PROGRESS -> COMPLETED
IN_PROGRESS -> CANCELLED
COMPLETED   -> physically absent (confirmed owner deletion)
CANCELLED   -> physically absent (confirmed owner deletion)
```

COMPLETED and CANCELLED are terminal and read-only. No reopening, opposite terminal
transition or terminal correction. Deletion is an aggregate operation; DELETED is
a receipt outcome, not a retained session state. An active session must first be
cancelled before deletion.

### Set lifecycle

While the parent is initialized and IN_PROGRESS, explicit transitions among
PENDING, COMPLETED and SKIPPED are permitted:

| State     | Meaning                                                      | Observations                  |
| --------- | ------------------------------------------------------------ | ----------------------------- |
| PENDING   | Not yet resolved                                             | All null                      |
| COMPLETED | Explicitly recorded attempt; not a claim that target was met | Required mode-specific values |
| SKIPPED   | Explicitly not attempted                                     | All null                      |

Corrections are permitted before finishing. Resetting or skipping a completed set
clears its observations atomically. Partially typed combinations are unsaved local
drafts; MVP does not persist incomplete pending observations. Empty input never
becomes zero and planned targets never become actual performance.

### Completion and cancellation

Completion requires every prescribed slot resolved, at least one COMPLETED attempt,
explicit skipped-set acknowledgement if any sets are skipped, and the matching
session version. Pending slots are never silently converted to skipped. All-skipped
sessions must be cancelled. An explicit zero attempt is still a recorded attempt.

Cancellation requires confirmation and matching version. Saved observations and
pending slots remain, clearly labeled cancelled in history. Unsaved typing is not
retained unless saved first. Completion/cancellation must first handle local dirty
changes by Save or explicit discard. Neither silently discards them.

## 3. Four-table relational model

All structures below are unimplemented requirements. UUID identities, `timestamptz`
metadata and exact decimal-string observation transport are required. Source FKs
use ON UPDATE NO ACTION and ON DELETE RESTRICT unless explicitly stated otherwise.

```mermaid
erDiagram
    AUTH_USER ||--o| WORKOUT_OWNER_STATE : has
    AUTH_USER ||--o{ TRAINING_PROGRAM : owns
    WORKOUT_OWNER_STATE ||--o{ WORKOUT_SESSION : owns
    TRAINING_PROGRAM ||--|{ PROGRAM_REVISION : contains
    PROGRAM_REVISION ||--|{ PROGRAM_DAY : contains
    PROGRAM_DAY ||--|{ PLANNED_EXERCISE : contains
    EXERCISE ||--o{ PLANNED_EXERCISE : referenced_by
    PROGRAM_DAY ||--o{ WORKOUT_SESSION : historical_source
    WORKOUT_SESSION ||--|{ WORKOUT_SESSION_SET : contains
    PLANNED_EXERCISE ||--o{ WORKOUT_SESSION_SET : prescribes
    AUTH_USER ||--o{ WORKOUT_MUTATION_RECEIPT : scopes
    WORKOUT_SESSION o|--o{ WORKOUT_MUTATION_RECEIPT : live_receipts
```

A deletion receipt retains a logical target UUID without a live-session FK. No
session-exercise table, biometric relationship or event-sourcing ledger is needed.

### 3.1 `workout_owner_state`

| Field              | Definition                                                      |
| ------------------ | --------------------------------------------------------------- |
| `owner_id`         | UUID NOT NULL PRIMARY KEY; FK `auth_user.id`, ON DELETE CASCADE |
| `start_generation` | BIGINT NOT NULL DEFAULT 0; CHECK >= 0                           |

Generation controls Start eligibility independently of session versions. It remains
after the last workout and all receipts are deleted. It is internal account-linked
technical metadata, not anonymous data or a public workout count.

Initialization is lazy through a narrowly scoped database helper inside the caller's
transaction. It locks the real identity row first, inserts zero only if absent,
then locks/returns existing state without modifying it. Missing identity fails.
There is no eager backfill or new auth-user trigger.

Runtime has SELECT and initialization-helper EXECUTE only, with no direct owner-state
DML/TRUNCATE. Owner identity is immutable. Generation cannot decrease, reset or jump.
Only valid session INSERT/DELETE trigger paths advance it by one. Owner-state deletion
is forbidden while its identity exists; a future coordinated identity cascade may
remove it after workout cleanup. Runtime cannot delete/recreate state to revive G.

### 3.2 `workout_session`

| Field                       | Definition                                            |
| --------------------------- | ----------------------------------------------------- |
| `id`                        | UUID NOT NULL PRIMARY KEY; server-issued Start target |
| `owner_id`                  | UUID NOT NULL; FK owner-state owner, RESTRICT         |
| `program_id`                | UUID NOT NULL                                         |
| `revision_id`               | UUID NOT NULL                                         |
| `day_id`                    | UUID NOT NULL                                         |
| `start_generation`          | BIGINT NOT NULL; original Start generation            |
| `state`                     | Text NOT NULL DEFAULT IN_PROGRESS                     |
| `version`                   | Integer NOT NULL DEFAULT 1                            |
| `sets_initialized`          | Boolean NOT NULL DEFAULT false                        |
| `started_at`                | Timestamptz NOT NULL, database assigned               |
| `updated_at`                | Timestamptz NOT NULL, database assigned               |
| `ended_at`                  | Nullable timestamptz DEFAULT null                     |
| `skipped_sets_acknowledged` | Boolean NOT NULL DEFAULT false                        |

The owner-state relationship implies the authenticated-user relationship; a duplicate
direct user FK is unnecessary. Additional composite FKs:

- `(owner_id, program_id)` -> `training_program(owner_id, id)`.
- `(program_id, revision_id)` -> `program_revision(program_id, id)`.
- `(revision_id, day_id)` -> `program_day(revision_id, id)`.

Candidate keys: `(owner_id, id)` and `(owner_id, id, revision_id, day_id)`.

CHECKs: exact three-state allowlist, positive version, generation from zero through
9223372036854775806, finite timestamps, start <= update. IN_PROGRESS requires null
end and false skipped acknowledgement. Terminal requires non-null end and
start <= end <= update. CANCELLED requires false completion acknowledgement.

Immutable: ID, owner, source identities, original generation and start time.
Initialization permits false->true once, without reversal. Observations are editable
only after initialization and while in progress. Internal seal/generation are not DTOs.

### 3.3 `workout_session_set`

| Field                                                                 | Definition                                  |
| --------------------------------------------------------------------- | ------------------------------------------- |
| `owner_id`, `session_id`, `revision_id`, `day_id`, `planned_entry_id` | UUID NOT NULL                               |
| `set_ordinal`                                                         | Integer NOT NULL, one-based                 |
| `tracking`                                                            | Existing `exercise_tracking` enum NOT NULL  |
| `planned_set_count`                                                   | Integer NOT NULL                            |
| `status`                                                              | Text NOT NULL DEFAULT PENDING               |
| `reps`                                                                | Nullable integer DEFAULT null               |
| `load`, `assistance`, `distance_meters`                               | Nullable unconstrained numeric DEFAULT null |
| `load_unit`                                                           | Nullable text DEFAULT null                  |
| `duration_seconds`                                                    | Nullable integer DEFAULT null               |
| `updated_at`                                                          | Timestamptz NOT NULL, database assigned     |

PK: `(session_id, planned_entry_id, set_ordinal)`.

Composite FKs:

1. `(owner_id, session_id, revision_id, day_id)` -> session candidate key,
   ON DELETE CASCADE.
2. `(revision_id, day_id, planned_entry_id, tracking, planned_set_count)` ->
   planned-entry candidate key, ON DELETE RESTRICT.

All FK components are NOT NULL. This proves the entry belongs to the selected day
and freezes its tracking/count. The count is a constrained copy, not an independently
editable prescription. CHECK count 1–50, ordinal 1–count, exact status, finite update
time and section 4 predicates. All identity/source fields, ordinal, tracking and
planned count are immutable. Update metadata is not claimed set-performance time.

### 3.4 `workout_mutation_receipt`

| Field                                   | Definition                                                 |
| --------------------------------------- | ---------------------------------------------------------- |
| `owner_id`                              | UUID NOT NULL; user FK, CASCADE                            |
| `request_id`                            | UUID NOT NULL                                              |
| `operation`                             | Text NOT NULL                                              |
| `target_session_id`                     | UUID NOT NULL, logical target without mandatory session FK |
| `live_session_id`                       | Nullable UUID DEFAULT null                                 |
| `request_digest`                        | Text NOT NULL, 64 lowercase hex characters                 |
| `outcome`                               | Text NOT NULL                                              |
| `result_version`                        | Nullable integer DEFAULT null                              |
| `result_state`                          | Nullable text DEFAULT null                                 |
| `generation_after`                      | Nullable BIGINT DEFAULT null                               |
| `ticket_issued_at`, `ticket_expires_at` | Timestamptz NOT NULL                                       |
| `created_at`, `retain_until`            | Timestamptz NOT NULL, database assigned                    |

PK: `(owner_id, request_id)`.

`(owner_id, live_session_id)` -> session `(owner_id, id)` explicitly uses MATCH SIMPLE,
ON DELETE CASCADE, ON UPDATE NO ACTION. A non-null owner plus null live ID is valid
for a deletion receipt. MATCH FULL would reject that combination. Shape CHECKs remain
mandatory; the FK alone does not validate a receipt.

| Outcome | Required shape                                                                                                                      |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| APPLIED | Operation START/SAVE/COMPLETE/CANCEL; live ID non-null and equal target; positive result version; result state in session allowlist |
| DELETED | Operation DELETE; live ID/result version/result state all null                                                                      |

`generation_after` is positive and required for START/DELETE, null for other operations.
START equals original session generation +1. DELETE describes its consumed generation.

CHECKs also require allowlisted operation/outcome, digest format, finite timestamps,
issuance < expiry, lifetime <= 24 hours, retain >= expiry and creation, and DELETED
retention >= creation +24 hours. Explicit null checks prevent unknown truth from
accepting malformed combinations. Committed receipts are immutable; no generic
runtime UPDATE. Ordinary measurement-related digests disappear with the workout.
Deletion receipts contain no names, prescriptions, observations, source program IDs
or former result state/version. They remain internal privacy-relevant metadata.

### 3.5 Existing source candidate keys

Add only UNIQUE `training_program(owner_id, id)` and UNIQUE
`planned_exercise(revision_id, day_id, id, tracking, sets)`.
Reuse existing revision/day keys. Stage 5 `sets` remains nullable for incomplete
drafts; a non-null workout count cannot reference a null source count. Do not change
existing data or guards. Sealed program revisions preserve planned context without
duplicating a full session snapshot.

## 4. Exact observed-value validation

Verified modes are `reps`, `load_reps`, `assisted_reps`, `duration`,
`distance_duration`. They are frozen from the source entry; reject submitted tracking.

| COMPLETED mode    | Required observations             | Every other observation |
| ----------------- | --------------------------------- | ----------------------- |
| reps              | reps                              | Null                    |
| load_reps         | reps, load, load unit             | Null                    |
| assisted_reps     | reps, assistance, load unit       | Null                    |
| duration          | duration seconds                  | Null                    |
| distance_duration | distance meters, duration seconds | Null                    |

PENDING/SKIPPED require all observations null. Present reps: integer 0–1000.
Duration: integer 1–86400 seconds. Load/assistance: decimal 0–2000 in explicit kg/lb.
Distance: decimal 0–1000000 meters. Decimals have scale 0–6, exclude NaN and both
infinities, and persist as unconstrained numeric with CHECKs instead of silently
rounding numeric typmods. Zero reps/distance are explicit attempts; zero load or
assistance is an explicitly recorded magnitude. Assistance is not negative external
load, and no body-weight-derived net load is computed. Actual RIR/rest are outside MVP.

Normative PostgreSQL-compatible shape predicate (documentation, not a migration):

```sql
(
  CASE
    WHEN status IN ('PENDING', 'SKIPPED') THEN
      reps IS NULL AND load IS NULL AND assistance IS NULL
      AND load_unit IS NULL AND duration_seconds IS NULL
      AND distance_meters IS NULL
    WHEN status = 'COMPLETED' THEN
      CASE tracking
        WHEN 'reps' THEN
          reps IS NOT NULL
          AND load IS NULL AND assistance IS NULL
          AND load_unit IS NULL AND duration_seconds IS NULL
          AND distance_meters IS NULL
        WHEN 'load_reps' THEN
          reps IS NOT NULL AND load IS NOT NULL
          AND load_unit IS NOT NULL AND load_unit IN ('kg', 'lb')
          AND assistance IS NULL AND duration_seconds IS NULL
          AND distance_meters IS NULL
        WHEN 'assisted_reps' THEN
          reps IS NOT NULL AND assistance IS NOT NULL
          AND load_unit IS NOT NULL AND load_unit IN ('kg', 'lb')
          AND load IS NULL AND duration_seconds IS NULL
          AND distance_meters IS NULL
        WHEN 'duration' THEN
          duration_seconds IS NOT NULL
          AND reps IS NULL AND load IS NULL AND assistance IS NULL
          AND load_unit IS NULL AND distance_meters IS NULL
        WHEN 'distance_duration' THEN
          distance_meters IS NOT NULL AND duration_seconds IS NOT NULL
          AND reps IS NULL AND load IS NULL AND assistance IS NULL
          AND load_unit IS NULL
        ELSE false
      END
    ELSE false
  END
) IS TRUE
```

Combine with independent predicates such as `reps IS NULL OR reps BETWEEN 0 AND 1000`
and the corresponding positive duration range. For each decimal `v`:

```sql
v IS NULL OR (
  v NOT IN ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
  AND v BETWEEN 0 AND maximum
  AND scale(v) BETWEEN 0 AND 6
)
```

`maximum` denotes the field's specified bound, not a proposed SQL column. Shape
requires presence; optional bounds alone would permit null. CHECK accepts null truth,
so the final shape expression uses IS TRUE. Both Zod and SQL must implement this matrix.

Input permits one dot or comma decimal separator, normalizes to canonical decimal
strings and rejects grouping, scientific notation, mixed separators and excess scale
before normalization. SQL validates stored numeric semantics, not original lexical
notation. Planned unit may initialize a unit selector only; actual quantities stay
empty. Store entered kg/lb explicitly without silent conversion; distance remains meters.
Off-target results within observation bounds are valid facts.

## 5. Owner generation

BIGINT travels as canonical decimal strings, never JavaScript Number. Under the
identity lock, issuance initializes/reads G without consuming it. If an unfinished
session exists, return Resume. Otherwise validate source/day and sign Start with G.
Commit any lazy initialization before delivering the ticket. Multiple tickets may
share G.

The session INSERT path locks owner state fail-fast, requires submitted G=current G,
checks exhaustion and source eligibility, inserts initial session, and advances G
to G+1 through AFTER INSERT exactly once. An INSERT producing no row must not consume
generation; application creation does not use conflict-ignore as idempotency. Slot
insertion, seal and receipt commit atomically. Failure rolls back the increment.

Confirmed Delete prelocks state/session, inserts a receipt predicting G+1, validates
that relationship in the parent guard, and advances through AFTER DELETE. Duplicate
reconciliation executes no DELETE and consumes nothing.

Maximum is 9223372036854775807. At exhaustion do not evaluate addition; Start/Delete
return CONFLICT with allowlisted `generationExhausted`; direct SQL fails integrity.
No partial deletion or reset. Save/read/other session operations do not consume G.
Future capacity recovery requires operator-reviewed migration.

| Trace                          | Required outcome                                   |
| ------------------------------ | -------------------------------------------------- |
| Tickets A/B issued at G        | Issuance consumes nothing                          |
| A commits Start                | G->G+1 and one initialized session                 |
| B arrives late                 | Generation mismatch, no second session             |
| Start then confirmed Delete    | G->G+1->G+2                                        |
| Original Start after deletion  | Original G differs from G+2                        |
| All receipts/tombstones purged | G+2 persists; old request still fails              |
| New intentional Start          | Ticket G+2 may consume G+3                         |
| Start fails after advancement  | Entire transaction rolls back to G                 |
| Start response lost            | Matching receipt replays, G+1 unchanged            |
| Two instances consume G        | Shared locks admit one winner                      |
| Tied/reversed timestamps       | No effect on logical generation                    |
| Revocation wins identity lock  | No actor, no write/increment                       |
| Mutation wins identity lock    | May commit before later revocation                 |
| Delete response lost           | Exact retry succeeds minimally, no extra increment |

## 6. Signed tickets and transactional idempotency

Maximum signed mutation-ticket lifetime is **24 hours**. Each server-issued ticket
binds protocol/key version, nonrenewable request UUID, fixed operation, opaque
owner/auth-session binding, target session UUID, relevant expected version, issuance
and absolute expiry. START additionally binds program/revision/day, expected program
version and G. Its new target UUID is reserved server-side; clients cannot replace it
during retry. Tickets contain no observations.

HMAC uses a distinct domain from render-context proofs; neither proof nor ticket is
authentication. Current Better Auth identity remains authoritative. A ticket may fail
earlier because of revocation, switching or key invalidation. Unknown/malformed keys
fail closed. No implicit workout expiry and no renewal of a request UUID.

Validate canonical payload: operation/target/version, confirmation/acknowledgement,
sorted unique slots, normalized decimal values, units/status. Unknown fields fail.
Store a domain-separated keyed digest, never raw payload or a guessable plain measurement
hash. Same key/different canonical payload returns CONFLICT / `requestKeyReused`.

Execution order:

1. Resolve actor; validate render-context proof and ticket structure/signature/binding.
2. Open transaction, lock identity and re-resolve actor.
3. Acquire required owner/session/source locks.
4. Recheck actor time validity and ticket expiry using current database time after waits.
5. Lookup owner/request receipt and compare digest before replay.
6. Without receipt, enforce target/state/version and START generation.
7. Mutate and insert receipt atomically; commit before success response.

Valid receipt replay precedes ordinary stale expected-version rejection, not current
auth, expiry or digest validation. An old receipt version must not overwrite newer UI
state; reconcile current persistence. Never automatically replace an ambiguous Start
with a new ticket. All post-write failure paths abort: returning failure after writes
without rollback is prohibited.

Expiry admission uses database `clock_timestamp()` after waits, rejects future issuance
relative to admission, invalid intervals and >24-hour lifetime. `now()`/statement start
are insufficient after lock waits. Correctly operated DB time governs TTL; G governs
ordering independently. The maximum does not promise uninterrupted 24-hour acceptance.

Old Save/Complete/Cancel never create missing rows. Different old requests encountering
deletion evidence receive generic unavailable. Exact Delete retry requires digest
agreement and may return minimal success. After purge an expired Delete reconciles
through history, with no permanent already-deleted promise. Old Start remains stale by G.

## 7. Mutation, locking and optimistic concurrency

Save is one atomic batch for one source exercise entry, at most 50 distinct slots.
Require expected session version and exact affected-row count; reject empty submissions,
foreign slots, duplicates and unknown fields. No partial writes. Subsequent source edits,
archival or unpublication do not invalidate the bound session's Save/Finish/history.

| Operation       | Service lock order                                         |
| --------------- | ---------------------------------------------------------- |
| Issuance        | Identity -> owner state -> source/existing session         |
| Start           | Identity -> owner state -> program -> sorted catalog UUIDs |
| Save            | Identity -> session -> stable slot order                   |
| Complete/Cancel | Identity -> session                                        |
| Delete          | Identity -> owner state -> session -> receipt              |
| Cleanup         | Identity -> eligible receipts in stable order              |

Owner-state locking is performed by the scoped helper because runtime lacks direct
counter UPDATE privilege. Existing-session writes do not re-lock mutable source programs.

### Raw writes and observation version trigger

Raw UPDATE may lock a child tuple before BEFORE ROW. The guard therefore acquires
parent FOR NO KEY UPDATE NOWAIT. Same-transaction lock succeeds; another holder fails
immediately. Missing/uninitialized/terminal parent or changed immutable fields fail.
Raw Start/Delete generation paths similarly fail fast on owner state after parent
tuple acquisition; normal services prelock it. This avoids child-first/parent-first
waiting cycles.

Save service locks parent, checks expected version, and executes one plain batched
UPDATE. AFTER UPDATE FOR EACH STATEMENT reads transition rows and increments each
distinct affected session once in stable order. No UPDATE means no trigger advancement.
Empty transition relation advances zero. A nonempty accepted no-op assignment advances
once; UI avoids unchanged Saves. Idempotent retry executes no UPDATE. Service never
increments a second time. Result version is read before inserting receipt.

Parent guard distinguishes creation (version 1), initialization (false->true at 1),
observation Save (same lifecycle/source, +1), Complete/Cancel (+1 and terminal metadata)
and terminal DELETE (no session-version increment). Terminal UPDATE always fails.
Session integer-version exhaustion rejects further incrementing operations.
Use one sampled database time for update/end and preserve prior ordering when needed.
Metadata clock ordering never substitutes for G.

**N2:** mutating helpers and guards inspecting current-operation changes use appropriate
VOLATILE semantics. Version advancement is strictly observation UPDATE, never DELETE
cascade. Do not use deferred constraint triggers for transition-table advancement.
No Save/Finish combination through data-modifying CTEs. Keep one application mutation
per transaction with separate statements for construction/receipt stages.

Stale repeatable-read/serializable writes must abort, never reuse old IN_PROGRESS state.
Map recognized serialization/deadlock/lock-unavailable cases to safe conflict; retry only
the same logical idempotent request. Application-only increments were rejected because
permitted raw child writes could omit them. Per-row increments were rejected because
one Save would then increment once per slot. The retained statement strategy requires
real PostgreSQL execution proof in S6-B.

## 8. Physical deletion and cascade authority

One terminal aggregate deletion transaction:

1. Identity lock/revalidation, ticket/context and exact confirmation.
2. Reconcile same owner/request receipt with digest equality, if present.
3. Lock owner state, then owner-scoped session.
4. Require initialized terminal state, expected version, counter capacity and expiry.
5. Insert minimal DELETED receipt predicting next G.
6. Delete parent; AFTER DELETE advances G once.
7. Cascade sets and ordinary receipts; validate final constraints; commit.

Any error restores parent/children/ordinary receipts/G and removes the uncommitted
tombstone. Source rows and unrelated sessions are never deleted or updated.

### Transaction-local evidence

A DELETED receipt can be inserted only while its matching initialized terminal parent
exists under lock. Parent DELETE requires it and the correct next-G relationship.
A committed tombstone cannot coexist with a live target; session INSERT rejects a target
UUID with retained deletion evidence. Therefore valid evidence for a committed live
parent must arise in the deleting transaction. No caller-controlled flag, session
variable, `pg_trigger_depth()` or transaction-ID parsing is authority.

Database evidence validates lifecycle structure; trusted action/service identity and
confirmation remain necessary. A SQL role is not a browser actor.

### Immediate deletion guards

- Parent DELETE: old initialized terminal state, owner/target evidence, retention,
  predicted current G+1 and capacity.
- Set DELETE: live parent means reject; absent parent requires matching deletion
  evidence, then return OLD. Never suppress FK cascade by returning null.
- APPLIED receipt aggregate DELETE: absent live parent and matching tombstone permit
  cascade even when the ordinary receipt is unexpired.
- Receipt routine cleanup: separately authorized, retention-eligible operational
  path; no workout deletion or generation modification.
- DELETED receipt: null live FK survives aggregate cascade; only eligible cleanup removes it.

Runtime has no direct set/receipt DELETE or cleanup EXECUTE. FK-trigger execution under
that role must be tested; lack of direct grants must not be assumed to prevent cascades.
Tombstone uniqueness is owner/target partial UNIQUE. Different owners receive generic
unavailable; exact recognized Delete retry may return only minimal success. No former
title, status, measurements, source identity or tombstone details appear in normal endpoints.

## 9. Deferred integrity and trigger visibility

Immediate enforcement covers source eligibility at creation, immutable fields, initial
state/null observations, parent state for updates, legal terminal transitions/completion
readiness, deletion paths and receipt insertion context. FK/UNIQUE/CHECKs establish local
membership/value integrity. Do not hide cross-table checks inside ordinary CHECKs.

Queue session finalization on INSERT and initialization-seal transition. At firing:
capture immutable identity/owner, re-fetch final parent. If present require initialized
exact population: every selected-day entry has precisely slots 1..sets, no foreign entry,
all frozen relationships agree, no null prescribed count. Uniqueness plus ordinal bounds
and exact counts prove completeness. Maximum 2500 slots. Missing parent requires valid
tombstone and completed G advancement; otherwise fail.

Standalone slot DELETE is immediately forbidden, so no per-slot deferred scan is needed.
Earlier NEW is not treated as final state.

Deferred receipt INSERT checks re-fetch owner/request:

- Present APPLIED: valid structural outcome and live target; historical result version
  need not equal the parent's subsequently advanced version.
- Present DELETED: target absent, owner G >= `generation_after`.
- Ordinary receipt removed through aggregate: matching deletion evidence required.
- Newly inserted missing receipt without that evidence: fail.

Cleanup uses separate operational transactions, never mixed with session mutations;
its BEFORE DELETE expiry path is authoritative, and it inserts no new receipts.
Identity serialization prevents another cleanup transaction removing evidence before
the deleting transaction's final checks.

Statement sequence is Start parent->slots->seal->receipt; Save update->version trigger->
receipt; Complete/Cancel transition->receipt; Delete tombstone->parent->cascades. Final
checks inspect persisted final state and do not mutate to make another check pass.
Correctness must not depend on cross-table alphabetical trigger coincidence.

SET CONSTRAINTS IMMEDIATE succeeds after full Start/Delete construction, fails before
sealing or while premature tombstone still has a live parent. Rollback leaves no committed
event/data. Authorized absence accepts queued earlier events; unauthorized missing rows
are not silently skipped. Same-kind trigger naming/ordering and VOLATILE visibility must
be explicit and execution-tested. Existing source guards are never weakened.

## 10. Security and privileged-function boundaries

Fixed Start/Save/Complete/Cancel/Delete endpoints ignore submitted operation switches.
Strict inputs reject actor/owner/tracking/source-plan/server-timestamp fields. Authoritative
actor comes from Better Auth with cookie-cache bypass, then is re-resolved under identity
lock and checked after waits for time validity. Every private query includes actor-derived
owner alongside target. Staff workouts.read/write grants no private ownership override;
ADMIN/SUPERADMIN may execute their own sessions through the same path only.

**N1:** SECURITY DEFINER owners are dedicated non-runtime roles, not superusers, with no
unnecessary CREATEDB/CREATEROLE/BYPASSRLS/administrative authority. Grant only necessary
relation/function permissions, including actual locking needs. Runtime/cleanup callers
cannot assume owners or replace functions/triggers. Do not implicitly use the migration
login. Trusted persistent schemas exclude runtime CREATE and inherited replacement rights.
Harden fixed search_path, qualified dependencies, execution grants and function bodies;
search_path alone is not sufficient. No direct advancement callable, dynamic SQL or
arbitrary callback. Initialization and operational cleanup have distinct EXECUTE grants.
Keep existing Stage 1–5 privilege/source/auth boundaries intact.

The cleanup routine is bounded and owner-scoped under the real identity lock, with no
runtime EXECUTE or workout/G mutation. Its narrowly privileged ownership follows N1.
Routine eligible deletion and aggregate cascade are distinct guard paths.

These constraints structurally protect data, but do not claim RLS-style tenant isolation
against a compromised runtime SQL credential or protection against owners altering DDL.
Actual deployment roles/ACLs remain unverified until later authorized proof/provisioning.

Use safe existing codes: VALIDATION_FAILED for fields/mode/precision/confirmation;
CONFLICT for version/G/lifecycle/key reuse/expiry; NOT_FOUND for foreign/missing/deleted;
UNAUTHENTICATED for revoked actor; action-level STALE_SESSION for rendered identity mismatch;
DEPENDENCY_UNAVAILABLE for unexpected dependency errors. Only allowlisted reasons/fields
cross boundaries. No raw SQL/provider exceptions, measurements in logs, or auth tokens.

## 11. AZ/EN private workout UX and history

Routes: existing `/{locale}/my-programs/[id]` for saved active-day Start/Resume;
`/{locale}/my-workouts` for resume banner/terminal history;
`/{locale}/my-workouts/[id]` for editor or terminal detail. No separate resume/detail route.
Use dynamic/noindex Server Components, no persistent private-response caching, scoped
next-intl client namespace, PrivateBoundary and document PrivateLink navigation.

Client holds only local unsaved values/status, dirty flags, saved version, pending action
and current ticket. No browser-storage recovery, global auth/workout provider or offline queue.
Reload reconstructs committed state from owner-authorized DTOs. Planned title/day/order,
exercise AZ/EN names/tracking/version and prescriptions come from bound revision, never
current program head or catalog. Historic instructions/cautions/equipment/media are outside
the narrow guarantee. Personal user-authored titles/day names are not automatically translated.

Mobile-first single column: planned summary then actual set fields. Mount one selected
exercise's editable controls as needed rather than thousands of inputs. Semantic fieldsets,
labels identifying set and actual measurement, associated errors, keyboard Save/Skip/Reset/
Finish/Delete, accessible confirmations, meaningful focus recovery and status/alert text.
No color-only status. Both AZ/EN provide decimal guidance and every visible interface message.
Actual values start empty. Private DTOs exclude account/biometric data, receipts, auth-session
identifiers and proof material. Storage UTC; timestamp display explicitly formatted for
chosen application display timezone, without backdating inputs.

- Start: choose saved day, submit bound ticket, disable pending duplicate control, navigate
  to committed session. Other unfinished workout produces Resume, not silent replacement.
- Record/skip/reset: local dirty changes; clearing entered results is explicit.
- Save: one exercise checkpoint; saved only after commit/reconciliation. Retain exact
  ticket/payload on response loss. Failures preserve draft and explain uncertain persistence.
- Conflict: retain draft, obtain latest saved state for review, no automatic merge or
  replacement Start. Ticket expiry requires reconciliation before a new intentional action.
- Finish/cancel: handle unsaved values, resolve pending/acknowledge skips or confirm saved
  cancellation semantics. Do not replay mutations after auth renewal automatically.
- History/detail: state/date/order, bound planned context beside recorded attempts/skips;
  terminal read-only, null means unrecorded, never fabricated zero.
- Delete: terminal-only, explicit confirmation, matching version/ticket; redirect to history
  on success; stale detail gives generic unavailable with history link.

Workout dirty navigation/locale switching needs its own protection; existing program
warning is editorial-only. Temporary context concealment retains drafts. Confirmed
account/session invalidation conceals/discards them and rejects old HMAC/tickets.

Same-owner deletion leaves auth HMAC unchanged. A focused resource-liveness check must
conceal old detail/editor on pageshow/focus/resume until existence/state is verified, in
addition to shared identity validation. Deleted detail transitions to unavailable/history.
Also verify restored history behavior. Previously delivered documents/screenshots cannot
be remotely erased; no zero-time cross-process guarantee is claimed.

## 12. Retention, erasure and recovery boundary

Completed/cancelled history has no automatic expiry. IN_PROGRESS has no automatic stale
cancellation. Individual owner deletion physically removes session/results and ordinary
receipts from the live database; source/unrelated records remain.

APPLIED retention is at least through ticket expiry and creation time. DELETED retention
is at least through both its own expiry and 24 hours after physical deletion (receipt's
database-assigned deletion-event creation time). Retry never extends retention. Cleanup
never changes G. A finite tombstone lifetime does not revive Start eligibility because
the permanent owner generation remains advanced.

Retention eligibility is not a promise of exact-time physical purge. Scheduling, bounded
operational batches, monitoring, backlog and actual cleanup SLA remain release work. No
Stage 6 cleanup scheduler exists yet. Privacy-relevant owner/target/digest/time metadata is
not claimed anonymous. Owner state remains account-linked without detailed workout history.

Live deletion does not promise immediate backup/WAL/recovery-material removal. Backup
expiration, independently durable deletion journal, export/loss-window handling and restore
reconciliation remain separate release-policy decisions. No durations are invented. Core
schema assumes no recovery exporter or export-dependent purge. If production chooses such
an exporter, design its acknowledgement/retention extension before deployment. Do not serve
a restored database until deleted identities and stale G/auth/replay state are reconciled.

No complete self-service account-erasure workflow exists. Existing program owner/author,
revision creator/reviewer, publication/catalog attribution, roles/security audit and sealed
revision/child restrictions prevent straightforward identity deletion. Profile/auth cascades
do not solve those restrictions. Future coordinated erasure must stop/revoke writes, remove
workouts/receipts/state including active sessions via approved maintenance, resolve private
program/adoption/editorial dependencies and security-audit retention/de-identification, then
identity and backup/recovery policy. This does not authorize those changes. New owner-state
and receipts do not create an immutable ledger blocker, but declared cascades still require
guard-compatible coordinated handling. No legal-compliance guarantee is made.

## 13. Exact indexes and migration blueprint

| Table       | Key/index                                                              | Purpose                            |
| ----------- | ---------------------------------------------------------------------- | ---------------------------------- |
| owner state | PK `(owner_id)`                                                        | G lookup, no duplicate owner index |
| session     | PK `(id)`                                                              | Detail identity                    |
| session     | UNIQUE `(owner_id, id)`                                                | Receipt FK target                  |
| session     | UNIQUE `(owner_id, id, revision_id, day_id)`                           | Set-parent target                  |
| session     | Partial UNIQUE `(owner_id)` WHERE state = IN_PROGRESS                  | One unfinished owner workout       |
| session     | `(owner_id, started_at DESC, id DESC)`                                 | Bounded history ordering           |
| session     | `(program_id, revision_id)`                                            | Program/revision FK lookup         |
| session     | `(revision_id, day_id)`                                                | Day FK lookup                      |
| set         | PK `(session_id, planned_entry_id, set_ordinal)`                       | Set lookup and parent cascade      |
| set         | `(revision_id, day_id, planned_entry_id, tracking, planned_set_count)` | Source FK lookup                   |
| receipt     | PK `(owner_id, request_id)`                                            | Request replay/uniqueness          |
| receipt     | Partial UNIQUE `(owner_id, target_session_id)` WHERE outcome = DELETED | One owner/target tombstone         |
| receipt     | `(owner_id, live_session_id)` WHERE live_session_id IS NOT NULL        | Cascade lookup                     |
| receipt     | `(retain_until, owner_id, request_id)`                                 | Cleanup eligibility                |

Do not duplicate PK/UNIQUE indexes. Set PK's session prefix serves cascade without another
session index. Partial live-receipt index is a referencing-side lookup, not an FK candidate
key. Referenced candidate keys are qualifying nonpartial unique keys.

After unchanged 0000–0015, authorized S6-B will:

1. Add the two source candidate keys, without data/guard changes.
2. Create owner state, session, set, receipt in dependency order.
3. Add CHECKs and exact indexes.
4. Create hardened initializer/advancement functions and immediate guards.
5. Create observation UPDATE transition trigger and deferred final-state checks.
6. Create separately authorized operational cleanup routine.
7. Revoke PUBLIC function execution as applicable/TRUNCATE; provision actual role grants.
8. Record generated Drizzle metadata and procedural migration SQL with reviewed privileges.

| Structure       | Runtime authority                                                 |
| --------------- | ----------------------------------------------------------------- |
| owner state     | SELECT; initializer EXECUTE; no direct DML                        |
| session         | SELECT/INSERT/UPDATE/DELETE subject to guards                     |
| set             | SELECT/INSERT/UPDATE; no direct DELETE                            |
| receipt         | SELECT/INSERT; no direct UPDATE/DELETE                            |
| cleanup routine | No runtime EXECUTE                                                |
| all             | No ownership, DDL, role assumption, trigger disabling or TRUNCATE |

No deployment role names are guessed. Runtime uses DATABASE_URL, migrations the existing
DATABASE_DIRECT_URL boundary. No startup/request/build migrations. Fresh full-chain and
applied-0015 upgrades must preserve all Stage 5 identities/content/versions/publications;
no workout backfill or fabricated observations. Replay migrator safely, fail invalid
fixtures without silent repair, verify restricted-role cascades and SECURITY DEFINER
isolation, TEMP/schema/function attacks, statement/deferred ordering, concurrency, rollback
and source immutability. S6-A authorizes none of these implementations or database operations.

## 14. Milestones and release gates

| Milestone | Deliverable and exit requirement                                                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S6-A      | Approved canonical architecture/decisions/acceptance and feature branch; documentation validation only                                                                                 |
| S6-B      | Four-table schema, keys, hardened helpers/guards, migration metadata; direct SQL/restricted-runtime/generation/cascade/deferred/version and fresh/upgrade proof; independent DB review |
| S6-C      | Actor-bound tickets/Start; source/owner eligibility, duplicate/two-instance/rollback/revocation cases                                                                                  |
| S6-D      | Observations/Save/receipts/resume; modes/null/zero/precision, exactly-once versions, lost responses and conflicts                                                                      |
| S6-E      | Complete/Cancel/Delete and operational cleanup entry point; physical absence, unexpired cascade, G continuity, terminal races; independent lifecycle/security review                   |
| S6-F      | AZ/EN private UX/history/detail/liveness; mobile/keyboard, dirty navigation, account switch/BFCache                                                                                    |
| S6-G      | Full required gates, PG/db checks, E2E after build, human QA, independent review and accepted release limitations                                                                      |

S6-B depends on this design lock and separate authorization. Later functional milestones
depend on their contracts/database foundations. Backup infrastructure is not silently
included in MVP milestones. Stronger recovery promises require separately approved release
work. Production ACLs, trusted ingress/schemas, TLS, operational secrets, cleanup invocation/
monitoring, native-language and assistive/mobile QA remain distinct release obligations.

## 15. Technical references and evidence limit

The design was researched against official PostgreSQL 17
[constraints](https://www.postgresql.org/docs/17/ddl-constraints.html),
[triggers](https://www.postgresql.org/docs/17/sql-createtrigger.html),
[trigger visibility](https://www.postgresql.org/docs/17/trigger-datachanges.html),
[function security/volatility](https://www.postgresql.org/docs/17/sql-createfunction.html),
[numeric types](https://www.postgresql.org/docs/17/datatype-numeric.html),
[time functions](https://www.postgresql.org/docs/17/functions-datetime.html) and
[isolation](https://www.postgresql.org/docs/17/transaction-iso.html).
These references and the independent design verdict are not executed PostgreSQL proof.
Read applicable installed Next.js guides before any future application implementation.

Every Stage 6 implementation/proof gate remains unexecuted at S6-A. The acceptance plan
defines exact expected results and failure conditions; no PASS is inferred from design.
