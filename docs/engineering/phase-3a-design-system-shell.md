# Phase 3A — Obsidian Carbon Design System & Authentic Apple iOS Liquid Glass App Shell

## Scope & Branch Baseline

- **Branch:** `feature/phase3-design-system-ui`
- **Phase 3.0 Visual Direction Commit:** `ae76348f43c6c564bd781c31f2aec6a5844e0f1d` (`design(visuals): add Phase 3.0 Obsidian Carbon visual direction and studio assets`)
- **Phase 3A Delivery State:** Uncommitted working tree ready for independent review
- **Dependencies Added:** `framer-motion@15.0.2` (exact-pinned under isolated Node `v24.22.1`; `lucide-react@1.52.0` was already installed). Zero 3D/WebGL packages added in Phase 3A.
- **Unmodified Boundaries:** Server auth core (`src/app/api/auth/[...all]/route.ts`, `src/server/auth/*`), database schemas (`src/db/schema/`), migrations (`drizzle/`), `next.config.ts` (`Cache-Control: private, no-store, max-age=0`), and PostgreSQL databases remained untouched.

---

## 1. Obsidian Carbon + Kinetic Lime Tokens & Typography

### Semantic Token Architecture (`src/styles/tokens.css`, `src/styles/globals.css`)

- Single `--brand: #c8ff00` definition in `src/styles/tokens.css`, referenced by `--primary`, `--accent`, `--focus`, and `--ring` (verified programmatically in `src/components/app-shell/app-shell.test.ts`).
- Locked Obsidian Carbon matte surface hierarchy (`#090A0C` canvas -> `#121418` primary card surface -> `#191C22` raised inputs/secondary surfaces -> `#20242C` elevated overlay), 1px Swiss hairline dividers (`#21252E` decorative structural hairline, `#626A7A` interactive strong border — WCAG 2.2 SC 1.4.11 verified at `3.64:1` on `#090A0C`, `3.39:1` on `#121418`, and `3.14:1` on `#191C22`), Bone White primary ink (`#F3F4EF`), Cold Titanium muted copy (`#8A909B`), and AAA/AA semantic tones (`#4ADE80`, `#FBBF24`, `#F87171`, `#FCA5A5`).
- `color-scheme: dark` is applied at `:root` so native controls (`<select>`, `datetime-local`) match Obsidian Carbon.
- High-contrast `:focus-visible` (`2px solid var(--focus)`, `outline-offset: 4px`), `.tabular-nums`, and `@media (prefers-reduced-motion: reduce)` (`--motion-*: 0ms`) are preserved.

### Azerbaijani-Safe Google Fonts (`src/app/layout.tsx`)

Because the root `<html>` and `<body>` elements live in `src/app/layout.tsx` (while `src/app/[locale]/layout.tsx` provides only the minimal `NextIntlClientProvider`), `Space_Grotesk`, `Inter`, and `JetBrains_Mono` are self-hosted via `next/font/google` (`subsets: ["latin", "latin-ext"]`, `display: "swap"`) on `<html>`:

- Raw CSS variables `--font-space-grotesk`, `--font-inter`, and `--font-jetbrains-mono` are mapped in Tailwind v4 `@theme inline` to `--font-display`, `--font-sans`, and `--font-mono` (avoiding self-referential CSS variable cycles).
- `--font-display` places `var(--font-inter)` immediately after `var(--font-space-grotesk)` so Azerbaijani diacritics (`Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç`) render with balanced geometric stroke weight rather than falling back to OS system sans.
- `<body>` applies `bg-[var(--background)] font-sans text-[var(--foreground)] antialiased selection:bg-[var(--brand)] selection:text-[var(--primary-foreground)]`.

---

## 2. Matte-Graphite UI Primitives (`src/components/ui/`)

All content surfaces strictly prohibit glassmorphism and use matte `#121418` / `#191C22` surfaces, 1px hairlines, and `>= 44px` (`min-h-11`) interactive touch targets:

- `button.tsx`: Kinetic Lime `primary`/`default` (`#C8FF00` + `#090A0C`), matte `secondary`/`outline`, `ghost`, high-contrast `destructive` (`border-destructive/45 bg-destructive/10 text-destructive-text`), `link`, and `min-h-11` / `min-h-12` sizes.
- `card.tsx`: Solid matte `#121418` `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`.
- `input.tsx`, `textarea.tsx`, `select.tsx`, `label.tsx`: Solid `#191C22` wells with `#626A7A` borders, `#C8FF00` focus outlines, and `aria-invalid` destructive borders.
- `badge.tsx`: `neutral`, `brand`, `success`, `warning`, `destructive`, `mono-meta`.
- `alert.tsx`: Semantic `role="alert"` / `role="status"` banners with `aria-hidden="true"` `lucide-react` icons so exact accessible text assertions remain deterministic.
- `separator.tsx`, `skeleton.tsx` (`motion-reduce:animate-none`), `empty-state.tsx`.

---

## 3. Authentic Apple iOS Liquid Glass Unified App Shell (`src/components/app-shell/`)

Liquid Glass optical physics are strictly scoped to floating navigation chrome only (`.liquid-glass-capsule` and `.liquid-glass-droplet`):

1. **Optically Clear Crystal Core:** `rgba(16, 18, 22, 0.30)` + `backdrop-filter: blur(12px) saturate(185%) brightness(1.06)` (no milky frosted fog).
2. **Perimeter Optical Lensing (`liquid-glass-filter.tsx`):** Hidden inline SVG `<filter id="apex-liquid-glass-refract" colorInterpolationFilters="sRGB">` generates a procedural `160 × 40` radial pill-bezel `<feImage>` displacement map on mount where the inner `88%` of the capsule radius (`NEUTRAL_CENTER_RATIO = 0.88`) remains strictly neutral `rgb(128, 128, 128)` (zero typography distortion) and only the outer `12%` beveled perimeter refracts passing lines strictly on Desktop Chromium/Blink (`supportsBackdropSvgRefraction` -> `html[data-liquid-glass-refract="ready"]`). Safari/WebKit, Firefox/Gecko, and all iOS/iPadOS browsers remain on pure CSS `backdrop-filter: blur(12px) saturate(185%) brightness(1.06)`, and `@media (prefers-reduced-transparency: reduce)` switches both the capsule and mobile compact top bar to solid opaque surfaces (`#121418` + `1px solid #626A7A` for capsule, `#090A0C` for mobile top bar).
3. **Directional Specular Meniscus & Caustic Rim:** Layered top-left caustic highlight (`inset 0 1px 0.75px rgba(255,255,255,0.45)` + masked `::before` 1px gradient peaking at top-left and grazing bottom-right with subtle `#C8FF00` bounce), `0.5px` micro-bevel ring, and deep floating shadow.
4. **Concentric Active Droplet (`floating-nav.tsx`):**
   - **Desktop Top Floating Capsule (`md:` and up):** `APEXPRO v2` brand mark, primary routes (`Exercises`, `Programs`, `My Programs`, `Workouts`, `Profile`, plus `Editorial` on `/admin/*`) with critically damped spring `layoutId="apex-nav-droplet"` (`<MotionConfig reducedMotion="user">`, instant under reduced motion) and a `6px` `#C8FF00` precision micro-dot, plus `AZ / EN` locale toggle and public `Sign in` link.
   - **Mobile Compact Top Bar + Bottom Floating Thumb Dock (`< md`):** Fixed centered Liquid Glass capsule (`bottom: max(12px, env(safe-area-inset-bottom))`) with `min-h-12` (`48px`) tactile tap targets and `lucide-react` icons.
   - **Distraction-Free Cockpit Prop (`chrome="full" | "minimal"`):** Omits marketing navigation chrome and footer cleanly for Phase 3B `/my-workouts/[id]`.
   - **Boundary & Strict E2E Hygiene:** Zero client `<Link>` imports in `AppShell`/`FloatingNav`, zero private session data in floating chrome, zero `<button>` elements in global chrome, and `<header>`/`<footer>` outside `<main>`.

### Unified Feature Shells

All four legacy feature shells were unified as thin wrappers around `AppShell`:

- `src/features/exercises/ui/shell.tsx` (`CatalogShell`)
- `src/features/programs/ui/shell.tsx` (`ProgramShell`)
- `src/features/profile/ui/shell.tsx` (`ProfileShell` — preserves matte segmented sub-navigation tabs `Fitness profile`, `Measurement history`, and `Security` inside `<PrivateBoundary>` using `<PrivateLink>` with zero `<li>` elements)
- `src/features/workouts/ui/shell.tsx` (`WorkoutShell` — exposes `chrome?: "full" | "minimal"`)

---

## 4. Zero-Blank-Flash `PrivateBoundary` Skeleton (`src/components/private-boundary.tsx`)

- Outer `AppShell` header and footer remain visibly mounted outside `<PrivateBoundary>` on private routes so authenticated navigation never flashes blank.
- `<PrivateBoundary>` renders a non-sensitive Obsidian Carbon `aria-busy="true"` skeleton sibling (`data-private-skeleton`) strictly while private children are concealed and `/api/private-context` verification is in flight, hiding the skeleton synchronously on `204` reveal and showing it again on `conceal()`.
- Preserves 100% of fail-closed security invariants: initial `hidden` + `inert`, `data-private-content` + `data-private-boundary`, `data-private-invalidated` on `409`, `BroadcastChannel` cross-tab invalidation, capture-phase interaction blocking, and Phase 2 `isAuthRedirectPending()` coordination.
- Zero `role="status"`, zero `role="alert"`, zero `<li>`, and zero private payload inside the skeleton.

---

## 5. Auth & Profile Migration and Localization

- Reskinned `AuthShell` (strictly `<PrivateLink>` only, compact Liquid Glass top bar + solid matte `#121418` card) and all auth flows (`PasswordField`, `SignInForm`, `SignUpForm`, `VerifyEmailView`, `ResetPasswordForm`, `SecurityPanel`) onto `src/components/ui/` primitives while preserving 100% of Phase 2 validation, single-flight locks, mount-time `?token=` URL scrubbing, `MAX_TOTP_INPUT_LENGTH`, high-contrast white QR quiet-zone framing, and zero browser storage.
- Reskinned Profile overview, measurement history, measurement editor, and account security pages (`src/features/profile/ui/forms.tsx` and `src/app/[locale]/profile/**`) using matte graphite cards, `JetBrains Mono` `tabular-nums` figures and UTC timestamps, and Kinetic Lime primary CTAs.
- Added 100%-parity `AppShell` and `Visuals.*` (all 5 studio asset alt-text keys) messages to `src/i18n/messages/az.json` and `src/i18n/messages/en.json`.
- Scoped the three Profile sub-nav locators in `tests/catalog-e2e/account-transition.spec.ts` to `getByRole("navigation", { name: "Profile navigation" })` so adding the unified outer top `<nav>` does not shadow Profile's inner sub-navigation without weakening any security assertion.

---

## 6. Verification Results (Isolated Node `v24.22.1`)

All six verification gates passed with zero errors and zero warnings:

1. `npm run typecheck` — passed (`next typegen && tsc --noEmit`, `0` errors)
2. `npm run lint` — passed (`eslint . --max-warnings=0`, `0` errors, `0` warnings)
3. `npm run format:check` — passed (`All matched files use Prettier code style!`)
4. `npm run test:run` — passed (`32` test files, `406` tests passed, including `8` tests in `src/components/app-shell/app-shell.test.ts` and all `18` existing tests in `src/features/auth/ui/auth-forms.test.ts`)
5. `npm run build` — passed (`next build --webpack` compiled cleanly in `18.4s` with safe build-only env values on unused port `1`, `https://example.invalid`, `AUTH_IP_HEADER=x-real-ip`, `EMAIL_FROM=no-reply@example.invalid`; all routes generated cleanly)
6. `git diff --check` — passed (`0` whitespace or conflict-marker issues)
