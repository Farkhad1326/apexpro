# Stage 6F2 - Program Start and Resume UI

Date: 2026-10-25 (Asia/Baku). Scope: F2 only; isolated, uncommitted implementation for review.

## Identity and authority

The product owner approved F1 and authorized F2 on an isolated task branch/worktree,
including safe static/unit/build verification. The F1 timezone suggestion is withdrawn:
this patch introduces no timestamp display or universal display timezone.

- Original checkout: `D:/Final-React/apex-website`.
- Original branch: `stage6/workout-sessions`.
- Accepted HEAD: `3be1a423f0ddda587e2f52e89e50d16d8b476d9b`.
- Accepted tree: `a17cf5a6852235451a7eb92aeeef69a6762cb163`.
- Task worktree: `C:/Users/Farhad/.codex/worktrees/s6f-start-resume-ui/apex-website`.
- Task branch: `feature/s6f-start-resume-ui`, created at that exact HEAD.
- No commit, merge, push, PR or integration is authorized or performed.

The original checkout was clean before work and remains clean on the original
branch/HEAD/tree. No accepted backend/security patch or dependency pin was changed.

## Destination boundary and user experience

The intended `/{locale}/my-workouts/[id]` route does not exist. F2 uses the explicitly
permitted availability gate rather than introducing a temporary session page.
`workoutDestinationReady` remains false. Start and Resume are disabled for end users,
with localized availability text. There is no session anchor, private prefetch or
navigation to the missing route. This isolated branch must not be published or
integrated as an available workout journey.

Owned personal program detail pages show the saved workout-day names and exercise
count. Ineligible days are marked and disabled. Draft/inactive programs explain the
activation requirement. An owner-authorized unfinished workout takes precedence,
including work from another program/day; the UI explains this and presents gated Resume.
Archived personal programs can also show that unfinished-workout entry without editing.
New unsaved programs and editorial pages do not expose this entry.

The entry reuses existing semantic tokens, Button and native labeled controls. It is
single-column on mobile, uses minimum 44px primary controls, visible text statuses,
role=status/alert feedback, disabled/pending states and scoped next-intl messages.
There are no new dialogs, animations, UI dependencies or global redesign.

## Contracts and coordination

Existing public actions are unchanged:

- `issueWorkoutStartTicket({context, programId, dayId, programVersion})`.
- `startPersonalWorkout({context, ticket})`.
- `getWorkoutResume({context})`.

Server page composition calls the existing `workoutResume` service directly after
reading an owned saved personal program. The request controller receives minimal
saved day metadata. It submits only saved IDs/version and the returned ticket;
no actor, owner flag, snapshot, prescription or mutable authorization input is sent.
Server-side eligibility, Better Auth resolution, context proof, HMAC lifetime,
locking, generation, receipts and authorization remain unchanged.

`PersonalWorkoutWorkspace` adds route-local dirty/pending coordination. The existing
ProgramEditor reports dirty changes synchronously; no draft is copied into Start.
Dirty programs block Start/Resume and explain that changes must be saved first.
No automatic program save occurs. Existing save validation/redirect behavior remains.
The editor's form and separate Add Exercise control are locked during entry requests.
A dirty-only native unload warning is extended to the coordinated personal editor;
confirmed private-context invalidation retains the existing warning exception.
The entry controller remounts on saved version/context changes independently of the
program draft's established activation-preservation key.

## Request and error behavior

A synchronous controller lock prevents overlapping Start/Resume/check requests.
Issuance Resume skips Start; execution Resume also takes precedence and requires an
explicit Resume action. Fresh persisted Start can use a full document navigation
when F3 enables the destination. Resume rechecks current authority before navigation.
An old Start replay referring to a terminal workout is reconciled through Resume
instead of opening an unfinished editor for terminal work.

Safe error mapping covers UNAUTHENTICATED, STALE_SESSION, generic unavailable,
invalidTicket, ticketExpired, staleProgram, ineligibleProgram, incompleteDay,
sourceUnavailable, generic conflict/validation/dependency outcomes. Foreign and
missing resources share generic unavailable copy. Raw exception text/field values
are never rendered. Reload is a document link to the existing private program route.

A rejected mutation requires an authoritative Resume check before another intentional
Start. A thrown/uncertain response triggers that read immediately; failed reconciliation
keeps Start blocked and offers a retry of the read. Successful empty reconciliation
permits only a subsequent intentional Start. No replacement ticket or mutation retry
is issued automatically. A discovered unfinished workout is presented for Resume.

The controller rejects late responses after local private-boundary/auth-epoch changes.
PrivateBoundary continues to conceal restored/changed-account private content and
validate against the server. No browser storage, persistent private cache or offline
queue is added. Scoped private/no-store headers cover the F2 program-detail route;
effective response headers and full browser liveness remain browser-verification work.

## Exact changed-file manifest

| Path                                                      | Change                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------- |
| `next.config.ts`                                          | Private/no-store header for localized program detail        |
| `src/features/programs/ui/private-pages.tsx`              | Owned saved entry composition and scoped messages           |
| `src/features/programs/ui/editor.tsx`                     | Minimal dirty notification, unload and pending coordination |
| `src/features/programs/ui/personal-workout-workspace.tsx` | New local editor/entry coordination                         |
| `src/features/workouts/domain/entry.ts`                   | Saved day presentation, destination gate and document URL   |
| `src/features/workouts/ui/entry-controller.ts`            | Request serialization, safe errors and reconciliation       |
| `src/features/workouts/ui/entry-controller.test.ts`       | 29 workflow/domain tests                                    |
| `src/features/workouts/ui/program-workout-entry.tsx`      | Localized entry island                                      |
| `src/features/workouts/ui/program-workout-entry.test.ts`  | Six AZ/EN server-rendered component-contract tests          |
| `src/i18n/messages/az.json`                               | Azerbaijani entry messages                                  |
| `src/i18n/messages/en.json`                               | English entry messages                                      |
| `docs/engineering/stage-6-start-resume-ui.md`             | Implementation, evidence and scope record                   |

## Verification environment and limits

Every project check uses the verified Node 24.22.1 executable explicitly:
`C:/Users/Farhad/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe`.
The process-only PATH starts with that directory so npm script children use it too.
The npm 11.6.2 CLI is `D:/node/node_modules/npm/bin/npm-cli.js`. Plain system Node
24.12.0 is not used to execute project checks, and system Node/npm are not modified.

The task-local ignored node_modules is a physical copy of the already synchronized
original dependencies. No install/update was run. An initial cross-drive dependency
junction caused a webpack resolution failure; only that verified task-local junction
was removed, then the dependencies were copied without changing source or lockfiles.
Installed Next/React/React DOM/Zod remain 16.4.2/19.3.1/19.3.1/4.6.7.

Build configuration uses task-only dummy values and unused PostgreSQL port 1 for all
database URL variables; the public origin is https://example.invalid. No real credential,
PostgreSQL startup, ports 55432/55433, browser infrastructure or certificate trust change
is involved. Existing integration/E2E history is not fresh evidence for this patch.

Initial checks found test mock-inference errors and a test element-construction lint
error; they were corrected without diagnostic suppression. Diff review corrected two
encoding issues. A concurrent build/typegen attempt also caused transient missing
.next type-file errors; the final typecheck is run after the build. These failed attempts
are not represented as passing gates.

The 21st catalog search failed with a network fetch error. Its optional source-review
command was rejected by automatic approval review because it could transmit private
source to an external service. No source export or workaround was attempted; local
review and repository checks provide the verification instead.

The new tests cover saved identities/versions and day eligibility, dirty blocking,
ticket-to-Start flow, both Resume outcomes, competing unfinished work, duplicate requests,
stale/invalid/expired failures, uncertain-result reconciliation, late auth-context changes,
terminal replay, AZ/EN semantics and the no-dead-destination availability gate. React SSR
component-contract tests do not prove real keyboard, focus, layout or BFCache behavior.

## Final verification results

Commands ran in the task worktree using the explicit Node/npm CLI and process-only
PATH described above. The build additionally used the dummy environment described above.

| Command via npm CLI | Final exit | Evidence                                                                         |
| ------------------- | ---------- | -------------------------------------------------------------------------------- |
| `run typecheck`     | 0          | Next typegen and strict TypeScript pass after build                              |
| `run lint`          | 0          | Zero warnings/errors                                                             |
| `run format:check`  | 0          | Repository formatting pass                                                       |
| `run test:run`      | 0          | 258 tests, 20 files, no failures; 35 new F2 tests                                |
| `run build`         | 0          | Production webpack build; personal program route dynamic; no workout route added |
| `git diff --check`  | 0          | No whitespace errors                                                             |

No PostgreSQL integration, browser E2E, manual browser QA or S6-G matrix was run.
Final task status consists only of the 12 files in the manifest (five modified,
seven untracked). HEAD remains the accepted commit because no commit was made.
The original Stage 6 checkout remains clean at the exact accepted branch/HEAD/tree.

## Next action and deferred scope

Review this isolated F2 patch. After separate F3 authorization, implement the real
owner-authorized focused editor route and enable the destination only with its targeted
navigation/liveness verification. No F3-F6 work, history reader, terminal detail reader,
lifecycle UI, migration or S6-G regression was implemented here. History owns the future
display-timezone policy. This report makes no production-readiness claim.
