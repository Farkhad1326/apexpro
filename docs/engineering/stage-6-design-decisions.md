# Stage 6 design lock and architecture decision record

Date: 2026-10-14 (Asia/Baku). Status: **approved S6-A design; implementation not
authorized by this record**.

## Authority, baseline and document ownership

The operator authorized creation of `stage6/workout-sessions` from clean
`apexpro-v2` HEAD `5db3884bbb011084f24bdac5b7f1a860620aca69`, canonical Stage 6
documentation and one scoped documentation commit. No application, schema, migration,
test, database, authentication/privilege change, merge, push or S6-B work is authorized
by this S6-A record.
`main` began at `ced4ff2c0205796906cfd64b537b9d4813b7fdbb` and is not a work target.

Update 2026-10-15: the operator separately authorized S6-B database implementation.
See the [foundation and proof report](stage-6-postgresql-foundation.md). This does
not change the approved product decisions or authorize services/UI and later phases.

Stage 5 is formally closed in the [closure record](stage-5-integration-closure.md).
Its historical counts and manual outcomes are not Stage 6 evidence or S6-A reruns.
Existing engineering Markdown conventions (dated status, explicit evidence limits,
relative source/document links, tables and numbered procedures) are retained.

- [Architecture specification v1.1](stage-6-architecture.md): canonical technical
  contracts, relational model, locks/guards/security, UX, retention and migration blueprint.
- [Acceptance/execution-proof plan](stage-6-acceptance.md): all 42 criteria, 20
  adversarial cases and N1/N2 checks, with unexecuted milestone/evidence requirements.
- This record: approved choices, review history/disposition and authorization limits.

The complete v1.1 Candidate and independent re-review were available in the S6-A
conversation. These documents preserve their essential technical contracts; they are
not a reconstruction from generic assumptions. The operator's current instruction
approves the 24-hour maximum and locks the established MVP. No transcript is represented
as an external security certification or executed PostgreSQL proof.

## Approved product decisions

| Decision          | Locked contract                                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source            | ACTIVE actor-owned personal programs only, matching displayed persisted version                                                                             |
| Session scope     | One selected day; exact current sealed personal revision binding                                                                                            |
| Unfinished count  | One IN_PROGRESS session per owner across all programs                                                                                                       |
| Planned context   | Explicit prescribed set slots; original title/day/order/exercise AZ/EN names/tracking/version/prescriptions                                                 |
| Observations      | Explicit user entry, never fabricated from targets; five real modes                                                                                         |
| Save/resume       | Explicit per-exercise atomic Save; committed state resumes from database                                                                                    |
| Concurrency       | Session-wide optimistic version, distinct from G and request idempotency                                                                                    |
| Sets              | PENDING/COMPLETED/SKIPPED; explicit zero attempt differs from unattempted skip                                                                              |
| Corrections       | Allowed while initialized IN_PROGRESS; resetting/skipping clears measurements                                                                               |
| Completion        | All slots resolved, >=1 attempted set, explicit skipped acknowledgement                                                                                     |
| Terminal          | COMPLETED/CANCELLED results read-only, no reopen/correction                                                                                                 |
| Cancellation      | Confirmed; persisted facts retained, local unsaved typing handled explicitly                                                                                |
| Deletion          | Confirmed physical aggregate deletion of completed/cancelled workouts; active must cancel first                                                             |
| Ownership         | Owner-only actions/history; staff workouts.read/write grants no override                                                                                    |
| History retention | No automatic expiry; deletion removes live session/results/ordinary receipts only                                                                           |
| Exclusions        | No trainer/sharing, biometric dependency, substitutions, extra/ad hoc exercises/sets, automatic progression/analytics, backdating or browser-storage drafts |

Historical instructions/cautions/equipment/media are outside the narrow snapshot
guarantee. They do not require a separate session snapshot or session-exercise table.
Existing sealed program references and restrictive FKs are preserved. No event sourcing.

## Ticket, generation and retention policy

**Maximum signed mutation-ticket lifetime: 24 hours**, now operator-approved.

- Server-issued, signed, domain-separated operation/request/owner-session/target bindings.
- Nonrenewable request identity; no automatic replacement Start after uncertain response.
- Current authentication remains authoritative; revocation, switching or key invalidation
  can shorten validity. This is no guarantee of uninterrupted 24-hour acceptance.
- Current DB-time admission after waits; no timestamp-based logical freshness.
- Persistent feature-owned BIGINT G read at issuance and consumed once by successful
  Start/Delete; failure rolls back, exact replay consumes nothing, no reset on cleanup.
- Session version protects stale edits; receipts reconcile matching requests; G blocks
  competing/old Start. These are distinct responsibilities.
- APPLIED receipts retained at least through expiry and creation; DELETED receipts at
  least through their own expiry and 24 hours after physical deletion.
- Minimal tombstones contain no observations/plan/name/former-result facts. No indefinite
  per-workout tombstone is needed for online Start protection because owner G survives.
- Eligible retention is not a physical-purge deadline. Actual scheduling, monitoring and
  cleanup SLA must be implemented/verified before claiming bounded actual retention.
- Ticket expiry never expires a workout.

Live deletion does not imply immediate backup/WAL erasure. Complete account erasure and
stronger backup/restore guarantees remain platform/release work. Recovery requires
independent approved journal/durability/reconciliation if stronger promises are made;
none exists by virtue of this design. No backup duration or compliance guarantee is invented.

## Independent review and remediation disposition

The v1.0 design received BLOCK / NOT READY. The complete v1.1 correction was re-reviewed
in the architecture conversation with PASS WITH NOTES, READY FOR SPECIFICATION APPROVAL
and READY TO AUTHORIZE S6-A IMPLEMENTATION. No remaining P1/P2 design contradiction was
identified. Those are design findings, not database execution results.

| Finding                        | Locked disposition                                                                                                                            | Contract location               |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| P1 timestamp Start freshness   | Resolved in specification: permanent owner G replaces time ordering                                                                           | Architecture sections 3.1, 5, 6 |
| P1 unexpired receipt cascade   | Resolved: aggregate cascade and expiry cleanup are distinct paths                                                                             | Sections 8, 9                   |
| P2 nullable FK                 | Resolved: explicit MATCH SIMPLE plus complete outcome/null checks                                                                             | Sections 3.4, 4                 |
| P2 deferred final state        | Resolved: re-fetch final rows; deletion evidence required for absence; cleanup separate                                                       | Section 9                       |
| P2 measurement NULL/nonfinite  | Resolved: exact required/forbidden predicates, IS TRUE, finite bounds/scale                                                                   | Section 4                       |
| P2 locking/version advancement | Resolved: parent-first services, raw NOWAIT, one observation-statement increment                                                              | Section 7                       |
| P3 index inventory             | Resolved: concrete indexes, qualifying candidate keys and no duplicate PK indexes                                                             | Section 13                      |
| N1 privileged owner profile    | Incorporated: dedicated least-privilege non-runtime/non-superuser owners, no unnecessary administrative/bypass authority or caller assumption | Sections 3.1, 10; acceptance N1 |
| N2 volatility/trigger scope    | Incorporated: appropriate VOLATILE semantics; UPDATE-only versioning, no DELETE/empty/replay increment                                        | Sections 7, 9; acceptance N2    |

N1 specifically forbids implicitly treating the migration login as a safe definer owner.
Necessary relation/function/locking privileges, effective memberships, PUBLIC grants,
trusted schemas, fully qualified dependencies and replacement/direct-invocation attacks
must be checked. Domain-separated proofs never replace actor/owner service authorization.

N2 specifically requires actual PostgreSQL proof of trigger visibility/order, restricted
cascades, parent-first versus raw child-first locks and exactly-once version changes in
S6-B. No description, fixed search_path or research reference establishes executed safety.

## Engineering approval boundaries

| Category                                       | S6-A state                                    |
| ---------------------------------------------- | --------------------------------------------- |
| Product/technical design contracts             | Approved and documented                       |
| Four tables/functions/triggers/privileges      | Unimplemented                                 |
| 42 criteria and 20 adversarial scenarios       | Preserved, NOT EXECUTED                       |
| S6-B schema/migration/PG proof                 | Separate authorization required               |
| S6-C–F services/actions/browser workflows      | Later milestone authorization and proof       |
| S6-G full regression/manual/independent review | Later gate, no current PASS implied           |
| Production ACLs/cleanup/recovery guarantees    | Separate operational release obligations      |
| Complete account erasure                       | Future coordinated platform task, outside MVP |

## S6-A documentation validation

The existing local Prettier CLI checked the three Stage 6 documents successfully
after targeted formatting. Local Markdown links were resolved against the checkout.
The acceptance inventory was checked for exactly IDs 1–42 and A1–A20, each once.
Staged `git diff --check` succeeded, and the reviewed change inventory contains only
these three engineering Markdown files. The base and `main` refs were verified unchanged.
No dependency installation, application gate, database verification or mutation suite
was run. These checks establish documentation consistency and scope, not feature proof.

No change is made to Stage 5 closure records or immutable application contracts.
Documentation consistency/format/diff checks can validate S6-A text only; they cannot
prove FK cascades, trigger behavior, SECURITY DEFINER isolation, migration safety or UX.

The four-table design is ready for later S6-B authorization subject to this specification.
This documentation commit is neither migration approval nor production deployment approval.
