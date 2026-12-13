# Phase 3B-1 — Spatial Obsidian GLSL Homepage, Exercise Catalog & Programs Overhaul

## Scope & Branch Baseline

- **Branch:** `feature/phase3-design-system-ui`
- **Phase 3A Commit (Part 0):** `309878ffe04329d009c0f43511e57d6f5ba32717` (`feat(ui): implement Phase 3A Obsidian Carbon design system and Liquid Glass App Shell`, `42` files committed cleanly)
- **Phase 3B-1 Delivery State:** Uncommitted working tree ready for independent review
- **Dependencies Added:** Zero (`package.json` and `package-lock.json` untouched in Phase 3B-1; native WebGL2/WebGL1 GLSL implementation without Three.js/R3F)
- **Unmodified Boundaries:** `src/features/workouts/*` (reserved for Phase 3B-2), database schemas (`src/db/schema/`), migrations (`drizzle/`), server auth core (`src/app/api/auth/*`, `src/server/auth/*`), `next.config.ts`, `D:\Final-React\apex-website`, protected branches, and PostgreSQL databases remained untouched.

---

## 1. Native WebGL2 / WebGL1 GLSL Kinetic Field Shader

- **`src/features/home/ui/kinetic-field-math.ts` & `src/features/home/ui/kinetic-field-canvas.tsx`**:
  - Zero-dependency native **WebGL2** shader renderer with automatic **WebGL1** fallback (`GLSL ES 1.00` without derivative extension dependencies, guarded with `#ifdef GL_FRAGMENT_PRECISION_HIGH` / `precision mediump float;` fallback for mobile GPUs).
  - Renders a subtle architectural Obsidian Carbon (`#090A0C`) 3D-projected procedural topographic elevation plane with analytic finite-difference `~1px` dark titanium isolines (`#1C2029`), a single luminous Kinetic Lime (`#C8FF00`) focal ridge isoline, calm `uTime` drift, smoothly damped pointer-reactive magnetic ripple (`uMouse`), and scroll-driven phase/tilt progression (`uScroll`).
  - **GPU & Lifecycle Hygiene:**
    - `clampDevicePixelRatio` clamps framebuffer DPR strictly to `[1, 2]`.
    - `IntersectionObserver` + `document.visibilitychange` completely stop `requestAnimationFrame` when off-screen or hidden (`0%` off-screen GPU).
    - `prefers-reduced-motion: reduce` bypasses WebGL context initialization and animation loops completely, rendering the static WebP studio backdrop cleanly (and tears down WebGL if toggled live).
    - `webglcontextlost` (`event.preventDefault()`) swaps seamlessly to the static backdrop; `webglcontextrestored` recompiles and resumes cleanly.
    - Deterministic cleanup unbinds active WebGL state (`bindBuffer(ARRAY_BUFFER, null)`, `useProgram(null)`), deletes buffers, shaders, and program (`deleteBuffer`, `deleteShader`, `deleteProgram`), and disconnects all observers/listeners on unmount.
- **`src/features/home/ui/kinetic-field-stage.tsx`**:
  - Next.js 16 compliant `"use client"` stage that immediately paints `VISUAL_ASSETS.studioBackdrop` (`/visuals/studio-backdrop.webp`) during SSR (zero CLS) and lazily loads `KineticFieldCanvas` via `next/dynamic(..., { ssr: false })`.
  - Includes `HeroHardwareParallax` for subtle damped pointer depth on `VISUAL_ASSETS.heroBarbellPlates`, always listening to live `prefers-reduced-motion` changes (`reduce` ↔ `no-preference`) to attach/detach pointer listeners dynamically and reset transforms cleanly.

---

## 2. Flagship Spatial Obsidian Homepage & Telemetry Playground

- **`src/app/[locale]/(marketing)/page.tsx`**:
  - Remains **100% public & DB-free** (no `headers()`, no `optionalPublicActor()`, no cookie reads, no private session data, no browser storage).
  - Wrapped in `<AppShell locale={locale} path="/" activeNav="home" fullBleed>` (with optional `activeNav` and `fullBleed` props added backwards-compatibly to `AppShell` and `FloatingNav`; when `fullBleed` is active with `chrome="full"`, bottom thumb-dock clearance lives solely on `<footer>` to avoid double mobile padding below Act 3).
  - **Act 1 — Glass-Free Spatial Obsidian Hero:** Full-viewport atmospheric stage (`min-h-[calc(100svh-5rem)]`) pairing `KineticFieldStage` with `Space Grotesk` + `Inter` display typography (`clamp(3.25rem, 8vw, 6.5rem)` `APEXPRO` `<h1>`, localized eyebrow & subhead), `VISUAL_ASSETS.heroBarbellPlates` via `next/image` (`preload`), primary Kinetic Lime `<PrivateLink href="/sign-in">` CTA, and matte `<a href="/{locale}/exercises">` CTA (`min-h-11`).
  - **Act 2 — Architectural 1px Hairline Bento Grid & Live Telemetry Playground (`bento-grid.tsx`, `telemetry-preview.tsx`):**
    - Solid matte `#121418` Bento tiles (`01 / Strength`, `02 / Conditioning`, `03 / Biometrics`) referencing `VISUAL_ASSETS` with pointer-tracked CSS custom-property edge glint (`color-mix(in srgb, var(--brand) 38%, transparent)` in `globals.css`, disabled under reduced motion; zero glassmorphism).
    - Ephemeral interactive `TelemetryPreview` tile (zero auth, zero browser storage) with `min-h-11` (`44px+`) `−`/`+` steppers for Load (`±${TELEMETRY_LIMITS.loadStepKg} kg`) and Reps (`${TELEMETRY_LIMITS.minReps}–${TELEMETRY_LIMITS.maxReps}`) derived directly from `TELEMETRY_LIMITS`, instant `JetBrains Mono tabular-nums` readouts for **Set Volume (`kg`)** and **Estimated 1RM (Epley)** (`calculateSetTelemetry`), and tactile **Simulate Log Set** confirmation toggle (`#4ADE80` / `#C8FF00`).
  - **Act 3 — Precision System Flow Strip:** Swiss numbered 3-step strip (`01 Catalog`, `02 Programs`, `03 Live Cockpit`) with full-document navigation links to `/exercises`, `/programs`, and `/sign-in`.

---

## 3. Exercise Catalog & Programs Obsidian Carbon Migration

- **Exercise Catalog (`src/app/[locale]/exercises/**`, `src/app/[locale]/admin/exercises/**`, `src/features/exercises/ui/**`):**
  - Migrated listing, search form, detail view, source links, and admin exercise management onto Obsidian Carbon `src/components/ui/` primitives (`Card`, `Input`, `Select`, `Textarea`, `Badge`, `Button`, `Alert`, `EmptyState`, `Separator`).
  - Added dismissible active filter chips rendered as `<Link>` badges (preserving strictly one `<button>` on `/exercises` and exact `<h2>` heading semantics for `tests/catalog-e2e/catalog.spec.ts`), upgraded all catalog, external source, and admin exercise links/chips to `min-h-11` (`44px+`) touch targets, and preserved zero `<img>` and a single `<ol>` inside `<article>` on `/exercises/[slug]`.
- **Programs — Public, Personal Builder & Admin Editorial (`src/app/[locale]/programs/**`, `src/features/programs/ui/**`):**
  - Upgraded `/programs` and `/programs/[slug]` with localized `generateMetadata`, matte editorial cards, objective/day-count mono badges (`tabular-nums`), `min-h-11` (`44px+`) footer links, `PlanDetail` structured day cards, and `<PrivateLink href="/sign-in">` entry for anonymous visitors.
  - Upgraded `/my-programs`, `/my-programs/[id]`, `/admin/programs`, `/admin/programs/[id]`, `ProgramEditor`, `ProgramActions`, and `EditorialMfa` onto matte graphite cards with Kinetic Lime Active-program indicators (`border-primary/50`, `Badge variant="brand"`), `min-h-11` (`44px+`) interactive buttons and card links across the builder/lists, `tabular-nums` prescription inputs, and preserved `PrivateBoundary`, fresh-MFA renewal, RBAC, and all `tests/catalog-e2e/programs.spec.ts` DOM/form invariants.
  - Kept `src/features/workouts/*` (`ProgramWorkoutEntry`) completely untouched for Phase 3B-2.

---

## 4. SEO, Localization & Test Coverage

- **`src/app/sitemap.ts` & `src/app/robots.ts`:**
  - Added localized `/az/programs` and `/en/programs` with `alternates.languages` to `sitemap.ts` while excluding all private/auth/admin/qa routes.
  - Updated `robots.ts` to allow `/az$`, `/en$`, `/az/exercises`, `/en/exercises`, `/az/programs`, `/en/programs`, explicitly disallow `"/"`, `"/api"`, and all private/auth/admin/qa paths, and reference `/sitemap.xml`.
- **AZ & EN Localization (`src/i18n/messages/az.json`, `src/i18n/messages/en.json`):**
  - Added full `Home.*` namespace and new `Catalog.*` / `Programs.*` UI strings with natural Azerbaijani diacritic coverage (`Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç`) and 100% leaf-key parity.
- **Automated Tests:**
  - Added `src/features/home/ui/home.test.ts` (`10` tests covering WebGL math/reduced-motion gates, GLSL fragment precision guard, Epley telemetry calculations & bounds, AZ/EN SSR rendering, and public/DB-free/storage-free static boundary checks).
  - Added `src/app/seo.test.ts` (`2` tests covering `sitemap()` and `robots()`, including explicit `"/api"` disallow).
  - Updated `src/features/auth/ui/auth-forms.test.ts` to resolve `<AppShell>` asynchronously via existing `renderServerMarkup` while preserving every full-document boundary assertion, and updated `tests/e2e/foundation.spec.ts` for the Spatial Homepage hero and `/programs` sitemap coverage.

---

## 5. Verification Gates (Isolated Node `v24.22.1`)

All six verification gates passed with zero errors and zero warnings:

1. `npm run typecheck` — passed (`next typegen && tsc --noEmit`, `0` errors)
2. `npm run lint` — passed (`eslint . --max-warnings=0`, `0` errors, `0` warnings)
3. `npm run format:check` — passed (`All matched files use Prettier code style!`)
4. `npm run test:run` — passed (`34` test files, `418` tests passed)
5. `npm run build` — passed (`next build --webpack` compiled cleanly with safe build-only env values on unused port `1`, `https://example.invalid`, `AUTH_IP_HEADER=x-real-ip`, `EMAIL_FROM=no-reply@example.invalid`)
6. `git diff --check` — passed (`0` whitespace or conflict-marker issues)
