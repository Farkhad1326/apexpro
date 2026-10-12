# Stage 5 editorial save / MFA / conflict investigation

Original investigation branch: `codex/editorial-save-mfa-conflict`, based on `apexpro-v2` at `8cc0e08b706f04e6c436407688b93419ad1fa161`. The investigation and validation below preceded commit/merge and subsequent operator QA.

## Evidence chronology and integration handoff (2026-10-12)

The draft/version 1 observations below are historical snapshots, not the current development program state. The operator subsequently reported successful editorial updates V1 → V2 → V3, readiness validation, publication as V4, public AZ/EN library/detail browsing, adoption as an independent personal draft V1, and saving independent adopted edits as V2. These are operator-reported functional QA results; this integration handoff did not query or mutate persistent development records and does not certify scientific or professional language review.

An independent read-only integration review found both P2 fixes resolved: temporary PrivateBoundary concealment retains the dirty-editor unload warning, and Validate/Publish/Archive offer separate in-place MFA renewal without automatic mutation replay. It identified this document's stale current-state/resume wording as a P3 documentation issue. The update here preserves the original findings and uncertainty while superseding those operational instructions. Post-merge gate results must be recorded separately from the historical validation below.

## Historical read-only persistent record evidence

Inspected `127.0.0.1:55433/apexpro_dev` through the restricted runtime role with verified TLS, using explicit `BEGIN READ ONLY` transactions. No development DML, migration, replacement program, publication, MFA reset or authentication-record change was performed.

- Program: `b9b38bd8-962f-4656-ad83-416842c54795`.
- Stable slug: `apexpro-beginner-goblet-squat-qa`.
- Status/head: draft, version 1.
- Only revision: `99ca3e5c-c824-4008-99dd-1dc0d2fe1261`, sealed, version 1.
- Program and revision created at `2026-10-12T15:31:23.339Z` (19:31:23 Baku); program updated time is unchanged.
- Original title, description, hypertrophy objective, both AZ/EN editorial translations and provenance are present.
- One persisted day: `fbc87086-9176-4adc-95af-0aba930f8708`, position 0, name `Yeni gün`, empty AZ name.
- No planned exercises and no template publication.
- Exactly one editorial program was present: no duplicate or partial editorial programs and no later revisions.
- Canonical Goblet Squat exists, published, version 4, ID `aa1847dd-f4f5-47de-aa7e-bc6732c03f4c`. Publishing a catalog exercise does not add it to a program revision.

The day is persisted data, not an automatically initialized editor placeholder. `emptyPlan()` starts with zero days; only Add day creates a local default label. The revision represents the first saved content. Legs A / Ayaqlar A and the later exercise prescription are not present in any saved revision. There is no evidence that the original slug or bilingual editorial record was deleted.

## Code trace and conclusions

`PrivateProgramPage` treats the dynamic segment `new` as creation. It binds `target=null`; existing UUID routes bind the returned record ID and current version. Both use `submitProgram` / `saveProgram`; there is no separate update action with a different serialization format. Updates lock the scoped record, compare its version, hydrate the plan and append a sealed revision. A successful save redirects explicitly to the saved UUID route, never to `new`.

The original CONFLICT paths in `saveProgram` are a mismatched bound version, archived record, or the `authorized` transaction exception mapper. That mapper turns PostgreSQL `23505`, `40001`, `40P01` and `55P03` into CONFLICT. On `/new`, there is no existing target/version to mismatch or archive. Resubmitting the persisted public slug attempts a new insert, hits `training_program_slug_unique` (`23505`), and returns the same generic conflict message. This is the strongest explanation for the reported `/new` conflict. There is no captured historical request or server SQL error proving its exact original branch; do not describe it as a confirmed historical stale-version conflict.

MFA freshness is enforced at 15 minutes by `requirePermission` and is rechecked against authoritative identity inside the service transaction. Expiry returns FORBIDDEN, not CONFLICT. Render-context proofs bind user and session IDs, not MFA timestamps or program versions. Same-session TOTP renewal can preserve a mounted editor; changed or invalid sessions remain rejected. `PrivateBoundary` intentionally conceals and reloads private content on a session-context change, discarding in-memory drafts. `PrivateLink` uses document navigation, which also discards local edits.

No editor/MFA redirect to `/new` exists in the inspected code. The manual QA console does not carry an editor return route or automatically return after TOTP. Reloading `/new` returns to creation; reauthentication in another document does not recover an unsaved editor. The reported navigation sequence cannot be reconstructed from the database. The unchanged head cannot distinguish edits never submitted from rejected submissions or subsequent local-state loss.

Confirmed form bug: the slug was uncontrolled (`defaultValue`). React's form action schedules a form reset even when the action resolves to a returned application error. The controlled plan fields survive that reset, while a new form's slug returns to its empty default. This explains apparent slug loss in the browser without persisted slug deletion.

## Narrow correction

- Control the slug in component state, including dirty tracking, so rejected submissions retain it.
- Return a specific duplicate-slug reason for ordinary duplicate creation attempts. Keep the unique constraint and generic transaction conflict handling for concurrent races.
- Return an explicit expired-MFA reason only for an authenticated actor with the editorial permission; mutation authority still requires the authoritative service checks.
- Verify TOTP through the existing authentication endpoint inside the editorial editor. Retain in-memory fields and the bound ID/version; require an explicit Save draft retry after successful verification. No automatic mutation replay.
- An MFA-gated editor/list page can renew MFA and reload its current URL. An existing UUID editor with denied access no longer uses the Create program heading.
- Warn before leaving/reloading a dirty editor. No browser-storage persistence, domain provider or authentication bypass was introduced.
- Add AZ/EN authenticated production-build browser regressions for repeated creation/update saves, persisted slug/day/Goblet prescription, stale-version and duplicate-slug field retention, invalid and expired MFA, same-session renewal without automatic saving, and renewal after reload at the exact saved editor URL.

A confirmed manual reload, document navigation or account/session change can still discard unsaved local fields. This correction prevents avoidable resets and provides an in-place MFA path; it does not fabricate recovery for the original missing edits or preserve private drafts across account changes.

## Historical operator resume (superseded; do not repeat completed QA)

Open `http://localhost:3000/az/admin/programs/b9b38bd8-962f-4656-ad83-416842c54795` (or the same UUID under `/en`). Do not use `/new` or re-enter the persisted bilingual metadata. Renew MFA on that editor if prompted. Edit the saved day and add the published Goblet Squat prescription, choose Save draft, and verify the revision increases before reload or publication. These instructions are for the operator; this investigation did not execute them against development records.

## Historical validation before the final P2 corrections

The implementing agent recorded these gates for that earlier snapshot; these counts are not the final integration gate results:

- `npm ci`: pinned dependencies installed; package lock unchanged.
- `npm run typecheck`.
- `npm run lint`: zero warnings.
- `npm run format:check`.
- `npm run test:run`: 13 files, 160 tests.
- `npm run build`: final production build passed.
- `npm run test:integration`: 10 files, 254 tests, disposable child databases.
- `npm run test:e2e` after the final build: 16 foundation + 17 catalog/profile + 20 program tests, all 53 passed. The program suite includes the four new AZ/EN editorial regressions and the dirty-reload warning assertion.
- `git diff --check`.

Existing-draft updates produced versions 2 and 3 in both locales, with persisted Legs A / Ayaqlar A and the published Goblet Squat prescription. Stale submissions retained all ten bilingual fields, description, provenance, slug, day and prescription, without replacing the winning revision. Duplicate creation retained its entered slug/title and left exactly one matching program. Expired or invalid MFA could not create a revision; same-session renewal retained edits and required an explicit Save draft retry. Renewal after reload returned to the same UUID URL and its saved content. No update-path persistence defect was reproduced.

Initial attempts encountered sandbox temporary-file isolation, a stopped test cluster, an English search term on the AZ catalog and deliberately rapid fixture MFA requests hitting the real rate limit. Those were resolved without relaxing application security: the final tests honor the server retry window, invalid TOTP is asserted as HTTP 401, and the complete required gate exited successfully. An earlier partial E2E run was interrupted to rebuild the final editorial-only navigation guard; the full gate above ran afterward.

A read-only development check at the end of that investigation reconfirmed the same original ID, slug, draft version 1, unchanged update timestamp, one revision, one day, zero exercises and exactly one editorial program. That check preceded the subsequent operator publication/adoption QA described above. The temporary investigation scripts were removed. At that historical checkpoint changes were uncommitted on the feature branch; no commit or merge had been performed.
