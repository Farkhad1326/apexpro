# Stage 6F4 + 6F5 — Lifecycle Transitions, Terminal Delete, Owner-Only History & Timezone Formatting

Date: 2026-12-12 (Asia/Baku). Scope: Stages S6-F4 (Complete / Cancel / Delete UI) and S6-F5 (Owner-Only Workout History, Hydration-Safe Timezone Display & Header Hygiene) on branch `feature/s6f-start-resume-ui` (base commit `50a6c553743ee32fbde3045b7576f6b19c90b57e`).

## 1. Mission, Scope, and Preserved Invariants

Stages S6-F4 and S6-F5 complete the private workout lifecycle UI and owner-only workout history route (`/{locale}/my-workouts`) without introducing database schema changes, migrations, or browser-storage persistence:

- **Zero schema or migration changes**: Reuses existing tables (`workout_session`, `workout_session_set`, `program_revision`, `program_day`) and existing indexes (`workout_owner_history_idx (owner_id, started_at DESC, id DESC)` and `workout_one_unfinished`).
- **Server-authoritative two-step tickets**: All Complete, Cancel, and Delete mutations reuse the S6-E Server Actions (`issueWorkoutCompleteTicket` / `completePersonalWorkout`, `issueWorkoutCancelTicket` / `cancelPersonalWorkout`, `issueWorkoutDeleteTicket` / `deletePersonalWorkout`) with HMAC-bound opaque tickets, `renderContext` verification, and identity-locked transactions.
- **No browser storage or URL cursor leaks**: Zero usage of `localStorage`, `sessionStorage`, `IndexedDB`, or URL query parameters for private drafts, lifecycle tickets, or history pagination cursors.
- **Strict TypeScript & zero warnings**: `@/*` path aliases only, zero `any`, zero `@ts-ignore`/`@ts-expect-error`, `exactOptionalPropertyTypes: true`, `noUncheckedIndexedAccess: true`, `--max-warnings=0`.

## 2. Stage S6-F4 — Complete / Cancel / Delete UI

### 2.1 Reusable Accessible Confirmation Dialog (`src/features/workouts/ui/lifecycle-dialog.tsx`)

- `AlertDialogPanel` renders `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby` with `min-h-11` interactive targets.
- Moves focus into the dialog on open and on step transitions (`focusKey`), traps `Tab` / `Shift+Tab` across enabled focusable descendants, blocks `Escape` and backdrop dismissal while `busy`, and restores focus to the triggering control on close.

### 2.2 Readiness & Shared AC 39 Liveness Helpers (`src/features/workouts/ui/workout-presentation.ts`)

- `workoutCompletionReadiness(workout)` counts `completedCount`, `skippedCount`, `pendingCount`, and `totalCount` strictly from persisted `WorkoutView` sets (explicit `0` reps, load, or distance on `COMPLETED` sets remains a valid completed observation).
- Shared `PrivateBoundary` DOM helpers (`privateBoundaryLivenessKey`, `privateBoundaryAuthKey`, `privateBoundaryCanReveal`, `isPrivateBoundaryInvalidated`, `subscribePrivateLiveness`) enforce identical AC 39 behavior (`pageshow`, `focus`, `resume`, `visibilitychange`, and 250ms `authEpoch()` watcher) across the active editor, terminal view, and history view.

### 2.3 Active Editor Complete & Cancel Flows (`editor-controller.ts`, `workout-editor.tsx`)

- Replaces the disabled F4 placeholders with enabled **Complete workout** and **Cancel workout** triggers sharing the synchronous single-flight `busy` lock with Save, Reload, and Revalidate.
- **Dirty-draft protection on Complete**: Never silently saves other exercises. When any exercise has unsaved in-memory edits (`dirtyEntryIds`), the dialog lists dirty exercises and forces an explicit choice between **Return to editor** or **Discard unsaved drafts and continue** (`discardAllDrafts()`).
- **Completion readiness gates**: Locally blocks confirmation when `pendingCount > 0` (`unresolvedSets`) or `completedCount === 0` (`noCompletedSets`). When `skippedCount > 0`, displays the exact skipped count and requires an unchecked-by-default acknowledgement checkbox (`skippedSetsAcknowledged === true`).
- **Cancel disclosure**: Explicitly discloses that only previously saved observations are preserved, any unsaved in-memory drafts (showing exact dirty count) will be permanently discarded, and cancelled sessions cannot be reopened (`confirmed: true`).
- **Uncertain response recovery & reconciliation**: When `completePersonalWorkout` or `cancelPersonalWorkout` throws or returns `DEPENDENCY_UNAVAILABLE` after ticket issuance, stores exact `PendingLifecycleRetry` (`ticket`, `operation`, `skippedSetsAcknowledged`/`confirmed`, `sessionVersion`) in memory for explicit **Retry exact action** or **Check latest status** (`getWorkoutView`) without minting a replacement ticket. On `staleVersion` or focus `revalidate()` detecting `versionChanged`, drafts are preserved, latest `WorkoutView` is loaded, and stale `pendingLifecycleRetry` is unconditionally cleared.
- **Post-transition handoff**: Confirmed Complete/Cancel clears all drafts (detaching `beforeunload` and editor AC 39 listeners), reconciles via `getWorkoutView` (safe `mustReconcile` fallback if refresh fails), and transitions immediately into `WorkoutTerminalView`.

### 2.4 Terminal Delete & AC 39 Liveness (`terminal-controller.ts`, `workout-terminal-view.tsx`, `private-workout-page.tsx`)

- `createWorkoutTerminalController` is shared across both SSR-opened terminal sessions (`PrivateWorkoutPage`) and editor-transitioned terminal sessions (`WorkoutWorkspace`).
- Strictly restricts Delete to owned terminal sessions (`COMPLETED` / `CANCELLED`), refusing `IN_PROGRESS` sessions (`canDeleteWorkout` + server `activeSession` mapping).
- Uses `AlertDialogPanel` with irreversible deletion warning under a single-flight `busy` lock and `PendingDeleteRetry` support for uncertain post-ticket responses.
- On `{ deleted: true }`, immediately sets `workout: null` in state/DOM and renders a localized `role="status"` deleted confirmation panel linking to `/{locale}/my-workouts` and `/{locale}/my-programs`.
- Enforces full AC 39 liveness on `WorkoutTerminalView` (`concealed: true` during checks, fail-closed `staleSession` on auth epoch mismatch, immediate clearance to unavailable view on cross-tab `NOT_FOUND`).

## 3. Stage S6-F5 — Owner-Only History, Timezone Formatting & Header Hygiene

### 3.1 Backend History Read & Microsecond Keyset Cursor

- **Contracts (`src/features/workouts/domain/contracts.ts`)**:
  - `WORKOUT_HISTORY_PAGE_SIZE = 20`, `workoutHistoryInput` (strict `context` + optional base64url `cursor`, no unbounded client limit).
  - `ActiveWorkoutSummary`, `WorkoutHistoryItem`, `WorkoutHistoryPage`.
  - Pure `encodeWorkoutHistoryCursor` / `decodeWorkoutHistoryCursor` preserving exact 6-digit UTC microsecond strings (`YYYY-MM-DDTHH:MM:SS.UUUUUUZ`) and UUIDs with canonical round-trip and calendar-date validation.
- **Repository (`src/features/workouts/server/repository.ts`)**:
  - `workoutHistory(tx, owner, cursor, limit)` scopes strictly by `owner_id` and `sets_initialized = true`, projects UTC microseconds via `to_char(ws.started_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`, compares tuples in PostgreSQL `(ws.started_at, ws.id) < ($startedAtUs::timestamptz, $id::uuid)`, orders by `(ws.started_at DESC, ws.id DESC)` using `workout_owner_history_idx`, fetches `limit + 1`, and aggregates set counts via `LEFT JOIN LATERAL` (zero N+1 queries).
  - `activeWorkoutSummary(tx, owner)` returns the owner's active unfinished workout summary in the same transaction using `workout_one_unfinished`.
- **Service, Action & Security Logging (`service.ts`, `actions.ts`, `src/server/logging/security.ts`)**:
  - Added `"history"` to `workouts.*` security log operations.
  - `readWorkoutHistory` runs inside `owned()` (`lockIdentity`, `currentAtDatabaseTime`, `matchesRenderContext`, `admit`, structured `logSecurity`), exposed via `getWorkoutHistory` through `execute(...)`.

### 3.2 Private History Route, Controller, Timezone Display & Navigation

- **Route (`src/app/[locale]/my-workouts/page.tsx`, `src/features/workouts/ui/private-history-page.tsx`)**: `dynamic = "force-dynamic"`, `robots: { index: false, follow: false }`, `<WorkoutShell>` + `<PrivateBoundary>`, scoped `{ Workouts: messages.Workouts }`, explicit `timeZone="Asia/Baku"`.
- **Controller & UI (`history-controller.ts`, `workout-history.tsx`)**: Route-local in-memory `cursorStack` forward/back pagination, synchronous single-flight `busy` lock, AC 39 liveness revalidation with automatic fallback to page 0 if a deeper page becomes empty after cross-tab deletion, active unfinished workout Resume banner, chronological history list with icon + text state badges, and empty state linking to `/my-programs`.
- **Hydration-safe timezone display (`workout-timestamp.tsx`)**: `<WorkoutTimestamp>` uses `useSyncExternalStore` with an ICU-independent deterministic UTC fallback (`YYYY-MM-DD HH:mm UTC`) and `suppressHydrationWarning` prior to mount, upgrading post-mount to the user's browser `Intl.DateTimeFormat` local timezone with timezone indicator, applied in both `WorkoutHistory` and `WorkoutTerminalView`.
- **Navigation & `Cache-Control` hygiene**:
  - Added `<PrivateLink href="/my-workouts">` to `WorkoutShell`, `ProgramShell`, and `ProfileShell`, plus full-document `/my-workouts` links in `WorkoutTerminalView`.
  - Updated `next.config.ts` so `Cache-Control: private, no-store, max-age=0` also covers `/:locale/my-programs` and `/:locale/admin/:path*`.

## 4. Uncommitted S6-F4 + S6-F5 File Manifest

### Modified Files

- `next.config.ts`
- `src/features/profile/ui/shell.tsx`
- `src/features/programs/ui/personal-workout-workspace.test.ts`
- `src/features/programs/ui/shell.tsx`
- `src/features/workouts/domain/contracts.ts`
- `src/features/workouts/server/actions.test.ts`
- `src/features/workouts/server/actions.ts`
- `src/features/workouts/server/repository.ts`
- `src/features/workouts/server/service.ts`
- `src/features/workouts/ui/editor-controller.test.ts`
- `src/features/workouts/ui/editor-controller.ts`
- `src/features/workouts/ui/private-workout-page.tsx`
- `src/features/workouts/ui/program-workout-entry.test.ts`
- `src/features/workouts/ui/shell.tsx`
- `src/features/workouts/ui/workout-editor.test.ts`
- `src/features/workouts/ui/workout-editor.tsx`
- `src/features/workouts/ui/workout-presentation.ts`
- `src/features/workouts/ui/workout-terminal-view.tsx`
- `src/i18n/messages/az.json`
- `src/i18n/messages/en.json`
- `src/server/logging/security.ts`

### New Files

- `docs/engineering/stage-6-lifecycle-and-history-ui.md`
- `src/app/[locale]/my-workouts/page.tsx`
- `src/features/workouts/server/read-history.test.ts`
- `src/features/workouts/ui/history-controller.test.ts`
- `src/features/workouts/ui/history-controller.ts`
- `src/features/workouts/ui/lifecycle-dialog.tsx`
- `src/features/workouts/ui/private-history-page.tsx`
- `src/features/workouts/ui/terminal-controller.test.ts`
- `src/features/workouts/ui/terminal-controller.ts`
- `src/features/workouts/ui/workout-history.test.ts`
- `src/features/workouts/ui/workout-history.tsx`
- `src/features/workouts/ui/workout-timestamp.tsx`
- `tests/integration/workout-history-and-view.test.ts`

## 5. Offline Verification Results (Isolated Node `24.22.1`)

All 6 offline gates passed with zero errors and zero warnings (re-verified after adding `tests/integration/workout-history-and-view.test.ts` for `typecheck`, `lint`, `format:check`, `test:run`, and `git diff --check`):

| Gate             | Command                                                                                                   | Result                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck        | `npm run typecheck`                                                                                       | Pass (`next typegen && tsc --noEmit`, exit `0`)                                                                                                       |
| Lint             | `npm run lint`                                                                                            | Pass (`eslint . --max-warnings=0`, 0 errors, 0 warnings)                                                                                              |
| Format           | `npm run format:check`                                                                                    | Pass (all matched files match Prettier style)                                                                                                         |
| Unit & SSR Tests | `npm run test:run`                                                                                        | Pass (`28` test files, `323` tests passed, `0` failed, `0` `ENVIRONMENT_FALLBACK` stderr warnings)                                                    |
| Production Build | `npm run build` (dummy build env, unused port `1`, `https://example.invalid`, `AUTH_IP_HEADER=x-real-ip`) | Pass (compiled cleanly prior to adding test-only integration suite; `/[locale]/my-workouts` and `/[locale]/my-workouts/[id]` built as dynamic routes) |
| Diff Hygiene     | `git diff --check`                                                                                        | Pass (exit `0`, zero whitespace/conflict issues)                                                                                                      |

## 6. Stage 6 PostgreSQL Integration Test Coverage (`tests/integration/workout-history-and-view.test.ts`)

Added a real PostgreSQL 17 integration test suite targeting disposable child databases provisioned via `integrityFixture()` / `historicalMigrations(16)` + `migrate(..., "./drizzle")` (strictly respecting `0017_workout_integrity.sql` triggers without disabling guards):

1. **`readWorkoutView` — All-state owner-authorized read & legacy boundary**:
   - Verifies `IN_PROGRESS`, `COMPLETED` (with `skippedSetsAcknowledged: true`), and `CANCELLED` owned sessions return exact `endedAt`, `skippedSetsAcknowledged`, frozen v1 `title`/`dayName`/`dayNameAz`/`exercises[].names` even after the underlying personal program is edited and reactivated as v2, and exact 6-decimal / explicit-zero recorded set metrics (`reps: 0`, `load: "123.456789"`, `load: "0"`, `assistance: "0.000001"`, `distanceMeters: "0"`).
   - Verifies legacy `readWorkout` continues rejecting `COMPLETED` and `CANCELLED` sessions with `CONFLICT` / `terminalSession`.
2. **`readWorkoutView` — Uniform `NOT_FOUND` isolation**:
   - Verifies uniform `{ ok: false, error: { code: "NOT_FOUND" } }` (zero ownership leakage) for nonexistent UUIDs, another `USER`, `ADMIN`/`SUPERADMIN` staff cross-owner reads, deleted sessions, and in-transaction `sets_initialized = false` rows under active `0017` triggers (plus `UNAUTHENTICATED` / `staleContext` checks).
3. **`readWorkoutHistory` — Isolation, `LEFT JOIN LATERAL` set counts, `activeWorkout` lifecycle & deletion**:
   - Verifies strict `actor.userId` scoping (excludes other users and blocks `ADMIN`/`SUPERADMIN` cross-owner reads), accurate `completedSetsCount`/`skippedSetsCount`/`pendingSetsCount`/`totalSetsCount` across `IN_PROGRESS`, `COMPLETED` (with skipped sets), and `CANCELLED` sessions, `activeWorkout` clearing immediately after complete/cancel, and immediate history removal after `deleteWorkout`.
4. **`readWorkoutHistory` — Cursor validation & index verification**:
   - Verifies malformed, tampered, non-canonical, invalid-calendar-date, 3-digit millisecond, extra-property, and invalid-UUID cursors fail cleanly with `VALIDATION_FAILED`, and asserts `workout_owner_history_idx` exists in `pg_indexes` on `workout_session` with `(owner_id, started_at DESC, id DESC)`.
5. **`readWorkoutHistory` — >20-session pagination & microsecond/UUID keyset precision**:
   - Seeds 25 valid initialized sessions (plus a competing owner's boundary session) under `0016` and upgrades cleanly through `0017` triggers, placing a same-millisecond cluster (`.123457Z`, `.123456Z`, two identical `.123455Z` rows differing only by UUID, `.123454Z`) directly across the `WORKOUT_HISTORY_PAGE_SIZE = 20` page 1 -> page 2 boundary.
   - Asserts Page 1 returns 20 items + exact microsecond `nextCursor`, Page 2 returns the remaining 5 items + `nextCursor: null` with zero duplicates/omissions/cross-owner leakage, and a direct cursor probe between the two identical-microsecond `.123455Z` rows resumes cleanly at the lower UUID row.
6. **Committed `sets_initialized = false` service-level exclusion**:
   - On a pre-`0017` (`historicalMigrations(16)`) disposable database with a committed `sets_initialized = false` row, verifies `readWorkoutView` returns uniform `NOT_FOUND` and `readWorkoutHistory` excludes the uninitialized row from both `items` and `activeWorkout`.

### Live PostgreSQL Execution Status (2026-12-13, Asia/Baku)

- **Not executed yet — isolated test PostgreSQL on `127.0.0.1:55432` was unreachable**:
  - Read-only TCP probe to `127.0.0.1:55432` returned `UNREACHABLE`.
  - `DATABASE_TEST_URL` was unset, `docker` was not on `PATH` in the current shell, and `.stage2-local/data` does not exist in `D:\Final-React\apex-website-s6f`.
  - Per guardrails, development PostgreSQL on port `55433` and `D:\Final-React\apex-website` were NOT touched.
- **To run immediately once the isolated test cluster on `127.0.0.1:55432` is started**:
  ```powershell
  docker compose -f compose.test.yml up -d --wait
  ```
  Then with isolated Node `24.22.1`:
  ```powershell
  $env:PATH = "D:\Tools\node-v24.22.1-win-x64;$env:PATH"; $env:DATABASE_TEST_URL = "postgresql://apexpro_test:local-test-only@127.0.0.1:55432/apexpro_test"; npx vitest run --config vitest.integration.config.ts tests/integration/workout-history-and-view.test.ts
  ```

## 7. Deferred / Remaining Scope (S6-F6 / S6-G)

Not executed in this session:

- Live PostgreSQL execution of `tests/integration/workout-history-and-view.test.ts`, `tests/integration/workout*.test.ts`, and `npm run test:integration` against `127.0.0.1:55432` (blocked until the isolated `55432` test PostgreSQL instance is started).
- Playwright browser end-to-end tests (`npm run test:e2e`), including cross-tab AC 39 revalidation, focus-trap keyboard navigation, and client-side timezone hydration upgrade in a real browser.
