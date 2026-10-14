# Stage 6 acceptance and execution-proof plan

Date: 2026-10-14 (Asia/Baku). Status: **approved requirements; unimplemented and
unexecuted at S6-A design lock**. This plan preserves the v1.1 Candidate's 42
acceptance criteria and 20 adversarial scenarios. It incorporates N1/N2 from
independent re-review.

The [architecture](stage-6-architecture.md) is authoritative for technical contracts;
the [decision record](stage-6-design-decisions.md) is authoritative for approval and
scope. S6-A authorizes documentation and branch/commit operations only. No item below
was an executed Stage 6 result, migration acceptance or production-release approval
at S6-A. Separately authorized S6-B database evidence is recorded in the
[foundation report](stage-6-postgresql-foundation.md), including the distinction
between database proof and still-unimplemented service/UI and operational criteria.

## Evidence layers and milestone boundaries

| Layer                             | Required evidence                                                                                                                                           | Gate                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| U: unit/action                    | Strict inputs, canonical digests, fixed actions, safe errors, modes/zero/null, context/ticket parsing and client state rules                                | S6-C–F as applicable                 |
| PG: real PostgreSQL               | Actual FK/CHECK/UNIQUE/trigger behavior, persistence, transactional rollback and separate-connection races                                                  | S6-B foundations; S6-C–E services    |
| RP: restricted runtime privileges | Non-owner runtime, separate operational/definer roles, effective grants/membership, direct invocation/reset/replacement/TEMP attacks and actual FK cascades | S6-B, independent DB/security review |
| MIG: fresh/upgrade                | Empty full chain and valid applied-0015 upgrade, repeated migrator, invalid-fixture rollback, unchanged Stage 5 data/guards                                 | S6-B                                 |
| E: production-build browser       | Real authenticated AZ/EN actions, persistence, lost responses, two tabs, revocation/switching, liveness and keyboard/viewport flows                         | S6-C–F, complete S6-G after build    |
| M: human QA                       | Native AZ/EN copy, mobile devices, assistive technology/focus, confirmation wording and operational procedures                                              | S6-F/G and release operations        |
| IR: independent review            | SQL privilege/trigger/concurrency design and implementation, application security and acceptance evidence                                                   | S6-B/E/G                             |

PG must use the existing safety-checked disposable child-database infrastructure.
No persistent development, production or unidentified target may be mutated for proof.
Use actual separate connections and observed blocking/lock acquisition, not sleeps as
race evidence. Inject failures at writes, cascades and commit. Every new constraint
requires a valid control plus a direct invalid SQL case that isolates the intended
constraint/SQLSTATE and proves persisted state is unchanged.

Approved design is distinct from these unimplemented engineering requirements.
S6-B exits only with real schema/privilege/migration proof and independent database
review. Later milestones add service/action/browser coverage; S6-G records the complete
regression evidence. Conditional recovery criteria 40/41 are production policy gates,
not an authorization to add recovery infrastructure or account erasure to MVP.

## Pass/fail rules

Each Then clause is the exact expected result. Any additional row/version/generation,
partial write, orphan, leaked private field, silent overwrite, source/unrelated mutation
or unrecognized outcome is a failure. Negative tests must establish the intended denial,
not pass because of unrelated broken fixtures or missing database configuration.
No skipped/incomplete/sandbox-failed run counts as proof. Human evidence is recorded
separately from automated fixtures; no accessibility/security/legal certification is implied.

## Acceptance criteria 1–42

| ID  | Given / When / Then                                                                                                                                                                                                                 | Responsible boundary                     | Evidence                                                | Gate                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------- | --------------------------- |
| 1   | Given an authenticated owner and eligible active program/day, when Start succeeds, then one initialized session and exact prescribed PENDING/null-observation slots commit, and G advances once.                                    | Start/source/aggregate/generation guards | U, PG, E, M                                             | B/C/F                       |
| 2   | Given draft/archived/template/foreign source or missing/incomplete day, when Start is attempted, then no session/receipt or generation advancement commits.                                                                         | Source validation and INSERT guard       | U, PG, E                                                | B/C                         |
| 3   | Given a displayed program version whose head changes, when Start is submitted, then it conflicts without rows; a valid Start binds exactly its selected sealed revision/day.                                                        | Program lock/head/version                | U, PG separate-connection race, E                       | B/C                         |
| 4   | Given each of the five real tracking modes and valid/invalid observations, when Save is attempted, then valid values persist exactly and invalid combinations reject the entire batch.                                              | Zod, mode/precision CHECKs, Save         | U full matrix, PG raw SQL, E, M                         | B/D/F                       |
| 5   | Given planned targets, when creating/rendering a workout, then actual numeric values stay empty until explicitly entered and off-target recorded values stay separate.                                                              | Initialization/DTO/UI                    | U, PG, E, M                                             | B/D/F                       |
| 6   | Given an in-progress slot, when completed/skipped/reset/corrected, then status and required/null observations change atomically; corrections remain possible before finishing.                                                      | Save/row guards                          | U, PG, E, M                                             | B/D/F                       |
| 7   | Given saved observations and separate unsaved typing, when reloading, then only committed facts resume with the same source and current persisted version.                                                                          | Private read/Save                        | U, PG, E, M                                             | D/F                         |
| 8   | Given a committed mutation with lost response, when retried with identical ticket/canonical payload, then its original outcome returns without another version or generation increment.                                             | Receipt reconciliation/transactions      | U, PG concurrent replay, E response loss                | C/D/E/F                     |
| 9   | Given two editors at V, when distinct Saves race, then one succeeds and the stale writer conflicts without partial updates or silent overwrite.                                                                                     | Parent lock/expected version             | U, PG separate connections, E two tabs, M recovery      | B/D/F                       |
| 10  | Given all slots resolved and at least one attempt, when completion with required skipped acknowledgement succeeds, then one terminal transition commits; pending/all-skipped/unacknowledged cases fail.                             | Complete/parent guard                    | U, PG counts/rollback, E, M                             | B/E/F                       |
| 11  | Given saved observations and pending slots, when confirmed cancellation succeeds, then saved facts remain and session becomes terminal; unsaved typing is handled explicitly.                                                       | Cancel/service/UI                        | U, PG, E, M                                             | B/E/F                       |
| 12  | Given either terminal state, when results/reopen/opposite transition are attempted, then data stays unchanged; exact original retries reconcile safely.                                                                             | Parent/set guards and receipts           | U, PG raw DML, E action replay                          | B/E/F                       |
| 13  | Given a historical session, when source program edits/archival or catalog names/tracking change, then its original planned context and observations remain unchanged.                                                               | Bound historical projection              | U, PG fixtures, E, M                                    | B/D/F                       |
| 14  | Given catalog unpublication before/after Start, when a new Start or existing session Save/read occurs, then new creation fails eligibility while existing persistence/history remains valid.                                        | Catalog locks/Start/bound read           | U, PG race, E                                           | B/C/D/F                     |
| 15  | Given anonymous/foreign/ADMIN/SUPERADMIN access to another owner's IDs, when reading/writing, then unavailable/unauthenticated results expose no private facts and write nothing.                                                   | Current actor/owner SQL                  | U no bypass, PG all actors/FKs, E accounts/replays      | C/D/E/F                     |
| 16  | Given revocation or account/session switch after ticket issuance, when an action executes, then current authority/context denies stale requests without writes; queued revocation-first cases are observed under real locks.        | Identity/HMAC/ticket binding             | U, PG observed blocking, E, M                           | C/D/E/F                     |
| 17  | Given AZ/EN equivalent workflows, when executed, then both have complete localized copy and identical persisted facts with frozen localized exercise names.                                                                         | next-intl/UI/DTO                         | U message parity, E both locales, M native review       | F/G                         |
| 18  | Given narrow viewport or keyboard-only use, when executing the full flow, then controls/labels/focus/errors remain accessible without unusable horizontal input overflow.                                                           | UI                                       | E viewport/keyboard, M real mobile/assistive technology | F/G                         |
| 19  | Given invalid owner/source/day/entry/ordinal/value/null combinations, when direct DML runs, then intended FK/CHECK/guard rejection rolls back all changes.                                                                          | SQL integrity                            | U parity, PG isolated constraint cases, RP              | B                           |
| 20  | Given empty or valid applied-0015 database, when future migrations run twice, then resulting schema agrees, Stage 5 data/guards are unchanged and invalid fixtures fail without silent repair.                                      | Migration/provisioning                   | MIG, PG, RP, full regression E later                    | B/G                         |
| 21  | Given approved retention/deletion boundaries, when deleting/cleaning receipts, then live removal and G continuity hold without promising full account or immediate backup erasure.                                                  | Lifecycle/cleanup/policy copy            | U, PG, E, M policy review                               | B/E/F; operations release   |
| 22  | Given owner COMPLETED session with unexpired Start/Save receipts, when confirmed Delete succeeds, then parent, every set and ordinary receipts are physically absent while one minimal deletion receipt remains.                    | Delete/cascade                           | U, PG physical counts, RP, E, M                         | B/E/F                       |
| 23  | Given owner CANCELLED session with saved observations and unexpired receipts, when Delete succeeds, then the same physical removal holds.                                                                                           | Delete/cascade                           | U, PG, RP, E, M                                         | B/E/F                       |
| 24  | Given IN_PROGRESS session, when Delete is attempted including forged UI requests, then deletion fails with all rows and G unchanged.                                                                                                | Service/parent guard                     | U, PG direct DELETE, E                                  | B/E/F                       |
| 25  | Given no exact deletion confirmation, when Delete is submitted, then no removal/receipt/generation change occurs.                                                                                                                   | Fixed action/service                     | U absent/false/forged consent, PG, E, M keyboard cancel | E/F                         |
| 26  | Given another owner's session and unrelated staff/user, when Delete is attempted, then unavailable response and unchanged aggregate result.                                                                                         | Owner-scoped Delete                      | U, PG, E, M negative QA                                 | E/F                         |
| 27  | Given Save/Delete races on active or stale terminal contexts, when synchronized in both orders, then only legal outcomes occur with no partial/orphan data.                                                                         | Identity/parent locks/guards             | PG, RP, E stale tab                                     | B/D/E/F                     |
| 28  | Given Finish/Delete race from active page, when synchronized, then Delete cannot bypass terminal state, version or confirmation; a subsequently valid deletion removes the aggregate.                                               | Lifecycle/version                        | PG both orders, E, M reload/consent                     | B/E/F                       |
| 29  | Given committed Delete with lost response, when exact valid retry arrives, then minimal success returns with one physical removal/tombstone/G increment and no source effects.                                                      | Delete receipt/digest                    | U, PG double retry, E                                   | B/E/F                       |
| 30  | Given deleted workout, when its original successful Start request is replayed, then stale G prevents session recreation.                                                                                                            | Owner generation                         | U, PG, E captured action                                | B/C/E/F                     |
| 31  | Given two Start tickets issued at G, when second arrives after first Start/deletion, then generation rejection occurs irrespective of equal/reversed timestamps.                                                                    | Owner state/Start                        | U, PG delayed/two-instance race, E                      | B/C/F                       |
| 32  | Given last workout deleted and all eligible receipts/tombstones purged, when old Start is retried, then G continuity prevents recreation and runtime cannot reset/recreate state.                                                   | Generation/cleanup/privileges            | U, PG, RP                                               | B/C/E                       |
| 33  | Given same request key with changed canonical payload, operation or target, including DELETE confirmation/version changes, when retried, then key-reuse conflict occurs without effects.                                            | Ticket/digest reconciliation             | U canonicalization, PG, E tampering                     | C/D/E/F                     |
| 34  | Given deletion of one workout, when inspecting database/history, then no orphan results/ordinary receipts remain and sealed sources, catalog and unrelated sessions are unchanged.                                                  | FK direction/projection                  | PG source equality/counts, E, M remaining history       | B/E/F                       |
| 35  | Given deleted/foreign/missing IDs, when normal detail/history/action reads occur, then no names/measurements/former state/tombstone facts leak and unavailable responses are equivalent.                                            | DTO/error allowlists                     | U, PG, E, M copy                                        | E/F                         |
| 36  | Given direct child/receipt removal, premature tombstone or TRUNCATE, when attempted, then guards/privileges deny it except valid aggregate cascade or eligible operational cleanup.                                                 | SQL guards/role separation               | PG, RP/TEMP attacks                                     | B/E                         |
| 37  | Given a ticket expiring while waiting, when mutation admission occurs, then current DB-time rejection happens before effects and UI retains unsaved values.                                                                         | Final expiry admission                   | U clock edges, PG queued expiry, E, M retry guidance    | C/D/E/F                     |
| 38  | Given earlier RR/serializable snapshot, when child write follows concurrent terminal transition/deletion, then it aborts safely and never writes using stale IN_PROGRESS.                                                           | Parent guard/isolation                   | PG separate connections, RP                             | B/D/E                       |
| 39  | Given same-owner deletion in another tab, when old detail/editor/history is restored or focused, then resource-liveness validation conceals stale content and transitions to unavailable/refreshed history.                         | Private resource boundary                | U, PG missing owner read, E BFCache/focus, M browser QA | F/G                         |
| 40  | Given separately approved production recovery policy and backup containing deleted workout, when restoration is reconciled, then deleted identities are removed before serving and incomplete coverage blocks a safe-restore claim. | Operational recovery, not current MVP    | Conditional PG recovery fixture, M full exercise        | Production recovery release |
| 41  | Given separately approved recovery exporter failing, when deletion/cleanup operates, then live removal is accurately reported and no unsupported recovery promise or premature export-dependent purge is made.                      | Future recovery policy                   | Conditional future PG/M                                 | Production recovery release |
| 42  | Given explicit zero attempt and separate skipped set, when recorded/rendered, then zero persists only after entry, skip observations stay null and both are correctly explained in AZ/EN.                                           | Contracts/CHECK/UI                       | U zero/null matrix, PG, E, M wording                    | B/D/F                       |

## Adversarial proof scenarios A1–A20

Every scenario below requires direct real PG evidence. Unit/E2E support supplements,
not substitutes for, database assertions. They preserve the exact v1.1 proof scope.

| ID  | Given / When / Then                                                                                                                                                | Specific proof obligation                                                                                     | Gate    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------- |
| A1  | Given G, when Start fails after parent/slots/counter writes, then every row and increment rolls back to G.                                                         | Inject write/seal/receipt/commit errors; inspect persisted equality                                           | B/C     |
| A2  | Given two instances/tickets at G, when consumption races, then exactly one session and G+1 commit.                                                                 | Separate connections, observed locks, one winning receipt                                                     | B/C     |
| A3  | Given issuance/operation times tied or ordered opposite to execution, when Start/Delete runs, then G outcomes are unchanged.                                       | No time predicate for freshness; use controlled fixtures and lock ordering                                    | B/C/E   |
| A4  | Given runtime role, when state reset/direct increment/DELETE/recreation/TRUNCATE is attempted, then privilege/guard denial prevents freshness bypass.              | Test grants, initialization-helper behavior, direct advancement invocation and state continuity               | B, RP   |
| A5  | Given maximum G, when Start/Delete occurs, then conflict happens without overflow, wrap, partial removal or reset.                                                 | Valid control at previous value; inspect rows/G after rejection                                               | B/C/E   |
| A6  | Given unexpired ordinary receipts, when valid parent Delete cascades, then removal succeeds; standalone live-parent receipt/set deletion fails.                    | Exact non-owner runtime and actual FK execution without direct child DELETE grants                            | B/E, RP |
| A7  | Given MATCH SIMPLE receipt FK, when valid tombstone or malformed outcome/null combination is inserted, then valid shape passes and each malformed shape fails.     | Null live ID, null required result fields, wrong outcome/operation, owner/target/live mismatch                | B       |
| A8  | Given valid sequential raw initialization/save/finish/delete transaction, when earlier deferred events fire, then authorized final absence is accepted.            | Insert required receipts and G relationships; final no-live-parent state with tombstone                       | B       |
| A9  | Given incomplete or complete construction/deletion, when SET CONSTRAINTS IMMEDIATE fires, then premature state fails and complete operation succeeds.              | Test seal/population and tombstone live-parent contradictions                                                 | B       |
| A10 | Given raw child tuple holder and service parent holder, when opposite-order writes contend, then NOWAIT aborts raw attempt instead of hanging/deadlocking.         | Observe blocking/held locks, inspect rollback and valid winner                                                | B/D     |
| A11 | Given SQL UPDATE affecting zero/one/50 slots, when statement trigger completes, then parent advances zero/one/one respectively.                                    | Transition-table cardinality, unchanged lifecycle/source, exact version                                       | B/D     |
| A12 | Given committed Save receipt, when identical request replays, then no observation UPDATE executes and version stays unchanged.                                     | Service/receipt integration plus saved values/version comparison                                              | D       |
| A13 | Given every COMPLETED mode, when each required field/unit is independently null, then CHECK rejects.                                                               | Isolate each null and forbid every incompatible field, including NaN truth pitfalls                           | B       |
| A14 | Given nonfinite/excess-scale/wrong-mode/unit/extra input, when validation/storage is attempted, then it fails correctly.                                           | NaN, both infinities, seven-place scale, exact controls; lexical validation U distinct from stored numeric PG | B/D     |
| A15 | Given Delete after parent/counter action, when cascade or deferred validation fails, then all aggregate rows/ordinary receipts/G restore and tombstone rolls back. | Inject child/receipt/commit failure; compare complete starting state                                          | B/E     |
| A16 | Given separated runtime/cleanup/definer roles, when each attempts others' operations, then grants deny unauthorized paths.                                         | Function invocation, SET ROLE/membership, owner flags, DML/DDL/schema/function replacement, TEMP shadowing    | B, RP   |
| A17 | Given concurrent Delete and cleanup, when separate connections contend, then identity serialization preserves evidence through final validation.                   | No premature tombstone removal; cleanup never changes G or sessions                                           | B/E     |
| A18 | Given bad signature/binding/future issuance/oversized lifetime/unknown key, when request arrives, then no rows/version/G change.                                   | U cryptography/parsing and PG service no-effect checks                                                        | C/D/E   |
| A19 | Given session expires during remaining lock waits, when final actor-time check executes, then no mutation commits.                                                 | Trusted actor reference invalidated by authoritative time; separate-connection synchronization                | C/D/E   |
| A20 | Given raw construction without seal or with missing/excess slots, when deferred validation executes, then commit fails with no incomplete aggregate.               | Valid full-slot control, per-entry counts/ordinal/member integrity, max-day fixture                           | B       |

## Independent review notes: mandatory acceptance checklist

### N1 — Privileged owner and callable boundaries

- Verify dedicated function owners are not runtime, not superusers, and hold no
  unnecessary CREATEDB/CREATEROLE/BYPASSRLS/administrative privileges.
- Verify necessary relation/function and locking privileges only; migration login is
  not implicitly the definer owner. Runtime/cleanup cannot assume owner roles.
- Assert effective ownership, membership, table/schema permissions and function
  execution grants, not just requested GRANT text.
- Assert PUBLIC EXECUTE revoked; initializer callable by runtime, operational cleanup
  not callable by runtime, advancement has no directly callable runtime interface.
- Fixed search_path, qualified persistent dependencies and no arbitrary dynamic SQL/
  callbacks; test hostile TEMP/caller schemas and replacement attempts.
- Confirm privileged paths enforce G/source/lifecycle structure and expose no browser
  authorization bypass; actor/HMAC/owner-scoped services remain necessary.
- Restricted-role FK cascades must work despite no direct set/receipt DELETE grants.

### N2 — Volatility and version scope

- Inspect mutating helpers/guards and current-operation readers for appropriate
  VOLATILE semantics; no mistaken STABLE/IMMUTABLE visibility.
- Version transition-table trigger is strictly observation UPDATE, not DELETE or a
  deferred constraint trigger. Parent guard handles one increment without service
  double-increment.
- Empty UPDATE zero, one/50-slot Save one, exact replay zero.
- DELETE cascades never invoke version advancement or update removed parents.
- Initialization is version 1; Complete/Cancel each increment once; terminal updates
  reject. G advances only Start/Delete, not Save/Finish/cleanup.
- Actual restricted-role, separate-connection PostgreSQL evidence is required before
  accepting S6-B; design descriptions and official docs alone are insufficient.

## Later regression and release evidence

During separately authorized implementation run repository-required typecheck, lint
(zero warnings), formatting, unit tests, build and E2E after build, plus real integration
and database/migration checks appropriate to Stage 6. Do not broaden tests just to
re-label old evidence; preserve Stage 1–5 assertions and record exact final counts.

Native AZ/EN review, real mobile/assistive QA and independent implementation review
remain separately recorded evidence. Production role ACLs/TLS/trusted ingress, cleanup
scheduling/monitoring/actual retention, backup expiration/journal/reconciliation remain
operational release gates. No automated fixture establishes external certification,
full account erasure, immediate backup erasure or zero-time removal of delivered content.

All Stage 6 entries above are **NOT EXECUTED** at design lock. Only documentation
validation performed during S6-A may be reported as successful S6-A validation.
