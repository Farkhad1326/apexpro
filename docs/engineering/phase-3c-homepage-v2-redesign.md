# Phase 3C — Homepage v2 ("Kinetic Performance Lab") & Public Navigation Redesign

## Scope & Branch Baseline

- **Branch:** `feature/phase3-design-system-ui`
- **Base Commit:** `10849afe374a07a8e871275f3bc1cde944f1470e`
- **Delivery State:** Uncommitted working tree ready for live inspection at `http://localhost:3003/az` (zero Git history/commit operations performed).
- **Dependencies Added:** Zero (`package.json` and `package-lock.json` untouched; built exclusively on existing `framer-motion@15.0.2`, `lucide-react@1.52.0`, Tailwind v4, native WebGL2/WebGL1 GLSL, and local `sharp@0.35.5` for image optimization).
- **Unmodified Boundaries:** `D:\Final-React\apex-website`, protected branches, PostgreSQL databases, `src/db/schema/`, `drizzle/`, `src/app/api/auth/*`, `src/server/auth/*`, `next.config.ts`, `package.json`, `package-lock.json`, and `src/features/workouts/*` remained untouched.

---

## 1. Dark Studio Editorial Photography Manifest (`public/visuals/` & `src/lib/visual-assets.ts`)

Four newly delivered dark studio photographs were optimized via `sharp` (`quality: 86`, `effort: 6`, `smartSubsample: true`) under isolated Node `v24.22.1`, visually inspected for clean dark edges, and registered in `src/lib/visual-assets.ts` alongside `studioBackdrop` (retained for WebGL reduced-motion/fallback ground). All four raw source `.jpeg` files were removed after verification.

| Manifest ID         | Output Path                        | Dimensions          | Format | Size       | Alt Key                        |
| ------------------- | ---------------------------------- | ------------------- | ------ | ---------- | ------------------------------ |
| `heroEditorial`     | `/visuals/hero-editorial.webp`     | `1600 × 900` (16:9) | WebP   | `77.1 KB`  | `Visuals.heroEditorialAlt`     |
| `pillarStrength`    | `/visuals/pillar-strength.webp`    | `960 × 1200` (4:5)  | WebP   | `143.9 KB` | `Visuals.pillarStrengthAlt`    |
| `pillarProgramming` | `/visuals/pillar-programming.webp` | `960 × 1200` (4:5)  | WebP   | `59.4 KB`  | `Visuals.pillarProgrammingAlt` |
| `pillarBiometrics`  | `/visuals/pillar-biometrics.webp`  | `960 × 1200` (4:5)  | WebP   | `85.3 KB`  | `Visuals.pillarBiometricsAlt`  |
| `studioBackdrop`    | `/visuals/studio-backdrop.webp`    | `1200 × 675` (16:9) | WebP   | `13.0 KB`  | `Visuals.studioBackdrop`       |

---

## 2. Decluttered Public Liquid Glass Navbar & Monumental Footer

- **`src/components/app-shell/app-shell.tsx` & `src/components/app-shell/floating-nav.tsx`**:
  - Added a backwards-compatible `navVariant?: "public" | "workspace"` prop (defaulting to `"workspace"` so every workspace and private route keeps its 5-item navigation untouched).
  - Under `navVariant="public"` (applied to `src/app/[locale]/(marketing)/page.tsx`):
    - **Desktop Liquid Glass Capsule (`md+`):** Airy single-line capsule featuring clean `APEXPRO` brand wordmark (no developer `v2` chip), **3 focused links** (`Exercises`, `Programs`, `Live Cockpit` `#cockpit-stage`), `AZ/EN` locale toggle, and high-contrast `#C8FF00` `Sign in` pill CTA (`data-full-document-link="true"`).
    - **Mobile Bottom Thumb Dock (`< md`):** Clean `grid-cols-4` dock with `48px` (`min-h-12`) touch targets (`Home`, `Exercises`, `Programs`, `Sign in`).
    - **Monumental Architectural Footer (`navVariant="public"`):** Minimal utility links paired with a subtle edge-to-edge `APEXPRO` display watermark (`aria-hidden="true"`, `#161920`) tucked cleanly below the links.
  - Preserved desktop Chromium SVG `<feDisplacementMap>` refraction gating (`supportsBackdropSvgRefraction`), Safari/Firefox CSS blur fallback, `prefers-reduced-transparency` solid fallback, zero `<button>` elements in shell chrome, and zero Next.js client `<Link>` imports.

---

## 3. Six-Act "Kinetic Performance Lab" Architecture

Obsolete cutout components (`bento-grid.tsx`, `telemetry-preview.tsx`, `HeroHardwareParallax`) were removed and replaced with six cohesive spatial editorial acts built strictly on Obsidian Carbon (`#090A0C` / `#121418` / `#191C22`) + single `--brand: #c8ff00` token (zero glassmorphism on content surfaces):

1. **Act 1 — Cinematic Editorial Hero (`kinetic-field-stage.tsx`, `kinetic-field-canvas.tsx`, `magnetic-button.tsx`):**
   - `100svh` full-bleed stage layering `hero-editorial.webp` (`next/image` `preload`, right-anchored with multi-stop `#090A0C` vignettes) beneath a screen-blended (`mix-blend-screen`, `opacity-65`) WebGL2/WebGL1 GLSL topographic contour field tuned for zero black-level lift, DPR `[1, 2]`, off-screen pause, `prefers-reduced-motion` bypass, and full `.dispose()` cleanup.
   - Left-aligned monumental Swiss display typography (`clamp(3.25rem, 8.2vw, 7.25rem)`), `MagneticButton` (`useMotionValue` + critically damped `useSpring`, zero `useState` pointer loops, disabled under reduced motion) wrapping `<PrivateLink href="/sign-in">`, crisp outline `/exercises` link, and bottom `#cockpit-stage` hairline scroll cue.
2. **Act 2 — Scroll-Driven 3D Cockpit Reveal (`cockpit-scroll-stage.tsx`, `cockpit-telemetry.ts`, `#cockpit-stage`):**
   - Desktop sticky perspective showcase (`md:min-h-[120vh]`, `perspective: 1200px`) animating `rotateX: 16deg -> 0deg`, `scale: 0.92 -> 1`, `opacity: 0.75 -> 1` via `useScroll` + `useSpring` + `useTransform` (flat static under `prefers-reduced-motion: reduce`; cleanly stacked on mobile).
   - Double-bezel matte `#121418` instrument housing a reactive `3px` `#C8FF00` top progress hairline, 3 localized exercise switchers (`Barbell Bench Press`, `Weighted Pull-Up`, `Romanian Deadlift`), `min-h-11` `±2.5 kg` load and `±1` reps steppers, `Log Set` toggles, and live `JetBrains Mono tabular-nums` Session Volume (`kg`) + Peak Estimated 1RM (Epley) powered by pure `calculateSetTelemetry` / `calculateSessionTelemetry` with zero browser storage.
3. **Act 3 — Asymmetric Expanding Editorial Pillars (`interactive-pillars.tsx`):**
   - Three full-bleed dark editorial vertical panels (`01 Exercise Library`, `02 Program Architecture`, `03 Progressive Overload`) backed by `pillar-strength.webp`, `pillar-programming.webp`, and `pillar-biometrics.webp` with dark lower-half contrast scrims (`>= 7:1` contrast).
   - Desktop expands the active panel while contracting peers into numbered vertical spines, exposing live micro-UI (interactive muscle-group preview chips, `Day 01 / 02 / 03` split tabs, and an animated `#C8FF00` SVG 8-week overload curve). Mobile collapses cleanly into compact expandable cards.
4. **Act 4 — Scroll-Reveal Manifesto + Kinetic Ticker (`scroll-manifesto.tsx`):**
   - Three authoritative athlete statements in `clamp(1.75rem, 4.2vw, 3.5rem)` display type illuminating progressively word-by-word on scroll from muted graphite (`#2E3440`) to Bone White (`#F3F4EF`) with curated `#C8FF00` focal terms (rendered fully illuminated immediately under reduced motion), followed by a single hairline-bordered GPU-accelerated ticker paused under reduced motion.
5. **Act 5 — Swiss Editorial Movement Index (`editorial-index.tsx`):**
   - Clean 1px hairline interactive index previewing 4 compound lifts with localized names, primary muscles, equipment, `LOAD × REPS` tracking tags in `JetBrains Mono`, `#C8FF00` left-edge hover/focus activation bar, mobile collapse, and direct full-document entry links to `/exercises` and `/programs`.
6. **Act 6 — Kinetic Horizon Closing CTA (`page.tsx`):**
   - Full-width dark obsidian closing band anchored by `.kinetic-horizon-glow` (`color-mix(in srgb, var(--brand) 16%, transparent)`), monumental closing statement, primary `MagneticButton` (`<PrivateLink href="/sign-in">`), and `/programs` link flowing directly into the monumental `APEXPRO` watermark footer.

---

## 4. Localization, Security Invariants & Verification Gates

- **100% AZ / EN Leaf-Key Parity:** Idiomatic Azerbaijani (`Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç`) and English copy across all 6 Acts, zero developer boilerplate, and zero em-dashes (`—`) verified programmatically in `home.test.ts` and `locales.test.ts`.
- **Security & Boundary Enforcement:** `src/app/[locale]/(marketing)/page.tsx` and all `src/features/home/**` files remain 100% public, DB-free, cookie-free, browser-storage-free, client-`<Link>`-free, and glassmorphism-free (enforced by static source assertions in `home.test.ts`).
- **Verification Gates (Isolated Node `v24.22.1`):**
  1. `npm run typecheck` — passed (`0` errors)
  2. `npm run lint` — passed (`--max-warnings=0`, `0` errors, `0` warnings)
  3. `npm run format:check` — passed (`All matched files use Prettier code style!`)
  4. `npm run test:run` — passed (`34` test files, `430` tests passed)
  5. `npm run build` — passed (`next build --webpack` with safe dummy build-only env values on unused port `1`, `https://example.invalid`, `AUTH_IP_HEADER=x-real-ip`, `EMAIL_FROM=no-reply@example.invalid`)
  6. `git diff --check` — passed (`0` whitespace or conflict-marker issues)
