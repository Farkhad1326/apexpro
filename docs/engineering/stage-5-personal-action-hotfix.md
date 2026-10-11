# Stage 5 personal-program action reliability hotfix

Initial verification date: 2026-10-11 (Asia/Baku). Final pre-commit polish: 2026-10-12 (Asia/Baku). Final gate results are recorded below.

## Repository and inherited work

Initial and final branch: `fix/stage5-personal-activation`.
Base HEAD: `b8246f4293a4e81f2503a4fe871b482c17b53ef7`.
All changes remain uncommitted. No branch changes, commits, resets, merges, rebases or pushes were performed.

The current request started with ten modified tracked files and two untracked files (this report and `actions.test.ts`), exactly the inventory below. The complete action-boundary repair and most regressions were inherited uncommitted. No source diagnostics or competing project Node processes were found. The earlier handoff records that its initial changes included two regression files and temporary diagnostics in `actions.ts`, `service.ts`, `repository.ts`, plus an untracked `activation-diagnostic.ts`; those diagnostics had already been removed before this request. `repository.ts` matches HEAD.

The resumed session inherited the fixed endpoints/forms, localized reasons/successes, service validation reasons, version-four Goblet fixture, unit tests and expanded browser/integration tests. Inspection found no unexpected source changes or competing Node processes. Dependency installation had already completed with Node 24.12.0/npm 11.6.2 and the pinned lockfile; it was not repeated.

The earlier repair corrected a React sibling-key collision in its unsaved-editor preservation change and added assertions that only one enabled editor remains after saving. The editor and action panel have distinct key namespaces. This request reviewed the complete inherited path against the installed Next.js 16.4 guides, extended the held-request browser test to attempt repeated clicks and Enter across lifecycle controls, and expanded SQL comparisons to include tracking mode, duration, distance and assistance. Current gate results below supersede earlier handoff counts.

## Confirmed facts and historical uncertainty

- The original shared form had three submit buttons and one `useActionState` result. Missing archive consent returned the same generic validation message as other failures.
- That generic AZ/EN message incorrectly included editorial publication requirements for personal activation.
- Multiple submit buttons are supported HTML/React behavior; their presence alone does not prove a framework dispatch bug.
- The historical archive POST was not conclusively correlated with the original visible Activate click. Its precise cause remains unknown and was not reproduced as an Activate-to-Archive conversion.
- The inherited hotfix's duplicate sibling keys were a separately reproduced, newly introduced defect. Both language tests observed two editor instances after saving; distinct keys corrected it. This is not presented as the historical root cause.
- The original development program was subsequently activated successfully through the real user's browser. Available manual-QA verification reports draft/version 3 becoming active/version 4, with browser reload preserving active/version 4 and PostgreSQL/exercise prescriptions preserved. This final polish does not access or mutate that protected program.

## Final interaction and server contract

Activate, Duplicate and Archive each own a separate, accessible form, one submit button and an independent `useActionState` result. Their dedicated exported server endpoints fix their own operation and replace any submitted `intent` fields before invoking the existing common executor. Neither button order nor client intent selects a different mutation. The obsolete shared personal lifecycle dispatch path is rejected.

The existing executor still validates locale, current Better Auth session and the HMAC render-context proof. Existing services still resolve the trusted actor inside the transaction, scope personal programs to their owner, check the rendered version, and create immutable revisions. No parallel mutation implementation or new database schema was introduced.

Archive requires exactly `confirmArchive === "on"` on the server. Missing consent returns `VALIDATION_FAILED` with the safe `confirmation` reason and makes no lifecycle change. The archive checkbox belongs only to its own form. Enter in confirmation/editor inputs cannot implicitly trigger lifecycle actions; focused submit buttons retain normal Enter/Space activation.

All lifecycle controls are disabled while any lifecycle action is pending. Only the selected operation's current error is displayed; old errors are hidden during submission and action state resets after a persisted revision or program change. Success redirects occur after transaction success and carry an operation-specific marker; the page reads persisted state before selecting activation/archive success copy. Activation preserves unsaved editor fields because its lifecycle revision does not replace the plan. Saves and different copies reset the editor appropriately.

## Safe feedback

`VALIDATION_FAILED`, `CONFLICT` and `STALE_SESSION` remain distinct. No global error-code expansion was needed. Personal activation exposes only allowlisted reasons: no days, an empty day, incomplete targets, an unavailable exercise, incompatible tracking, or invalid lifecycle state. Archive has a dedicated confirmation reason. Existing localized unavailable-source, concurrency, session and unexpected-failure messages are prefixed by the selected operation.

AZ and EN have matching keys and distinct activation and archive success messages. Duplication now displays neutral localized feedback that the saved program is ready to edit: untrusted URL markers cannot establish that a copy was just created. No receipt/token infrastructure was introduced. Editorial publication retains its existing allowlisted metadata, translations, days, exercises and catalog-change issue messages. Personal errors contain no irrelevant editorial review requirement. Exceptions, SQL details and authorization internals remain server-side.

## Browser and PostgreSQL evidence

The tests use the real production build, Chromium, verified ordinary Better Auth users, MFA staff fixtures and disposable databases under the test cluster on port 55432. This request started the existing stopped test cluster without changing its credentials, grants or configuration. The persistent development database on port 55433 is not a mutation-test target and was not started or accessed.

For both AZ and EN, the tests create and reload `APEXPRO PPL — Manual QA`, objective hypertrophy, Legs A, published Goblet Squat with snapshot version 4. They observe native `SubmitEvent.submitter`, button text/value, owning form, the form's operation, and the actual Server Action POST. Each operation has exactly one submit button. Activation posts `activate`, not `archive`, and its successful action redirect identifies `completed=activate`.

| Field                    | Before activation | After activation |
| ------------------------ | ----------------- | ---------------- |
| Status                   | draft             | active           |
| Program version          | 3                 | 4                |
| Catalog snapshot version | 4                 | 4                |
| Sets                     | 3                 | 3                |
| Repetitions              | 8–12              | 8–12             |
| Load and unit            | 16 kg             | 16 kg            |
| Rest                     | 120 seconds       | 120 seconds      |
| Target RIR               | 2                 | 2                |

These are browser-created records checked directly in PostgreSQL, with all selected prescription columns compared before/after and reloaded controls checked independently. The integration scenario also verifies four sealed revisions without editorial reviewer metadata or template provenance.

The same browser workflows reject an unconfirmed archive, then successfully activate and clear its error. They demonstrate an incomplete-plan validation error followed by correction and success, preserve unsaved text across activation, duplicate through keyboard Enter at a 390-pixel viewport, and archive the copy only after consent. SQL assertions verify the copy as draft/version 1, then archived/version 2, while the source remains active/version 4.

Coverage also includes submitted-intent tampering, pending-button disabling, default Enter behavior, stale versions, expired sessions, account switching, foreign UUID access, and ADMIN denial of another user's private program. Expiry manipulation is confined to disposable fixture sessions. Existing authorization, immutable-revision, publication-pointer, TRUNCATE-guard, catalog eligibility, MFA and biometric privacy regressions remain enabled.

## Quality gates

| Gate                                  | Final result                                                               |
| ------------------------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck`                   | PASS                                                                       |
| `npm run lint`                        | PASS, zero warnings                                                        |
| `npm run format:check`                | PASS                                                                       |
| `npm run test:run`                    | PASS, 157 tests / 13 files                                                 |
| `npm run test:integration`            | PASS, 254 tests / 10 files                                                 |
| `npm run build`                       | PASS                                                                       |
| Focused final AZ/EN browser workflows | PASS, 4 tests (forged markers and complete activation/save workflows)      |
| `npm run test:e2e`                    | PASS, 49 tests (16 foundation + 17 catalog/profile/security + 16 programs) |
| `npm run db:check`                    | PASS                                                                       |
| `git diff --check`                    | PASS                                                                       |

The initial E2E invocation was the unchanged `npm run test:e2e`, executing all three configured suites: 16 + 17 + 14 = 47 passing tests, with no failures or skipped tests. Its focused two-test AZ/EN report remains in ignored `.stage2-local/current-personal-actions.json` as historical evidence, not a report of this polish. Final polish focused checks passed all 11 action unit tests, the expanded ownership integration test, four AZ/EN browser tests, and the corrected catalog-management navigation test. The complete final `npm run test:e2e` rerun passed 49 tests: 16 foundation, 17 catalog/profile/security and 16 programs, with no failed or skipped tests. No tests, production rate limits or security checks were disabled. The existing authentication retry honors the limiter window.

The initial sandboxed unit run failed because Vitest workers could not read temporary compiled modules; its unsandboxed rerun passed all 157 tests. The initial sandboxed build failed with `EPERM` creating a `.next` output directory; the unsandboxed production build passed. During final polish, sandboxed focused integration access was denied with `EACCES` on localhost; the rerun outside the sandbox passed against the confirmed test cluster on port 55432. The first final build encountered `EBUSY` on a log held by the running workspace dev server. Temporarily stopping that server released the lock and the production build passed. All 157 unit tests, 254 integration tests, typecheck, zero-warning lint, formatting and schema checks passed again. No cache deletion or diagnostic suppression was used.

Earlier failures were retained as engineering evidence: sandbox-only Vitest temporary-file access failures (resolved by running outside the sandbox), browser locator/response-capture mistakes, a fixture SQL table-name mistake, a private-navigation/auth-switch race in a test, the unsaved-editor loss assertion, and the inherited sibling-key collision. The first resumed full personal run passed 12/14; the exact two tests then established the key collision and passed after its correction. HTTP 200 alone was never treated as mutation success.

Production dependency audit: zero vulnerabilities. The full pinned dependency audit reports five high-severity findings in the existing development ESLint chain (`braces`, `micromatch`, `fast-glob`, `@next/eslint-plugin-next`, `eslint-config-next`). No dependency upgrade or lockfile change is included in this focused hotfix.

## Changed-file inventory

- `src/features/programs/server/actions.ts`: fixed personal endpoints, allowlisted reasons and operation success redirects.
- `src/features/programs/server/service.ts`: precise personal activation reasons using existing eligibility rules.
- `src/features/programs/server/actions.test.ts`: endpoint identity, tampering, consent, session and safe-error regressions.
- `src/features/programs/ui/editor.tsx`: isolated forms/states, pending exclusion and keyboard behavior.
- `src/features/programs/ui/private-pages.tsx`: persisted success presentation and distinct editor/action state keys.
- `src/app/[locale]/my-programs/[id]/page.tsx`: operation-specific success marker passed to the page composition.
- `src/i18n/messages/az.json` and `src/i18n/messages/en.json`: matching safe personal feedback.
- `scripts/catalog-e2e-server.ts`: disposable published Goblet Squat fixture at catalog version 4.
- `tests/catalog-e2e/programs.spec.ts`: real dispatch, persistence, feedback, security and keyboard regressions.
- `tests/catalog-e2e/catalog.spec.ts`: navigate to a public document before sign-in in the existing management-denial test, avoiding an account-change reload race without weakening permission assertions.
- `tests/integration/programs.test.ts`: preserved exact-prescription regression and stronger reason assertions.
- This report.

Migrations 0000–0015, runtime grants, secrets, authentication implementation, biometric implementation and package lock are unchanged. Temporary observer utilities, diagnostic backups and raw test/audit reports remain ignored and outside the review diff.

## Completed original manual validation and final polish

The original user's program has completed manual QA: a real browser activation changed draft/version 3 to `Aktiv · Versiya 4`, and a browser reload confirmed persisted active/version 4. According to the available verification, PostgreSQL state and exercise prescriptions were preserved. This evidence is supplied by the completed manual-QA report; the final polish deliberately does not repeat the mutation or connect to protected development records. No original activation retest remains pending.

Focused final regressions cover forged `saved=1&completed=duplicate` markers in AZ and EN, real duplication's neutral feedback, and saving retained local edits immediately after activation without reloading in both locales. The integration ownership matrix now includes Activate and Archive for anonymous callers, foreign ordinary users, ADMIN and SUPERADMIN, and verifies that the owner's draft/version and revision count remain unchanged.

The first full final E2E run passed foundation 16/16 and catalog/profile/security 16/17, then stopped before the programs suite. The unchanged management-denial test aborted its navigation after signing in from a private document; an unchanged focused rerun reproduced the same `ERR_ABORTED`. The test now navigates to `/en` before sign-in, matching the existing personal-program test approach so the private boundary's account-change reload cannot race the next navigation. Authentication and permission assertions remain unchanged; no application behavior was altered. The corrected focused test and complete E2E rerun passed. The reproduced failure trace is retained in ignored `.stage2-local/final-polish-navigation-failure`.

Browser coverage remains Chromium. Cross-browser coverage and broader exactly-once guarantees are non-blocking follow-up work, not completed assurances. Duplicate requests can intentionally create multiple copies; UI pending exclusion is not a global idempotency guarantee. The exact historical browser/session state remains unavailable, and the historical Activate-to-Archive mismatch has not been conclusively reproduced. The development-dependency audit findings are outside this hotfix. Independent review verdict: **PASS WITH NOTES**, with no P0/P1/P2 findings. No commit, merge or push is authorized in this polish.
