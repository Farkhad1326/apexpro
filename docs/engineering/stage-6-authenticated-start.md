# Stage 6 — Authenticated Start and signed tickets (S6-C)

Date: 2026-10-15 (Asia/Baku). Status: **S6-C implementation and all verification
gates passed; temporary certificate cleanup verified; ready for independent
security review**.

Follow-up: the operator confirmed independent S6-C acceptance with PASS WITH NOTES
and no P0/P1/P2 blockers. The two P3 notes (canonical ticket parsing and unexpected
SQL integrity-error classification) are addressed by the separately authorized
[S6-D implementation](stage-6-persistent-save.md), with focused regression proof.

## Authority and baseline

The operator authorized S6-C only on clean `stage6/workout-sessions` at
`9555b841c0cbaab635e092a0116e646065f42ae6`, explicitly confirming S6-B independent
acceptance with PASS WITH NOTES and no remaining P0/P1/P2 database blockers.
That current authorization supersedes the historical pending-review status in the
[F1 hotfix report](stage-6-hotfix-f1.md); this document does not invent a separate
audit transcript. Stable `apexpro-v2` remains
`5db3884bbb011084f24bdac5b7f1a860620aca69`; `main` remains
`ced4ff2c0205796906cfd64b537b9d4813b7fdbb`.

The [architecture](stage-6-architecture.md), [decisions](stage-6-design-decisions.md)
and [acceptance plan](stage-6-acceptance.md) remain authoritative. No schema,
migration, trigger, role provisioning policy, authentication implementation or
dependency is changed. S6-D/E/F are not implemented or authorized here.

## Feature and public contracts

`src/features/workouts/domain/contracts.ts` defines strict source-ticket issuance,
Start and resume inputs. All require the existing render-context proof. Source
issuance accepts program/day UUIDs and the displayed program version. Start
accepts only the proof and bounded signed ticket. Unknown fields, Actors, owner
IDs, operations, reserved IDs, prescriptions and timestamps are rejected.

The three fixed Server Actions in `server/actions.ts` are
`issueWorkoutStartTicket`, `startPersonalWorkout` and `getWorkoutResume`. Each
resolves the actor through the existing Better Auth runtime with cookie-cache
bypass, verifies render binding and invokes the corresponding server-only service.
Anonymous calls return UNAUTHENTICATED; mismatched render binding returns the
existing action-level STALE_SESSION convention. Unexpected errors expose only
DEPENDENCY_UNAVAILABLE. No redirect, workout UI, route or navigation is added.

Successful issuance returns either `{kind: "ticket", ticket}` or explicit
`{kind: "resume", session}`. Start returns `{kind: "started", session, replayed}`
or an explicit resume outcome for an existing unfinished workout. A session DTO
contains only its owner-authorized ID, current persisted version and state. Resume
lookup returns that DTO or null. No owner/auth identifiers, receipts, generations,
measurements or source metadata appear in these session DTOs.

Errors retain existing Result codes and bounded machine-readable field reasons:
invalidTicket, ticketExpired, requestKeyReused, staleProgram, staleGeneration,
generationExhausted, ineligibleProgram, incompleteDay, sourceUnavailable and
staleContext. These are protocol identifiers, not displayed untranslated copy.
AZ/EN workout interface messages remain S6-F work.

## Ticket protocol and keys

`server/tickets.ts` signs a canonical base64url JSON body plus a lowercase
SHA-256 HMAC. It binds protocol 1, key `auth-v1`, fixed START operation, random
server-issued request/session UUIDs, opaque owner/auth-session HMAC bindings,
program/revision/day UUIDs, expected program version, canonical BIGINT generation
string, and database-authoritative issuance/absolute-expiry milliseconds.

The issuer always generates new request/target identities and never renews an
existing request. Lifetime is exactly the approved maximum of 24 hours; the verifier
also accepts shorter valid lifetimes for trusted server evolution. Revocation,
session/account switching, expiry and key replacement can invalidate tickets sooner.

The existing server-only AUTH_SECRET is reused with distinct versioned HMAC domains
for Start signatures, owner binding, auth-session binding and canonical request
digests, separate from render-context proofs. No new secret-management subsystem
or key ring is introduced. Only protocol 1 / `auth-v1` is recognized; changing
AUTH_SECRET invalidates outstanding tickets. All serving instances must use the
same active configuration. A future multi-key rotation protocol requires explicit
design and implementation, not merely another accepted client key identifier.

Token length is capped at 2048 characters. Verification checks signature in constant
time, canonical encoding, strict claim shapes, supported versions, safe integer
times, positive bounded lifetime and actor/session bindings. Generation never uses
JavaScript Number. Raw tickets and secret material are not logged or persisted.
The receipt stores a separate keyed digest over fixed-order canonical claims.

## Transaction, authorization and replay

`server/service.ts` locks the real identity row first and resolves current account,
verification and session authority against database time. It checks render binding
again inside the transaction. Staff capabilities never bypass SQL ownership, and
ordinary USER owners need no staff MFA elevation.

Issuance locks/initializes owner state using the accepted helper, returns explicit
owner-only Resume when unfinished work exists, otherwise locks and validates the
requested source. It commits lazy initialization before delivering a ticket and
does not advance generation.

Start locks identity then owner state; receipt reconciliation precedes generation
freshness comparison. Exact owner/request/digest/operation/target matches lock the
live owner session and return its current persisted projection without writes or
generation/version increments. Current authentication and absolute ticket admission
remain mandatory. An earlier version-1 receipt never overwrites newer persistence.

For a new Start, the service returns an explicit existing-workout Resume outcome,
or checks generation capacity/freshness and locks the exact personal owner program.
It requires the displayed version, active status, current sealed revision, selected
day and complete compatible prescriptions. Catalog publication is checked under
UUID-ordered SHARE locks. A changed program never silently substitutes a newer
revision. Existing sealed tracking/counts remain the source of historical meaning.

After all waits, database clock and actor validity are checked again. The repository
inserts the reserved parent, bulk materializes PENDING/null slots from the sealed
day using generate_series, and seals initialization. It rechecks actor/time before
inserting the START receipt. Existing SQL triggers alone consume generation; no
application version increment is added. All failure Results abort the transaction,
including failures after effects and deferred commit failures. Raw Drizzle time
queries explicitly transport epoch milliseconds because raw execute does not apply
timestamp-column decoders. No failed Start commits a partial aggregate or receipt.

## Verification evidence

Focused unit/action tests cover signing/binding, strict input, unsupported versions,
malformed claims, lifetime/size bounds, fixed endpoints, stale render contexts,
anonymous access and safe error results. Integration tests use real identity/source
rows, application services and PostgreSQL transactions; only signing configuration
is fixture-specific. Their genuine LOGIN proof grants the accepted restricted
runtime permissions, never a privileged owner role.

Separate-connection races inspect actual PostgreSQL blocking, including transitive
waiter chains. Expiry tests wait for an observed database-time condition rather
than assuming a sleep establishes ordering. Failure injection covers slot insertion,
sealing, receipt insertion and deferred commit. Coverage includes five modes,
2500 slots, competing tickets, concurrent same-request retry, program edit and
catalog changes, revocation, current replay authority and old Start after deletion.
Test-only Cancel/Delete SQL provides fixture cleanup; no such endpoint is implemented.

| Command / proof                                                       | Actual result                                                                                                         |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `npm run test:run -- src/features/workouts`                           | PASS: 21 focused unit/action tests                                                                                    |
| `npm run test:integration -- tests/integration/workout-start.test.ts` | PASS: 29 focused real PostgreSQL tests                                                                                |
| `npm run test:run`                                                    | PASS: 184 tests in 15 files                                                                                           |
| `npm run test:integration`                                            | PASS: 337 tests in 13 files, including all 308 existing regressions                                                   |
| `npm run typecheck`                                                   | PASS                                                                                                                  |
| `npm run lint`                                                        | PASS: zero warnings                                                                                                   |
| `npm run format:check`                                                | PASS                                                                                                                  |
| `npm run db:check`                                                    | PASS; no schema or migration changes                                                                                  |
| `npm run db:generate`                                                 | PASS: 28 tables, no schema changes or generated migration                                                             |
| `npm run build`                                                       | PASS                                                                                                                  |
| `npm run test:e2e`                                                    | PASS in the operator's trusted terminal: 16 foundation +17 catalog/profile/account +32 program tests =65, exit code 0 |
| `git diff --check` and protected-source comparison                    | PASS; accepted database/auth/config/package foundations unchanged                                                     |

Database commands explicitly set DATABASE_TEST_URL to the established loopback test
base on port 55432. Build/browser commands override runtime/direct URLs with unused
test-only targets, so Next's local environment file cannot select persistent
development. Browser setup replaces those unused URLs with its own disposable
fixture database. The browser run supplies CATALOG_TEST_CERT/KEY from the existing
configured test-cluster files and NODE_EXTRA_CA_CERTS for verified Node readiness.
PostgreSQL verify-full and browser/readiness certificate verification remain enabled.

Initial tool-launched E2E passed 16 foundation cases, then failed all 17 catalog
cases with ERR_CERT_AUTHORITY_INVALID; the program suite was not reached. The
renewed certificate itself is valid through 2026-10-22 16:16:06 Asia/Baku. The
operator explicitly approved temporary Current User Root enrollment of exactly
SHA-1 `FAD9205B3469A5726210B69465EE7527360AC224` and its removal afterward.
Headless Import-Certificate returned 0x80092004; certutil reported success but
separate tool-side lookup found no entry. The operator's visible terminal then
verified the exact Root entry under the same Windows account, while tool-launched
lookup/browser probes still failed. Different trust views were observed; no
Windows isolation mechanism is claimed to have been diagnosed. No TLS bypass or
Playwright weakening was used.

An ignored `.stage2-local/s6c-e2e-interactive.ps1` helper was prepared for execution
in the operator's verified trusted terminal. It checks the exact certificate,
supplies only the existing disposable-test configuration, runs the unchanged full
E2E gate with TLS verification enabled, saves its log and timestamped exit result,
and restores process environment variables. It performs no trust-store mutation.
Its PowerShell syntax was checked before delivery.

The first interactive run (2026-10-15 18:35:07–18:35:22 Asia/Baku) reached Playwright
but failed because its user-visible browser cache lacked the pinned revision-1243
headless shell. It recorded 14 browser-launch failures and two request-only passes;
later browser projects were not reached. The tool session could launch that exact
installed revision, demonstrating another environment visibility difference.
The existing pinned headless shell and support binaries were copied to an ignored
workspace cache; PLAYWRIGHT_BROWSERS_PATH in the helper selects it without changing
dependencies, test configuration or TLS policy. A direct launch from that shared
cache succeeded. The helper also now writes UTF-8 consistently across PowerShell
versions; the original mixed-encoding log was decoded to establish the real error.

The subsequent operator-terminal run `6a5cc04979514d4b81c1871a08c0ab21` passed the
entire unchanged gate, 2026-10-15 18:39:39–18:48:37 Asia/Baku. The saved result has
exit code 0, matches the log's run identity, and the inspected log contains all
three passing summaries (16, 17, 32) with no failed test cases. This was interactive
operator execution inspected through its saved evidence, not a tool-launched
browser pass. Existing safe dependency-disconnection envelopes during fixture
teardown do not change that successful command result. No Stage 6 browser UI is
claimed. The operator subsequently ran the exact-thumbprint cleanup helper in
that same trusted terminal. Its saved evidence at 18:50:43 Asia/Baku records the
approved certificate as present before removal and absent afterward. The account,
thumbprint, absence and ordering after successful E2E were checked before commit.

Final test-cluster inventory matches the starting inventory: base apexpro_test and
the same two preexisting UUID databases, only the original apexpro_test role, and
no other client connections. No task-created database or role remains. The
preexisting databases were not reset, migrated or removed. The already-running
test cluster was left running.

The first focused integration run exposed raw timestamp decoding and duplicate
fixture role updates; both were corrected. A subsequent run exposed the test's
direct-blocker-only assumption; recursive observed lock-chain synchronization fixed
the harness, and pending attempts are drained even on assertion failure. The final
29-test focused run and complete 337-test suite passed with no skipped tests.
The PostgreSQL cluster was already running when host access was verified; an
unnecessary start attempt failed on the existing postmaster lock without changing
configuration. No cluster stop, credential change or persistent migration was used.

## Remaining boundaries

S6-D owns observation validation/Save, subsequent mutation tickets, exact Save
idempotency and full resume projections. S6-E owns authenticated lifecycle/deletion
endpoints and operational cleanup invocation. S6-F owns complete localized UI,
history/detail, dirty state, resource liveness and accessibility. S6-G owns final
regressions, independent review and human QA.

Production effective roles/ACLs, TLS/ingress, secrets and rotation, cleanup schedule/
monitoring/actual retention, backup expiry and approved restore reconciliation remain
separate operational obligations. No complete account-erasure or backup guarantee
is introduced. Only disposable test databases at port 55432 are mutated; persistent
development at port 55433 is untouched. Test trust handling is limited to the exact
operator-approved temporary certificate described above.

Technical references checked before implementation:
[Better Auth session cache](https://better-auth.com/docs/concepts/session-management),
[Next.js action authorization](https://nextjs.org/docs/app/guides/authentication)
and [PostgreSQL clock semantics](https://www.postgresql.org/docs/17/functions-datetime.html),
plus the installed Next.js data-security guide. References supplement executable
tests and do not establish independent security acceptance.
