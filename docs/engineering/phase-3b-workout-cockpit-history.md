# Phase 3B-2 — Obsidian Carbon Workout Cockpit & Workout History

## Scope & Branch Baseline

- **Branch:** `feature/phase3-design-system-ui`
- **Phase 3B-1 Commit (Part 0):** `0a192f90f060838aeca51a6da173827fa7aa287c` (`feat(ui): implement Phase 3B-1 spatial WebGL home, catalog, and programs UI`, `32` files committed cleanly)
- **Phase 3B-2 Delivery State:** Audit-hardened and verified across all 6 gates for clean commit on `feature/phase3-design-system-ui`
- **Dependencies Added:** Zero (`package.json` and `package-lock.json` untouched)
- **Unmodified Boundaries:** `D:\Final-React\apex-website`, protected branches (`main`, `apexpro-v2`, `stage6/workout-sessions`, `feature/s6f-start-resume-ui`, `feature/phase2-auth-ui`), database schemas (`src/db/schema/`), migrations (`drizzle/`), server auth core (`src/app/api/auth/*`, `src/server/auth/*`), `next.config.ts`, `src/styles/tokens.css`, `src/styles/globals.css`, and PostgreSQL databases (ports `55433` and `55432`) remained untouched.

---

## 1. Distraction-Free Cockpit Chrome (`shell.tsx`, `private-workout-page.tsx`, `private-history-page.tsx`)

- **`WorkoutShell` (`src/features/workouts/ui/shell.tsx`):**
  - Preserves `chrome = "full"` (`maxWidth="6xl"`, `activeNav="my-workouts"`) for `/my-workouts` (History), terminal workout views (`COMPLETED` / `CANCELLED`), and unauthenticated / not-found / error views so unified Liquid Glass navigation remains seamlessly available.
  - Supports `chrome = "minimal"` (`maxWidth="7xl"`) for active `IN_PROGRESS` sessions on `/my-workouts/[id]`, removing marketing navigation chrome and footer clutter while keeping the `#main-content` skip link, `<PrivateBoundary>` fail-closed concealment, and mobile bottom safe-area clearance (`pb-[max(2rem,env(safe-area-inset-bottom))]`).
- **`PrivateWorkoutPage` & `PrivateHistoryPage`:**
  - Selects `chrome="minimal"` strictly when `result.ok && result.data.state === "IN_PROGRESS"`; all other states render with `chrome="full"`.
  - Upgrades unauthenticated, unavailable, and dependency fallback views onto solid matte `#121418` `Card` + `Alert` (`role="alert"`) + `min-h-11` `<PrivateLink>` actions.
  - Zero private workout data (title, exercise names, loads, reps, progress) renders outside `<PrivateBoundary>`.

---

## 2. Flagship Obsidian Carbon Active Workout Cockpit (`workout-editor.tsx`, `lifecycle-dialog.tsx`)

Aligned with `docs/design/mockup-workout-cockpit.png` and `docs/design/phase-3-visual-direction.md` using strictly solid matte surfaces (`#090A0C` / `#121418` / `#191C22` / `#20242C`) and `1px` structural hairlines with **zero glassmorphism** (`backdrop-blur` / `liquid-glass` strictly prohibited):

1. **Top `3px` Kinetic Lime Progress Bar & Desktop-Sticky Telemetry Header:**
   - Full-width `sticky top-0 z-40 h-[3px]` progress bar (`bg-primary`, `role="progressbar"`, `aria-valuenow`, honoring `prefers-reduced-motion: reduce` via `duration-(--motion-standard)`) driven purely by persisted session set resolution (`computeCockpitProgress`).
   - Matte `#121418` header pinned on desktop (`lg:sticky lg:top-[3px] z-30`) while scrolling naturally on mobile (`375px`) so small viewports keep full vertical room for sets and keyboard input. Includes `min-h-12` full-document `<a href="/{locale}/my-workouts">` back button, session title + live `IN_PROGRESS` `<Badge variant="brand">` (Kinetic Lime micro-dot + localized text, never color alone), real `JetBrains Mono tabular-nums` counters for **Sets Logged** (`XX / YY`) and **Logged Volume** (`hasKg`/`hasLb` unit-faithful telemetry, so explicit-zero `lb` sets display `0 lb` rather than `0 kg`), live `role="status"` persistence/draft indicators, and `min-h-12` `Cancel workout` (`destructive`) + `Complete workout` (`primary` `#C8FF00` / `#090A0C`) triggers.
2. **Two-Column Desktop Queue / Stacked Mobile Switcher:**
   - **Desktop (`lg:`):** Sticky left `Session Queue` rail (`~304px`, `lg:top-48` to clear wrapped Azerbaijani titles and dual-unit volume readouts at `1024px`) listing every exercise with zero-padded mono index (`01`, `02`), tracking mode label, localized title, `tabular-nums` set ratio, `#C8FF00` left accent indicator + `Active` badge on the active exercise, `#4ADE80` completion check icon when resolved, `#FBBF24` unsaved badge when dirty, plus a bottom **Completion Summary** card with progress bar and in-memory draft notice.
   - **Mobile (`< lg`):** Compact horizontal scrollable exercise switcher pills (`min-h-11`) above the workbench for immediate one-thumb switching, using an `aria-hidden="true"` dot paired with `<span className="sr-only">` for unsaved state.
3. **48px Gym-Ready Set Ergonomics (`SetFieldset` & `NumericStepperField`):**
   - Preserves Stage 6's frozen set-ordinal and atomic per-exercise save contract (`savePersonalWorkoutExercise`, single active exercise DOM mounting, planned prescription displayed strictly as guidance chips and never prefilled into inputs).
   - Matte `#191C22` (`bg-surface-raised`) `<fieldset>` set rows with `#C8FF00` highlight border on the current unresolved set, `#4ADE80` border on saved completed sets, and `#FBBF24` badge/border on unsaved modifications.
   - Large `min-h-12` `JetBrains Mono tabular-nums` inputs flanked by `48px × 48px` (`min-h-12 min-w-12`) `−` / `+` tactile steppers with localized `aria-label`s (`load` / `assistance` `±2.5`, `reps` `±1`, `duration` `±5s`, `distance` `±50m`) backed by pure micro-integer `stepNumericInputValue` arithmetic (zero float drift, `,` and `.` support, strict `[min, max]` clamping).
   - High-contrast matte `<Alert role="alert">` banners for conflict review (`ConflictReviewBanner`), dirty navigation confirmation, uncertain save/lifecycle retries, and server validation errors.
4. **Elevated Matte `AlertDialogPanel` (`lifecycle-dialog.tsx`):**
   - Solid `#20242C` (`bg-surface-overlay`) elevated modal with `#626A7A` (`border-border-strong`) boundary, dark `bg-black/75` scrim (zero glassmorphism), `min-h-12` dialog buttons, and 100% preserved `role="alertdialog"`, `aria-modal="true"`, `Tab`/`Shift+Tab` focus trap, busy-guarded `Escape` close, single-flight confirmation lock, and exact per-trigger focus restoration.

---

## 3. Terminal Workout Summary & Workout History (`workout-terminal-view.tsx`, `workout-history.tsx`)

- **`WorkoutTerminalView` (`COMPLETED` / `CANCELLED`):**
  - Read-only Obsidian Carbon post-session dossier on matte `#121418` cards: semantic `<Badge>` (`Completed` `#4ADE80` + `CheckCircle2` or `Cancelled` `#FCA5A5` + `Ban`), deterministic `<WorkoutTimestamp>` formatting inside `font-mono tabular-nums` wrappers, 4-tile summary strip (Completed sets, Skipped sets, Exercises, and real Logged Volume / Recorded sets), structured exercise cards with tabular set rows, matte `<Alert>` recovery banners, elevated `AlertDialogPanel` delete confirmation, and full-document `min-h-11` navigation links to `/my-workouts` and `/my-programs`.
- **`WorkoutHistory` (`/my-workouts`):**
  - Prominent Kinetic Lime accented **Resume Active Session** banner card (`border-l-4 border-l-primary`, `min-h-12` primary CTA) when `state.activeWorkout` exists.
  - Clean in-memory status filter strip (`All`, `Completed`, `Cancelled`, plus `In progress` when present) using `min-h-11` `aria-pressed` buttons with `tabular-nums` counts, strictly preserving Stage 6 in-memory cursor pagination with zero URL query mutation and zero browser storage.
  - Architectural `1px` hairline `#121418` session cards with semantic icon + text badges, `tabular-nums` timestamps and sets summaries, full-document `min-h-11` Open / Resume links, matte `<EmptyState>` with `/my-programs` CTA, and accessible `min-h-11` pagination controls.

---

## 4. Stage 6 Security, AC 39 & Testing Guarantees

- **Zero Regressions to Stage 6 Persistence & AC 39:** `createWorkoutEditorController`, `createWorkoutTerminalController`, `createWorkoutHistoryController`, server actions (`src/features/workouts/server/actions.ts`), and `subscribePrivateLiveness` (`pageshow`, `focus`, `resume`, `visibilitychange`, 250ms `authEpoch` watcher) remain 100% intact.
- **Static & SSR Regression Tests (`workout-editor.test.ts`, `workout-history.test.ts`):**
  - Added AZ & EN SSR tests (`timeZone="Asia/Baku"`) covering minimal cockpit chrome, `3px` progress bar, `48px` stepper ergonomics, real computed volume, terminal dossier tiles, active resume banner, filter strip, and `EmptyState`.
  - Added real `WorkoutShell` minimal-mode test proving `<PrivateBoundary>` concealment and absence of `liquid-glass-capsule`.
  - Added pure helper tests for `computeCockpitProgress`, `computeWorkoutVolume`, and `stepNumericInputValue`.
  - Added full directory static scan across `src/features/workouts/` and `src/app/[locale]/my-workouts/` enforcing zero `localStorage`/`sessionStorage`/`indexedDB`, zero `next/link` / `@/i18n/navigation` client links, and zero `backdrop-blur` / `liquid-glass` glassmorphism.
- **AZ & EN Localization Parity (`az.json`, `en.json`):** Added `30` synchronized leaf keys per locale with authentic Azerbaijani diacritics (`Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç`).

### Independent Audit Hardening

1. **Unit-faithful zero-load volume telemetry (`workout-presentation.ts`, `workout-editor.tsx`, `workout-terminal-view.tsx`):** Added explicit `hasKg` and `hasLb` flags to `WorkoutVolume` so explicit-zero `lb` sets render `0 lb` instead of `0 kg`.
2. **Single-source-of-truth per-set dirtiness (`editor-controller.ts`, `workout-editor.tsx`):** Exported `isSetDraftDirty(tracking, draft, baseline)` using the exact tracking-aware, status-aware, `comparableField`-normalized rules delegated to by `isExerciseDraftDirty`, removed the divergent UI helper, and matched per-set baselines by `setOrdinal` (`Map<number, DraftSet>`).
3. **Responsive stickiness & `1024px` clearance (`workout-editor.tsx`):** Kept the `3px` progress bar `sticky top-0 z-40` across all viewports, restricted `<header data-slot="cockpit-header">` stickiness to `lg:sticky lg:top-[3px] z-30` with compact desktop spacing, and set Session Queue `<aside>` offset to `lg:top-48`.
4. **Accessible mobile unsaved indicator (`workout-editor.tsx`):** Replaced `aria-label` on a generic `<span>` dot with `<span aria-hidden="true" ... />` + `<span className="sr-only">`.
5. **Localization & ordinal cleanup (`az.json`, `en.json`, `workout-terminal-view.tsx`, `workout-editor.tsx`):** Removed unused `Workouts.editor.completedBadge` in both locales and eliminated redundant double ordinal prefixes beside `Set N` / numbered exercise headings.

---

## 5. Verification Gates (Isolated Node `v24.22.1`)

All six verification gates passed with zero errors and zero warnings:

1. `npm run typecheck` — passed (`next typegen && tsc --noEmit`, `0` errors)
2. `npm run lint` — passed (`eslint . --max-warnings=0`, `0` errors, `0` warnings)
3. `npm run format:check` — passed (`All matched files use Prettier code style!`)
4. `npm run test:run` — passed (`34` test files, `427` tests passed)
5. `npm run build` — passed (`next build --webpack` compiled cleanly with safe build-only dummy env values on unused port `1`, `https://example.invalid`, `AUTH_IP_HEADER=x-real-ip`, `EMAIL_FROM=no-reply@example.invalid`)
6. `git diff --check` — passed (`0` whitespace or conflict-marker issues)
