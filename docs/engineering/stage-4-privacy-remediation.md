# Stage 4 account-transition and privacy remediation

Review date: 2026-10-08 (Asia/Baku). This report supersedes the privacy/cache conclusions of `stage-4-completion.md`. All changes remain uncommitted for human review.

## Starting state and original evidence

Verified branch `feature/profile-biometrics`, HEAD `b2496889f880b5459ef457e295c2b07f356fc57b`, with the supplied uncommitted Stage 4 implementation. No commit, merge, push, reset, rebase or branch switch was performed. Tests use the existing isolated test cluster on port 55432 and disposable `apexpro_test_<uuid>` child databases. Neither `apexpro_dev` nor production was connected to or migrated by this work.

| Finding                     | Root cause and original evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P1 stale forms              | Actions resolved the current Actor but did not compare it with the form's originating session. Equal profile versions could cross accounts. Two production-build baseline tests passed their vulnerability assertions: after switching shared cookies from A to B, A's open profile saved `sessionMinutes=137` into B and A's open new-measurement form inserted `123.456 kg` into B. Fresh B routes displayed those persisted values. This was incorrect attribution, not a foreign-row SQL authorization bypass. |
| P1 restored private content | Dynamic rendering/no-store did not invalidate Next's in-memory history. A second baseline test created A's `98.765 kg` observation, followed a client link to profile, switched shared cookies to B in another tab, and observed A's measurement through Back. The installed Next.js 16.4 docs and `app-router.js` also show state restoration on popstate/pageshow; refresh preserves unaffected client state.                                                                                                    |
| P2 fractional seconds       | The UTC validator required exactly three fractional digits. Chromium normalizes `.100`/`.120` to `.1`/`.12`. The corrected real-browser tests exercise those normalized values on creation and unchanged correction; the original regex rejects them by inspection.                                                                                                                                                                                                                                                |
| P3 metadata                 | 0009 constrained observation time but allowed infinite metadata and creation after update. The upgrade regression applies unchanged 0000–0009, successfully inserts infinite creation/update metadata directly, and proves 0010 rejects the invalid existing row transactionally.                                                                                                                                                                                                                                  |

Baseline reproduction ran against the pre-remediation production build, real Better Auth, TLS, PostgreSQL and one browser context per scenario. Both P1 findings were reproduced. The temporary baseline spec was retained only as an ignored local diagnostic under `.stage2-local/remediation`; the maintained suite asserts corrected behavior.

## Server-side consistency guard

`src/server/auth/render-context.ts` computes a domain-separated HMAC-SHA256 over the trusted Actor's account and session identifiers, using the existing server-only authentication secret. Only the opaque digest is serialized. Neither identifier, the signing secret, raw session token nor credentials are exposed by this guard.

Pages use the same resolved Actor for the private read and originating proof. The proof is bound to the actual form action. At submission, actions independently resolve the current trusted Actor and compare the proof with a fixed-length, timing-safe check **before invoking any mutation service**. A missing Actor, malformed/tampered proof, different account, or different session returns `STALE_SESSION`. Reauthentication as the same account invalidates old forms; a newly rendered form works normally. Proofs have no separate expiry: the live session and existing session expiry/revocation checks govern validity.

The digest is only a consistency check. It never authenticates a request, selects an owner or grants a permission. Existing service transactions still lock identity and re-resolve the session before owner-scoped reads/writes. Owner SQL predicates, record/version checks, staff restrictions and optimistic concurrency remain in place. Guarded actions cover profile creation/update, measurement creation/correction/deletion, and catalog staff creation/edit/validation/publication/archive so the other existing form mutations cannot be silently attributed to a replacement session either.

AZ and EN include the understandable error: “Your account or session changed. Reload this page before making changes.”

## Private navigation and account transitions

This deliberately avoids a global auth provider or changing the authentication model:

1. Private profile and staff shells use `PrivateBoundary`. Its server-rendered subtree starts `hidden` and `inert`. The browser reveals it only after a no-store POST to `/api/private-context` verifies its proof against the current Actor. The endpoint returns only status (204 match, 409 mismatch, 503 unavailable), never account or biometric data.
2. A mismatch conceals the subtree and performs a full document reload. This discards that document's Next router cache and React drafts. The boundary is also keyed by the originating context: if a new server payload changes sessions, React remounts the entire private subtree rather than retaining uncontrolled draft values under a new proof, even when profile versions are equal. Private navigation uses locale-aware ordinary anchors (`PrivateLink`), avoiding client-router history reuse for these routes. The public Exercise Catalog continues using its existing Next links and rendering behavior.
3. Pagehide, hidden visibility and freeze events conceal/inert the subtree synchronously. Pageshow (including persisted restoration), visible/resume and focus events recheck context before revealing it. Private popstate forces a document reload when the route or auth epoch changes; hash-only validation/skip navigation retains native focus behavior. Path/search changes also revalidate the boundary. Effect cleanup conceals cached/unmounted private subtrees.
4. `authFetch` is the small reusable entry point for future legitimate authentication UI. It emits same-document and BroadcastChannel invalidation signals around requests. The development-only QA console uses it but remains unavailable in production. Signals contain no account data.
5. The auth HTTP route rotates a random, non-sensitive `apexpro-auth-change` cookie on successful POSTs or cookie-setting responses. This also covers direct fetch callers that do not yet use the wrapper. Private tabs check it every 250 ms, and capture click/submit/keydown to block interaction and validate if it changed. The cookie is never an authentication input. No localStorage/sessionStorage is used.
6. Context requests fail closed. Sequence tracking discards stale responses; a single in-flight request prevents slow networks from being starved by the invalidation poll. A changed cookie during validation cannot reveal the old response. Focus/reload retries after network failures.

Future private pages should obtain their proof from the same Actor used for their data, use the boundary and private links, and verify proof plus current Actor in their form actions. Future authentication UI should use the wrapper. An API that changes authentication outside the existing auth route must also participate in invalidation.

## Timestamp and database changes

The validator now accepts one, two or three fractional digits. It keeps explicit UTC, the existing 1900 lower bound, no future observations, valid calendar checks and precision policies. No rounding or local-time conversion is introduced: `.1Z` is the same instant as `.100Z`.

The metadata regression also exposed PostgreSQL historical local offsets containing seconds (for example, an early-1900s timestamp) that JavaScript cannot parse through the default Drizzle timestamp decoder. Database connections now request UTC, preserving the advertised backdate range and stable decoding without changing stored instants.

Generated additive migration `0010_chilly_wallow.sql`, snapshot `0010_snapshot.json` and the appended journal entry introduce:

```sql
CHECK (isfinite(created_at) AND isfinite(updated_at) AND created_at <= updated_at)
```

The existing finite/bounded `observed_at <= updated_at` constraint remains. Observation time is not required to be after creation; legitimate backdated observations remain supported. Application observation writes use PostgreSQL `statement_timestamp()` for insertion creation time and `clock_timestamp()` for update time, avoiding independent application/database clocks and retaining database sub-millisecond precision. Defaults still use the same transaction timestamp and satisfy the constraint.

Committed migrations 0000–0008 and uncommitted 0009 were preserved. An additive migration is safe for both fresh installations and databases where 0009 was already applied. It does not silently rewrite existing data. If invalid metadata exists, application of 0010 fails transactionally and requires explicit operator review; the upgrade test verifies the row and migration count remain unchanged, then explicitly repairs only its disposable fixture and successfully applies/reapplies the chain. No trigger or revision-history system was introduced.

## Maintained regression coverage

`tests/catalog-e2e/account-transition.spec.ts` uses real browser fetch authentication in a single shared-cookie context and direct SQL snapshots of its disposable database:

- Captures actual rendered action requests and replays them with the new live cookies to exercise server rejection independently of client-side concealment. Only the capture transport is fulfilled with a harmless validation response; all replays run the real actions, Actor resolution and PostgreSQL operations. No auth/database behavior is mocked.
- Rejects stale profile creation and update (including matching versions), new measurement, correction and deletion; compares complete profile/equipment/observation snapshots after every rejected replay.
- Rejects sign-out, same-account new-session and proof-tampering replays. Checks the returned action error rather than merely finding a translation key in the response. A current, untampered request successfully persists a normal edit.
- Exercises native Back and Forward after A→B, sign-out then Back, real Chromium tab freeze/resume, direct private denial, same-user reauthentication, and public catalog access. Assertions inspect actual private values. It also dispatches a persisted pageshow event to cover that handler when Chromium elects not to retain a no-store document in BFCache.
- Creates and corrects `.100`, `.120` and `.123` observations without changing the control's value, then verifies exact stored UTC instants, canonical decimals and incremented versions. Native control assignment is used because Playwright's `fill` itself rejects Chromium's normalized fractional representation.

Unit tests add fractional acceptance/instant-preservation and invalid fractional input cases. PostgreSQL tests add nonfinite/reversed metadata rejection, valid defaults/backdates/corrections, and the 0009→0010 upgrade regression. The complete preexisting identity, owner/staff isolation, revocation-under-lock, concurrency, conversion, AZ/EN, catalog and production-QA-exclusion suites are retained.

## Verification results

All required gates completed successfully. Only executed local results are claimed; no remote CI, deployment or production migration is implied.

| Gate                                                | Final observed result                                                                                                                 |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                            | PASS; Node 24.12.0 / npm 11.6.2, pinned lockfile unchanged                                                                            |
| `npm run typecheck`                                 | PASS, sequentially after build                                                                                                        |
| `npm run lint`                                      | PASS, zero warnings                                                                                                                   |
| `npm run format:check`                              | PASS                                                                                                                                  |
| `npm run test:run`                                  | PASS, 127 tests in 11 files                                                                                                           |
| `npm run db:check`                                  | PASS                                                                                                                                  |
| `npm run db:generate`                               | PASS, no further schema changes                                                                                                       |
| Fresh full migration chain and applied-0009 upgrade | PASS in disposable PostgreSQL; repeated migration execution, safe invalid-row rejection and subsequent explicit fixture repair tested |
| `npm run test:integration`                          | PASS, 149 tests in 5 files                                                                                                            |
| `npm run build`                                     | PASS, final lifecycle, fragment-navigation, context-remount and UTC connection changes included                                       |
| `npm run test:e2e`                                  | PASS, 33 tests: 16 foundation + 17 real PostgreSQL/authenticated catalog/profile/privacy tests                                        |
| `npm audit --omit=dev`                              | PASS, zero production vulnerabilities                                                                                                 |
| `git diff --check`                                  | PASS                                                                                                                                  |

Intermediate runs are not final acceptance: sandbox npm/Vitest restrictions required host execution; a concurrent build/typegen run raced on generated files and was rerun sequentially; focused tests caught and resolved the historical-offset decoder issue, native datetime fill behavior and the test's initially incomplete proof tampering. The first full browser run also exposed an auth-fetch test navigation race and shared-ingress rate-limit exhaustion. The auth test now uses its public tab, and the added suite waits out the actual production rate-limit window before handing off to older suites. The existing accessibility regression caught overbroad popstate handling reloading hash-only validation links; the boundary now distinguishes fragment navigation from route/auth changes. No auth limits or test assertions were weakened.

## Privacy and operational limits

- This controls normal application rendering/navigation and interaction. It cannot erase arbitrary browser memory, developer-tool captures, screenshots, OS/tab thumbnails, downloads, previously delivered HTML/RSC bytes or malicious same-origin scripts/extensions.
- Cross-tab delivery and background timers depend on browser scheduling. A caller bypassing the wrapper is detected by the non-sensitive cookie and interaction/lifecycle checks; it does not provide synchronous erasure across independent browser processes. Frozen/background pages are concealed on supported lifecycle events and revalidate on resume. No universal screenshot-erasure or zero-time cross-process guarantee is claimed.
- Private pages intentionally require JavaScript and an available context endpoint to reveal content. On failure they remain concealed; focus or reload retries. Unsaved drafts are discarded on a changed context. Public catalog no-JavaScript behavior is preserved.
- Browser execution is Chromium on this host. Native history and real freeze/resume are tested; the persisted-pageshow handler is explicitly exercised, but this is not a claim that every engine always uses BFCache identically.
- The digest reveals session equality if someone already has access to two delivered pages; it is not an authentication credential and is not persisted in browser storage.
- No deployment or persistent migration has been performed. Operators must review/apply 0009 and 0010 through the existing migration process, resolving any invalid existing metadata deliberately. Existing full-tree development dependency advisories remain; the production-only audit is clean.

## Remediation file inventory

New reusable code: `src/server/auth/render-context.ts`, `src/lib/auth-transition.ts`, `src/components/private-boundary.tsx`, `src/components/private-link.tsx`, `src/app/api/private-context/route.ts`.

Changed integration points: `src/app/api/auth/[...all]/route.ts`, `src/components/qa-access.tsx`, `src/app/[locale]/admin/exercises/page.tsx`, `src/app/[locale]/admin/exercises/[id]/page.tsx`, `src/features/exercises/server/actions.ts`, `src/features/exercises/ui/editor.tsx`, `src/features/exercises/ui/shell.tsx`, `src/db/client.ts`.

Amended uncommitted Stage 4 files: the three profile page files, `src/features/profile/ui/shell.tsx`, `src/features/profile/ui/forms.tsx`, `src/features/profile/server/actions.ts`, `src/features/profile/server/repository.ts`, `src/features/profile/domain/form-state.ts`, `src/features/profile/domain/contracts.ts`, `src/features/profile/domain/contracts.test.ts`, `src/db/schema/profile.ts`, `src/i18n/messages/az.json`, `src/i18n/messages/en.json`, `tests/integration/profile.test.ts`.

New verification/migration/report files: `tests/catalog-e2e/account-transition.spec.ts`, `tests/integration/profile-upgrade.test.ts`, `drizzle/0010_chilly_wallow.sql`, `drizzle/meta/0010_snapshot.json`, this report. Appended `drizzle/meta/_journal.json`. All other preexisting Stage 1–4 work was preserved; no Stage 5 features were added.

## Final state and verdict

**PASS WITH NOTES.** Both reproduced P1 risks are corrected in the tested workflows. Stale A form payloads cannot write into B, tampered proofs fail, and native history/frozen-tab restoration does not display A's measurements under B or after sign-out. Same-session edits, same-account reauthentication, fractional timestamps and the complete existing regression suite pass. Notes are the browser scheduling/memory limits, Chromium coverage, private-page JavaScript requirement, existing development-only dependency advisories, and pending operator review/application of migrations described above.

Final Git state: branch `feature/profile-biometrics`; HEAD `b2496889f880b5459ef457e295c2b07f356fc57b`; 15 modified tracked files and 27 untracked files, all unstaged. These counts include the preexisting uncommitted Stage 4 work. Package manifest/lockfile and committed migrations 0000–0008 are unchanged; uncommitted 0009 was preserved. The historical completion report now links to this remediation report. No commits, merges, pushes, branch changes, persistent database changes or Stage 5 work were performed. Work stops here for human review.
