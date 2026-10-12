# Stage 5: training programs and curated templates

This is the original implementation snapshot. Formal Stage 5 engineering closure, final integration state, completed post-merge gates, independent reviews and operator-reported manual QA are recorded separately in [Stage 5 integration and closure assessment](stage-5-integration-closure.md); historical counts and pending handoffs below are preserved and superseded by that report.

Date: 2026-10-09 (Asia/Baku). Changes are intentionally uncommitted for independent review.

The SQL-integrity verdict in this original completion report was superseded by the
independent audit and the 2026-10-10 remediation. See
[Stage 5 integrity remediation](stage-5-integrity-remediation.md) for reproduced
defects, corrective migration, newly executed gates and the current handoff verdict.

## Starting and final Git state

The clean starting branch was `apexpro-v2`, at
`9ce6fd9c967e14155c53e7cc4a3125285df28dbb`:
`docs(qa): record stage 4 manual acceptance results`.
The Stage 4 manual-QA and completion documents were present in that commit.
After direct user approval, `feature/training-programs` was created from that HEAD.
HEAD remains unchanged. No commit, merge, push, reset, rebase or operation on `main` occurred.

## Architecture and identities

One pure `Plan` contract represents ordered routines and planned prescriptions.
Personal programs and platform templates use the same representation and separate
authorization paths. A program has a stable UUID, kind, owner (personal only),
original author, lifecycle, version and optional adopted source revision.
Original author, personal owner, revision editor and publisher/reviewer are separate
identities. There is no ownership override endpoint.

`features/programs/domain` contains validation, snapshot contracts and independent
copy mapping. `server/repository` performs bounded reads and normalized persistence;
`server/service` revalidates authority and orchestrates transactions; `server/actions`
checks session-bound render proofs, input and explicit confirmations. App Router
files compose server UI; the editor and action forms are focused client boundaries.
Existing buttons, typography, surfaces, spacing, private links and boundaries are reused.
The 21st UI skill initialized design context and its local review reported no findings;
remote catalog search failed, so no remote component or dependency was installed.

## Database and migration design

Five tables are added:

| Table                  | Responsibility                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `training_program`     | Stable program identity, ownership, author, lifecycle and optimistic head version                            |
| `program_revision`     | Immutable saved plan metadata, attribution, bilingual editorial content and publication review identity/time |
| `program_day`          | Ordered day identity and names within a revision                                                             |
| `planned_exercise`     | Ordered canonical exercise reference, catalog snapshot and explicit planned measurements                     |
| `template_publication` | Atomic pointer to the current public reviewed revision                                                       |

Migrations `0011_sticky_sinister_six`, `0012_yummy_rictor` and
`0013_green_sleepwalker` add tables, sealing and editorial review/integrity triggers.
Generated snapshots and the Drizzle journal accompany them. Migrations 0000–0010
remain unchanged. Custom SQL triggers in 0013 are maintained in migration SQL;
Drizzle snapshots describe tables and constraints, not procedural trigger bodies.

Composite revision/day foreign keys prevent attaching an exercise to another
revision's day. Position uniqueness, bounded positions, positive versions,
owner/kind/lifecycle checks, canonical foreign keys, valid repetition ranges,
load/unit pairing, numeric bounds and tracking compatibility are database invariants.
Owner and library indexes support bounded listings. Revision metadata and sealed
children reject updates/deletes; inserts into sealed revisions are also rejected.
A deferred integrity check requires a sealed current head, reviewed template
publication and valid adopted provenance at commit. All changes roll back together.

No persistent development migration, reset or production seed was executed.
The existing test cluster was started, and test helpers used disposable child
databases. Both a fresh full chain and an upgrade from 0010 are tested. The upgrade
compares preexisting account, exercise and profile records before and after migration.

## Personal builder and lifecycle

Users can create an empty titled draft, edit description/objective, add and rename
days, move days/exercises with keyboard-operable buttons, select published exercises,
edit compatible targets, remove content, explicitly save, duplicate, activate and
archive. Day removal requires confirmation before changing the draft. Archive
requires a server-checked confirmation. Collections use 12-item pagination.

Personal lifecycle: `draft → active → archived`, with direct `draft → archived`
also allowed. Saving an active program creates a new draft revision. Activation
requires nonempty days with currently published exercises and complete compatible
set/target prescriptions. Multiple programs may be active; there is no arbitrary
program-count limit or primary-active singleton. Archived programs are readable,
can be duplicated into a draft and cannot be edited or reactivated in place.

No autosave or browser-storage persistence is used. Every save and lifecycle
mutation checks the rendered version under the program lock. Each successful
change creates one immutable revision, preserving stable day/entry IDs within that
program. Duplicates regenerate nested IDs. Conflict responses preserve the winning
database state and require reload/review; the UI does not silently overwrite it.
Lifecycle actions explicitly operate on the saved revision, not unsaved editor state.

## Editorial library and publication

Template authoring follows `draft → readiness validation → publish reviewed revision`.
Readiness validation is non-mutating, reports missing requirements and is not a
scientific approval state. Publication repeats validation transactionally and records
the current staff reviewer and time in the newly sealed revision.

Publication requires both languages' names, descriptions, intended audience,
limitations and substantive review notes, plus an objective, attribution/provenance,
nonempty bilingual days and complete prescriptions for published canonical exercises.
Minimum content lengths discourage empty/one-word review records: description 40,
audience/limitations 20, review notes 80 and provenance 40 characters. These are
editorial completeness safeguards, not proof of scientific validity or language quality.
A server-checked reviewer attestation is also required by the publication form.
Staff must actually review content; the application cannot establish expertise or
truth by counting characters or checking a box. No citations or credentials are fabricated.

While a template is published, staff may save new draft content without changing
the public pointer. A later successful publication atomically moves that pointer.
Catalog version changes require removing/reselecting the affected entry and reviewing
its current contract before republishing. Archival withdraws public visibility and
adoption; previous publication history/provenance and personal copies remain intact.
Draft templates may also be archived to abandon editorial work. An archived template
stays read-only; create a new template for a new editorial work.

Public browse supports localized name search, objective filtering, day counts,
12-item pagination, loading feedback and honest empty states. Only structured
objectives are filtered. Equipment and suitability filters are deliberately absent
because no reliable program-level equipment/suitability declaration was introduced.
Production library content is not manufactured: publication fixtures exist only in
disposable automated-test databases and explicitly disclaim real editorial approval.

## Independent adoption and exercise contracts

Adoption checks the currently public revision's version, locks the template identity
against concurrent publication/archival, rechecks exercise availability and creates
an owner-scoped independent draft. Its source revision FK identifies the exact
template and revision adopted. Template updates never write to personal copies.
Duplicating an adopted program retains source provenance and original author while
creating independent program, day and entry identities.

Canonical exercise UUIDs are reused. New selections must be published even if an
attacker guesses a draft UUID. A saved entry records the catalog version, tracking
mode and AZ/EN name snapshot; it contains no image URL or media-format assumption.
Unavailable exercises remain identifiable and visible with an explicit warning.
They are not deleted from existing programs. Retained entries can be saved and
duplicated, but cannot be newly selected, activated or published in templates.
Changing an entry's canonical identity in place is rejected; remove and add instead.

All prescriptions are planning values, never observed/completed values. Optional
fields include planned sets, repetition minimum/maximum, duration seconds, distance
meters, added load, assistance load, load unit, rest seconds and target RIR.
Repetition modes support repetition ranges and explicit RIR; load and assistance
are distinct and restricted to their respective canonical modes. Duration modes
reject repetition/load/RIR targets; distance is allowed only for distance-duration.
Tracked duration and planned rest are separate fields. Draft targets may be absent;
activation/publication require sets and the tracking-specific target. Added load
may remain unspecified rather than inventing a prescription. There are no 1RM
percentages, conversions, inferred RIR values or automatic recommendations.
Numeric limits are data-quality/payload safeguards, not safe or optimal prescriptions.

## Privacy, sessions and concurrency

Every private read/mutation re-resolves the Actor from the authoritative database
under the existing identity lock. Personal SQL includes both owner and program ID.
ADMIN/SUPERADMIN confer no access to unrelated personal programs. Editorial reads
and mutations use distinct `programs.read`/`programs.write` capabilities (current
editorial services require write authority), with existing recent staff-MFA rules.
Forged roles/permissions supplied on a stale Actor object are ignored.

Actions bind and check the existing HMAC render-context proof before service calls;
the service rechecks session validity after acquiring the identity lock. Private
pages use `PrivateBoundary`, document navigation, force-dynamic rendering and noindex
metadata. No session token, user secret or raw exception is sent to client results.
Public template details are server-rendered separately from the session-bound
adoption form. Staff-private authoring data does not enter public browse queries.

Program row locks and expected versions serialize competing saves/publications.
Canonical exercise locks are acquired in stable ID order during validation/copying.
Immutable revisions make multi-query detail reads coherent without deleting earlier
snapshots. Public reads use read-only repeatable-read transactions. Nested writes
and public-pointer transitions are one transaction, including deferred constraints.

## Routes and localization

Both `/az` and `/en` support:

- `/my-programs` and `/my-programs/new`
- `/my-programs/{id}`
- `/programs` and `/programs/{slug}`
- `/admin/programs` and `/admin/programs/new`
- `/admin/programs/{id}`

All interface copy is in matching AZ/EN message contracts. Catalog and profile shells
have small program-navigation additions. Homepage/global design are unchanged.
Profile data is neither used to infer prescriptions nor silently overwritten.

## Verification evidence

Final automated evidence:

| Gate                                           | Observed result                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| `npm ci`                                       | Passed; pinned lockfile unchanged                                    |
| `npm run typecheck`                            | Passed                                                               |
| `npm run lint`                                 | Passed; zero warnings                                                |
| `npm run format:check`                         | Passed                                                               |
| `npm run test:run`                             | 146 passed (127 existing + 19 program contract cases)                |
| `npm run db:generate`                          | Generated 0011–0013; final rerun reports no schema changes           |
| `npm run db:check`                             | Passed; journal/snapshots consistent                                 |
| `npm run test:integration`                     | 165 passed (149 existing + 15 program workflows + 1 Stage 4 upgrade) |
| Fresh/upgrade migration verification           | Passed in disposable PostgreSQL databases                            |
| `npm run build`                                | Passed; final application source compiled for production             |
| `npm run test:e2e`                             | 42 passed: 16 foundation, 17 catalog/profile, 9 programs             |
| `npm audit --omit=dev --json`                  | Passed; zero production vulnerabilities                              |
| `21st review src/features/programs/ui src/app` | 30 files, zero findings                                              |
| `git diff --check`                             | Passed                                                               |
| Lockfile and migrations 0000–0010 diff checks  | Unchanged                                                            |

Desktop and phone builder screenshots from Playwright were visually inspected;
the responsive test also checks zero horizontal overflow, absence of page errors
and localized public content without JavaScript. Human manual acceptance is not
represented by these automated results.

Ignored screenshots are `test-results/program-builder-phone.png` and
`test-results/program-builder-desktop.png` in this checkout.
The final production build is used for Playwright; Better Auth sign-in, MFA, database
operations and HTTPS/TLS use the established real isolated test infrastructure.
Tests assert reloaded/persisted values, independence, ownership denial, stale forms
and conflicts, rather than only successful HTTP responses.

The Stage 5 browser suite has its own disposable server/database to avoid accumulating
all stages' fixture logins in one per-IP bucket. Its login helper honors real retry
windows. Production rate limits, authentication and integration assertions are unchanged.
The stale-account browser test captures an originating real action request before
switching sessions, then replays it against the actual server; this tests action
authority independently of the privacy boundary's successful concealment.

Windows sandbox restrictions initially prevented PostgreSQL sockets and Vitest worker
temporary-file access. Host-authorized reruns provide the recorded test evidence.
An overlapping dependency installation invalidated an earlier integration run; that
run was discarded and rerun after installation completed. Initial browser failures
from cumulative auth throttling and test locators were corrected without changing
application authorization or rate limits. Full `npm ci` reported five high-severity
development-tree advisories; the production-only audit reported zero vulnerabilities.
No dependency was upgraded or forced audit fix executed.

## Scientific limits and future extension points

User inputs are not validated training recommendations. General templates are not
personalization, medical assessment, recovery prediction or guaranteed results.
Matching declared objectives does not establish individual suitability. Production
scientific/editorial/native-language content acceptance remains human work.

Stable author, owner, publisher and revision identities leave room for future trainer
authorship and assignments without treating trainers as ADMINs. A future assignment
may reference a sealed revision and an explicitly consented trainer–client relationship.
No assignment, trainer capability, marketplace, consent system, messaging, media hosting,
nutrition, workout execution/history, analytics or automatic progression is implemented.
Sharing a plan will not implicitly grant biometrics access. Those permissions need
separate future design and review.

## Known limitations and handoff

All explicit saves retain immutable snapshots, so storage grows with deliberate saves;
retention/pruning and account-deletion policy need future review before adding workout
references. No drag-and-drop, autosave, calendar scheduling or primary-active program is
introduced. Conflicts use reload-and-review rather than a merge editor. Archive is the
withdrawal mechanism; there is no separate temporary unpublish/reopen state.
The current staff user may both author and review; separation of duties is not enforced.
Public reviewer attribution uses the platform and stored editorial provenance rather
than exposing staff UUIDs in the interface. Internal review identities remain auditable.

Human manual acceptance and independent architecture/security review remain pending.
See [Stage 5 manual QA](stage-5-manual-qa.md). No persistent development migration,
real curated-content publication or Stage 6 work has been performed.

Final verdict: **PASS WITH NOTES**. Both required capabilities are operational in
the real isolated test infrastructure and all required automated gates pass.
Persistent development rollout, genuine curated-content review/publication, human
manual acceptance and independent architecture/security review remain pending.
Those operator/editorial activities were intentionally not fabricated or performed
against existing persistent data. Changes remain uncommitted on the feature branch.

## Exact changed and created files

Paths below are repository-relative to `D:\Final-React\apex-website`.
Ignored build/browser artifacts are not source changes.

```text
.21st/DESIGN.md
.21st/design.json
docs/engineering/stage-5-completion.md
docs/engineering/stage-5-manual-qa.md
drizzle/0011_sticky_sinister_six.sql
drizzle/0012_yummy_rictor.sql
drizzle/0013_green_sleepwalker.sql
drizzle/meta/0011_snapshot.json
drizzle/meta/0012_snapshot.json
drizzle/meta/0013_snapshot.json
drizzle/meta/_journal.json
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
tests/integration/identity.test.ts
tests/integration/profile-upgrade.test.ts
tests/integration/programs-upgrade.test.ts
tests/integration/programs.test.ts
```
