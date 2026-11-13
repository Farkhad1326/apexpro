# Stage 6F3 — Focused Workout Editor

Date: 2026-11-13 (Asia/Baku). Scope: Stage S6-F3 implementation and final polish combined with S6-F2 (`docs/engineering/stage-6-start-resume-ui.md` remains intact as the historical F2 record).

## 1. Mission, Scope, and Architecture Invariants

Stage S6-F3 delivers the private owner-authorized workout execution route `/{locale}/my-workouts/[id]`, enables the F2 entry destination (`workoutDestinationReady = true`), and implements the focused single-exercise workout editor alongside read-only terminal session views (`COMPLETED` / `CANCELLED`).

Accepted Stage 6 architecture invariants preserved throughout F3:

- **Server authority & boundary strictness**: No browser-supplied `actor`, owner flag, snapshot, prescription, or authorization decision crosses server boundaries. All mutations use `issueWorkoutSaveTicket` + `savePersonalWorkoutExercise` with opaque HMAC-bound tickets, `renderContext` verification, and server-side session version checks.
- **Route-local in-memory drafts only**: Unsaved exercise drafts live strictly in React component/controller memory (`createWorkoutEditorController`). No `localStorage`, `sessionStorage`, IndexedDB, global domain provider, or offline queue is used. Reloading, switching locale, or leaving discards unsaved drafts (guarded by a dirty-only `beforeunload` prompt, suppressed when the private boundary is already invalidated).
- **No planned-to-actual prefilling**: `PENDING` sets initialize with empty actual observation inputs (`reps`, `load`, `assistance`, `durationSeconds`, `distanceMeters`), never prefilled from planned prescription guidance.
- **No Stage 2/F4–F6 premature expansion**: Lifecycle transitions (`Complete workout`, `Cancel workout`) render as disabled placeholder controls with localized explanatory text (`editor.lifecycleReserved`); workout deletion, history readers, and S6-G browser/database matrix remain deferred.
- **Isolated workspace & verification hygiene**: All work resides on branch `feature/s6f-start-resume-ui` in task worktree `C:/Users/Farhad/.codex/worktrees/s6f-start-resume-ui/apex-website` without touching `D:/Final-React/apex-website`, protected branches (`main`, `apexpro-v2`), or PostgreSQL databases (`55432` / `55433`).

## 2. All-State Owner-Authorized Read (`WorkoutView`)

To support both active editing (`IN_PROGRESS`) and read-only terminal inspection (`COMPLETED` / `CANCELLED`) on `/{locale}/my-workouts/[id]` without altering existing `IN_PROGRESS`-only contracts:

- **`WorkoutView` (`src/features/workouts/domain/contracts.ts`)**: Extends `WorkoutDetail` with `endedAt: string | null` and `skippedSetsAcknowledged: boolean`.
- **`workoutView` (`src/features/workouts/server/repository.ts`)**: Shares `readSessionProjection` with `workoutDetail`, returning the owner-scoped session projection across all states (`IN_PROGRESS`, `COMPLETED`, `CANCELLED`) when `setsInitialized` is true. `workoutDetail` strips `endedAt` and `skippedSetsAcknowledged` to preserve legacy callers unchanged.
- **`readWorkoutView` (`src/features/workouts/server/service.ts`)**: Owner-scoped, identity-locked (`ownedWorkout` + `admit`) all-state session read returning `NOT_FOUND` for missing, foreign, deleted, or uninitialized sessions without leaking ownership. Existing `readWorkout` remains unchanged and continues rejecting terminal sessions with `CONFLICT` / `terminalSession`.
- **`getWorkoutView` (`src/features/workouts/server/actions.ts`)**: Server Action wrapper validating `workoutReadInput` (`context`, `sessionId`), resolving `currentActor`, verifying `matchesRenderContext`, and delegating to `readWorkoutView`.

## 3. Private Route, Cache Headers, Destination Gate, and AC 39 Liveness

- **Route & SSR entry (`src/app/[locale]/my-workouts/[id]/page.tsx`, `src/features/workouts/ui/private-workout-page.tsx`, `src/features/workouts/ui/shell.tsx`)**:
  - `dynamic = "force-dynamic"` with `robots: { index: false, follow: false }`.
  - Validates `locale` and UUID `id`, authenticates via `currentActor`, binds `renderContext(actor)`, and reads `readWorkoutView`.
  - Wraps content in `WorkoutShell` -> `PrivateBoundary` (`key={context}`), rendering scoped localized unauthenticated/unavailable views with links back to `/{locale}/my-programs` when missing, foreign, or unauthenticated.
  - Passes only `Messages.Workouts` to `NextIntlClientProvider` and mounts `WorkoutWorkspace` with `key={`${context}:${result.data.id}`}`.
- **Private Cache-Control headers (`next.config.ts`)**: Enforces `Cache-Control: private, no-store, max-age=0` on `/:locale/my-programs/:id`, `/:locale/my-workouts`, and `/:locale/my-workouts/:path*`.
- **Destination activation (`src/features/workouts/domain/entry.ts`)**: Sets `workoutDestinationReady = true`, enabling F2's Start and Resume flows on `/{locale}/my-programs/[id]` to navigate via full document navigation (`workoutDocumentHref`) to `/{locale}/my-workouts/[id]`.
- **AC 39 resource-liveness revalidation (`src/features/workouts/ui/workout-editor.tsx`, `src/features/workouts/ui/editor-controller.ts`)**:
  - Subscribes to `pageshow`, `focus`, `resume`, `visibilitychange`, and a 250ms `authEpoch()` watcher.
  - `revalidate()` immediately conceals private workout content (`concealed: true`, `phase: "revalidating"`), verifies `authKey()` invariance across the async `getWorkoutView` round-trip, fails closed to `staleSession` on auth epoch mismatch, transitions to `unavailable` while discarding all in-memory drafts on `NOT_FOUND`, and reveals only when `canReveal()` permits.

## 4. Focused Single-Exercise Editor & Concurrency State Machine

- **Focused single-exercise presentation (`src/features/workouts/ui/workout-editor.tsx`, `src/features/workouts/ui/workout-presentation.ts`, `src/features/workouts/ui/workout-terminal-view.tsx`)**:
  - Desktop displays a left-side exercise progress/nav list (`hidden lg:block`) while keeping only the active exercise's `<fieldset>` inputs mounted in the DOM at any time; mobile and desktop both provide Previous/Next controls with minimum 44px (`min-h-11`) touch targets.
  - Dirty-navigation confirmation (`Stay on this exercise` / `Continue to selected exercise`) guards switching away from an exercise with unsaved changes while preserving drafts across exercises in memory.
  - Supports all 5 tracking modes (`reps`, `load_reps`, `assisted_reps`, `duration`, `distance_duration`), decimal `.` / `,` normalization up to 6 decimal places, explicit `0` reps/load/distance, `1–86400` duration seconds, and strict validation rejecting `PENDING` sets that contain entered metric values.
  - Terminal sessions (`COMPLETED`, `CANCELLED`) render `WorkoutTerminalView` (read-only, no `<form>` or `<input>`).
  - Shared `formatRecordedSetMetrics` in `workout-presentation.ts` drives both `WorkoutTerminalView` and `ConflictReviewBanner`.
- **Single-flight concurrency & uncertain save retry (`src/features/workouts/ui/editor-controller.ts`)**:
  - Synchronous `busy` lock prevents overlapping `save`, `retryPendingSave`, `reload`, and `revalidate` operations (queueing a follow-up `revalidate` if triggered while busy).
  - When `savePersonalWorkoutExercise` throws / loses its response after `issueWorkoutSaveTicket` succeeds, the controller enters `phase: "uncertain"` with `pendingRetry` holding the exact issued `ticket` and canonical serialized `sets`, allowing idempotent `Retry exact save` without minting a replacement ticket or `Reload latest workout`.
- **`staleVersion` conflict resolution & `pendingRetry` reconciliation**:
  - When `save` or `retryPendingSave` receives `staleVersion` or `revalidate()` / `reload()` observes `versionChanged` while the active exercise draft is dirty, `applyServerView` refreshes the server view, preserves all in-memory drafts, clears `pendingRetry: null` (preventing simultaneous conflict + uncertain banners and ensuring **Keep my draft** unlocks inputs and **Save exercise** against the new version), and enters `phase: "conflict"`.
  - `ConflictReviewBanner` renders every populated server observation field (`status`, `reps`, `load` + `loadUnit`, `assistance` + `loadUnit`, `durationSeconds`, `distanceMeters`) using the same localized formatting conventions as `WorkoutTerminalView`, offering **Keep my draft** or **Discard draft and use server values**.

## 5. Combined S6-F2 + S6-F3 File Manifest

| Path                                                          | Stage   | Role                                                                                              |
| ------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `next.config.ts`                                              | F2 + F3 | `private, no-store, max-age=0` headers for `my-programs/:id`, `my-workouts`, `my-workouts/:path*` |
| `src/app/[locale]/my-workouts/[id]/page.tsx`                  | F3      | Dynamic private workout route (`robots: noindex, nofollow`)                                       |
| `src/features/programs/ui/editor.tsx`                         | F2      | Dirty state notification, unload coordination, pending lock integration                           |
| `src/features/programs/ui/personal-workout-workspace.tsx`     | F2      | Local coordination between `ProgramEditor` and `ProgramWorkoutEntry`                              |
| `src/features/programs/ui/personal-workout-workspace.test.ts` | F2 + F3 | Coordinated AZ/EN entry + editor tests (including enabled destination state)                      |
| `src/features/programs/ui/private-pages.tsx`                  | F2      | Owned saved program workout entry composition                                                     |
| `src/features/workouts/domain/contracts.ts`                   | F3      | `WorkoutView` contract (`endedAt`, `skippedSetsAcknowledged`)                                     |
| `src/features/workouts/domain/entry.ts`                       | F2 + F3 | Eligibility presentation, `workoutDestinationReady = true`, `workoutDocumentHref`                 |
| `src/features/workouts/server/actions.ts`                     | F3      | `getWorkoutView` owner-authorized Server Action                                                   |
| `src/features/workouts/server/actions.test.ts`                | F3      | Action-layer dispatch & auth guard coverage including `getWorkoutView`                            |
| `src/features/workouts/server/repository.ts`                  | F3      | `readSessionProjection` + `workoutView` preserving `workoutDetail`                                |
| `src/features/workouts/server/service.ts`                     | F3      | `readWorkoutView` preserving `readWorkout`                                                        |
| `src/features/workouts/server/read-view.test.ts`              | F3      | Service-layer unit tests for `readWorkoutView` and `readWorkout` preservation                     |
| `src/features/workouts/ui/editor-controller.ts`               | F3      | Route-local in-memory editor state machine, validation, concurrency, retry, conflict, AC 39       |
| `src/features/workouts/ui/editor-controller.test.ts`          | F3      | Unit tests for tracking modes, single-flight, retry, conflict/pendingRetry clearing, AC 39        |
| `src/features/workouts/ui/entry-controller.ts`                | F2      | Start/Resume request serialization, safe error mapping, reconciliation                            |
| `src/features/workouts/ui/entry-controller.test.ts`           | F2      | 29 unit tests for F2 Start/Resume flows                                                           |
| `src/features/workouts/ui/private-workout-page.tsx`           | F3      | Server component handling auth, UUID check, `readWorkoutView`, `WorkoutShell`                     |
| `src/features/workouts/ui/program-workout-entry.tsx`          | F2      | Localized Start/Resume entry island                                                               |
| `src/features/workouts/ui/program-workout-entry.test.ts`      | F2 + F3 | SSR component-contract tests for Start/Resume UI                                                  |
| `src/features/workouts/ui/shell.tsx`                          | F3      | `WorkoutShell` wrapping `PrivateBoundary` and localized navigation                                |
| `src/features/workouts/ui/workout-editor.tsx`                 | F3      | `WorkoutWorkspace`, `SetFieldset`, `PrescriptionSummary`, `ConflictReviewBanner`                  |
| `src/features/workouts/ui/workout-editor.test.ts`             | F3      | SSR/route/header/conflict-summary tests across AZ and EN                                          |
| `src/features/workouts/ui/workout-presentation.ts`            | F3      | Localization, progress counters, shared `formatRecordedSetMetrics`                                |
| `src/features/workouts/ui/workout-terminal-view.tsx`          | F3      | Read-only terminal view for `COMPLETED` and `CANCELLED` sessions                                  |
| `src/i18n/messages/az.json`                                   | F2 + F3 | Complete Azerbaijani `Workouts` copy (exact parity with `en.json`)                                |
| `src/i18n/messages/en.json`                                   | F2 + F3 | Complete English `Workouts` copy (exact parity with `az.json`)                                    |
| `docs/engineering/stage-6-start-resume-ui.md`                 | F2      | Historical F2 engineering record                                                                  |
| `docs/engineering/stage-6-focused-workout-editor.md`          | F3      | This F3 handoff document                                                                          |

## 6. Verification Results and Caveats

All gates below were executed in `C:/Users/Farhad/.codex/worktrees/s6f-start-resume-ui/apex-website` using isolated Node `24.22.1` (`C:/Users/Farhad/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe`) with dummy build-time environment variables (`PUBLIC_SITE_URL=https://example.invalid`, PostgreSQL port `1`).

| Gate                   | Exit | Notes                                                                        |
| ---------------------- | ---- | ---------------------------------------------------------------------------- |
| `npm run typecheck`    | 0    | `next typegen && tsc --noEmit` after final edit and production build         |
| `npm run lint`         | 0    | `eslint . --max-warnings=0`                                                  |
| `npm run format:check` | 0    | `prettier --check .`                                                         |
| `npm run test:run`     | 0    | 24 Vitest files, 285 tests passing (all unit + SSR component-contract tests) |
| `npm run build`        | 0    | Production webpack build (`/[locale]/my-workouts/[id]` dynamic)              |
| `git diff --check`     | 0    | Zero whitespace or conflict-marker issues                                    |

### Explicit Caveats & Remaining Scope

- **No PostgreSQL integration or browser E2E run here**: `npm run test:integration` and `npm run test:e2e` were not executed in this task; live database transactions, real `Cache-Control` response headers on the wire, keyboard/focus transitions, and browser BFCache/`visibilitychange` behavior require E2E + PostgreSQL verification in S6-G.
- **Deferred stages**: Stages S6-F4 through S6-F6 (workout completion/cancellation lifecycle UI, deletion, workout history) and Stage S6-G (full integration and E2E matrix) remain to be implemented.
