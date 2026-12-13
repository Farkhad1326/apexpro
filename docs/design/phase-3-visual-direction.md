# APEXPRO v2 — Phase 3 Visual Direction & Spatial Engineering Spec

- **Status:** Phase 3.0 Sign-Off Specification (Awaiting Visual Approval before Phase 3A UI Coding)
- **Branch:** `feature/phase3-design-system-ui`
- **Art Direction:** Obsidian Carbon + Kinetic Lime — Documentary Studio Industrial Design (Apple Pro hardware × Whoop × Swiss precision laboratory)
- **Spatial Motion Decision (Locked):** Zero MP4 video and zero heavy scroll frame sequences. All spatial/scroll-reactive motion in Phase 3B uses lightweight **WebGL / Three.js + custom GLSL shaders** with static WebP fallback.

---

## 1. Locked Color Palette & Semantic Token Table

Per `AGENTS.md`, semantic values live exclusively in `src/styles/tokens.css` (mapped into Tailwind v4 via `src/styles/globals.css`), with **exactly one `--brand` color definition**.

| Semantic Token          | Hex Value | Role & Usage Boundary                                                | Verified Contrast (WCAG 2.2)                                                                      |
| ----------------------- | --------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `--background`          | `#090A0C` | Primary Obsidian Carbon viewport canvas                              | Base surface                                                                                      |
| `--surface`             | `#121418` | Matte Graphite primary card & cockpit surface                        | Hairline separated (`#21252E`)                                                                    |
| `--surface-raised`      | `#191C22` | Active workout set row, focused input wells, secondary button fills  | Hairline separated (`#626A7A`)                                                                    |
| `--surface-overlay`     | `#20242C` | Solid elevated dialogs, popovers, reduced-transparency fallback      | High-contrast elevated panel                                                                      |
| `--brand` / `--primary` | `#C8FF00` | Kinetic Lime primary accent (single definition in `tokens.css`)      | `16.75:1` on `#090A0C` (AAA)                                                                      |
| `--primary-foreground`  | `#090A0C` | Ink on Kinetic Lime primary CTAs (`Start Training`, `Complete`)      | `16.75:1` on `#C8FF00` (AAA)                                                                      |
| `--foreground`          | `#F3F4EF` | Bone White primary typography & active numerical readouts            | `17.92:1` on `#090A0C` (AAA)                                                                      |
| `--muted-foreground`    | `#8A909B` | Cold Titanium metadata, labels, previous-set references              | `6.17:1` on `#090A0C`, `5.74:1` on `#121418`, `5.32:1` on `#191C22` (AA)                          |
| `--border`              | `#21252E` | 1px Swiss structural hairline dividers & Bento grid separators       | Non-text structural boundary                                                                      |
| `--border-strong`       | `#626A7A` | Interactive input wells, secondary button borders, active card edges | `3.64:1` on `#090A0C`, `3.39:1` on `#121418`, `3.14:1` on `#191C22` (WCAG 2.2 SC 1.4.11 >= 3.0:1) |
| `--success`             | `#4ADE80` | Completed state indicators & confirmed persistence icons             | `10.58:1` on `#121418` (AAA)                                                                      |
| `--warning`             | `#FBBF24` | Cautions, unsaved draft notices, non-destructive alerts              | `11.04:1` on `#121418` (AAA)                                                                      |
| `--destructive`         | `#F87171` | Destructive borders/icons (`Cancel Session`, error state)            | `6.67:1` on `#121418` (AA)                                                                        |
| `--destructive-text`    | `#FCA5A5` | Destructive text inside tinted dark pills (`rgba(248,113,113,0.08)`) | `9.71:1` on `#121418` (AAA)                                                                       |
| `--focus` / `--ring`    | `#C8FF00` | Visible `focus-visible` keyboard ring (`2px solid`, `4px` offset)    | `16.75:1` on `#090A0C` (AAA)                                                                      |

### Color Discipline Rules

- **No generic neon fog:** `#C8FF00` is strictly reserved for primary CTAs, active set focus outlines, 3px progress bars, subtle specular hardware rim-lights, and hairline GLSL field accents. Never flood backgrounds with blurred neon gradients or drop-shadow glow halos.
- **No low-contrast copy:** Never render functional metadata, labels, or secondary navigation links darker than `--muted-foreground` (`#8A909B`). Every readable text pair must remain `>= 4.5:1` (WCAG 2.2 AA normal text).

---

## 2. Typography System & Azerbaijani (`az`) Diacritic Integrity

Loaded via `next/font/google` in `src/app/[locale]/layout.tsx` (Phase 3A) with `display: "swap"` and mapped to CSS custom properties:

| Role             | Primary Family   | Weights              | CSS Variable     | Azerbaijani Diacritic Coverage (`Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç`)                                                                                                                                             |
| ---------------- | ---------------- | -------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Display Headings | `Space Grotesk`  | `500, 600, 700`      | `--font-display` | Include `subsets: ["latin", "latin-ext"]` with immediate `var(--font-inter)` fallback so `Ə / ə` (`U+0258`/`U+0259`) renders with matching geometric stroke weight rather than falling back to OS system sans. |
| UI & Body Copy   | `Inter`          | `400, 500, 600, 700` | `--font-sans`    | Full native `latin` + `latin-ext` + Latin Extended-B coverage including `Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç`.                                                                                                     |
| Telemetry / Data | `JetBrains Mono` | `400, 500, 600, 700` | `--font-mono`    | Full native `ə ğ ı ö ş ü ç` coverage; always paired with `font-variant-numeric: tabular-nums` for timers, weights, reps, and volume.                                                                           |

### Type Scale

| Token          | Size (`clamp`)                | Line Height | Tracking   | Usage                                                 |
| -------------- | ----------------------------- | ----------- | ---------- | ----------------------------------------------------- |
| `display-hero` | `clamp(3.25rem, 8vw, 6.5rem)` | `0.94`      | `-0.04em`  | Marketing Hero architectural `APEXPRO` headline       |
| `display-page` | `clamp(1.75rem, 3vw, 2.5rem)` | `1.10`      | `-0.03em`  | Page headers, active Workout Cockpit exercise heading |
| `heading-card` | `1.125rem` (`18px`)           | `1.25`      | `-0.015em` | Bento titles, exercise queue items, dialog titles     |
| `body-ui`      | `0.9375rem` (`15px`)          | `1.55`      | `0`        | Instructions, descriptions, form guidance             |
| `mono-metric`  | `1.1875rem` (`19px`)          | `1.10`      | `-0.02em`  | Cockpit load/reps input values (`tabular-nums`)       |
| `mono-meta`    | `0.6875rem` (`11px`)          | `1.35`      | `+0.10em`  | Uppercase eyebrows, status badges, set column labels  |

> **Phase 3A Mandatory Verification Gate:** Before closing Phase 3A, render `/az` across Hero, Catalog, and Workout Cockpit with sample strings containing `Ə ə Ğ ğ I ı İ i Ö ö Ş ş Ü ü Ç ç` and visually verify glyph alignment and weight parity.

---

## 3. Authentic Apple iOS Liquid Glass Navigation Chrome Spec

### Strict Scope Boundary (Non-Negotiable)

Authentic **Apple iOS Liquid Glass** is applied **EXCLUSIVELY** to the floating navigation chrome layer:

1. **Desktop Top Floating Capsule Navbar** (`md:` and up)
2. **Mobile Bottom Floating Thumb Dock** (`< md`, respecting `env(safe-area-inset-bottom)`)

It is **STRICTLY FORBIDDEN** on the Hero canvas, Bento grid cards, Exercise Library cards, Workout Cockpit panels, forms, or tables. All content surfaces remain solid matte architectural graphite (`#121418` / `#191C22`) with crisp 1px hairlines.

### Anti-Glassmorphism Prohibition

Do **NOT** implement generic 2020 frosted glassmorphism:

- **NO** flat milky white/gray fog (`rgba(255,255,255,0.12)`).
- **NO** heavy washed-out blur (`blur(28px+)` desaturating content underneath).
- **NO** uniform flat `1px solid rgba(255,255,255,0.15)` border around all four sides.

### 4-Layer Optical Physics Specification (Phase 3A Engineering Contract)

#### 1. Optically Clear Crystal Core (Zero Milky Fog)

- Fill: `rgba(16, 18, 22, 0.30)`
- Backdrop filter: `backdrop-filter: blur(12px) saturate(185%) brightness(1.06);` (tuned within `10px–14px` so passing Bone White headlines and `#C8FF00` kinetic field strands stay vivid and chromatic rather than turning muddy gray).

#### 2. Perimeter Optical Lensing / Edge Refraction (Signature Effect)

- **Chromium Progressive Enhancement:** Mount a lightweight hidden inline SVG `<filter id="apex-liquid-glass-refract" color-interpolation-filters="sRGB">` containing a radial pill-bezel `<feImage>` displacement map paired with `<feDisplacementMap in="SourceGraphic" scale="14" xChannelSelector="R" yChannelSelector="G" />`. The displacement map carries neutral `rgb(128, 128, 128)` across the central `~88%` of the capsule (zero distortion of nav typography) and curves smoothly only across the outer `~12%` rounded perimeter meniscus, visibly refracting/magnifying background lines passing behind the bezel edge.
- **Safari / Firefox Graceful Fallback:** Automatically degrades cleanly to `backdrop-filter: blur(14px) saturate(185%) brightness(1.06)` without layout shift or clipping artifacts.
- **Reduced Transparency Fallback:** Under `@media (prefers-reduced-transparency: reduce)`, switch the capsule background to solid high-contrast `#121418` with a crisp `1px solid #626A7A` boundary and disable the refraction filter.

#### 3. Directional Specular Meniscus & Caustic Rim (No Flat Uniform Border)

Replace flat uniform borders with layered directional optical reflections:

- **Top-left curved caustic highlight:** `inset 0 1px 0.75px rgba(255, 255, 255, 0.45)` reinforced by a masked `::before` linear-gradient rim highlight peaking at top-left (`rgba(255,255,255,0.52)`) and fading smoothly along the horizontal top run.
- **Bottom-right internal light bounce:** `inset 0 -1px 2px rgba(255, 255, 255, 0.14)` paired with an ultra-subtle `#C8FF00` ambient bottom-right meniscus glint (`rgba(200, 255, 0, 0.12)`) when hovering or scrolling over lime field contours.
- **Outer micro-bevel ring:** `0 0 0 0.5px rgba(255, 255, 255, 0.14)`
- **Floating ambient shadow:** `0 14px 36px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35)`

```css
/* Reference Liquid Glass Capsule Surface (Phase 3A implementation target) */
.liquid-glass-capsule {
  border-radius: 9999px;
  padding: 6px;
  background: rgba(16, 18, 22, 0.3);
  backdrop-filter: blur(12px) saturate(185%) brightness(1.06);
  -webkit-backdrop-filter: blur(12px) saturate(185%) brightness(1.06);
  box-shadow:
    inset 0 1px 0.75px rgba(255, 255, 255, 0.45),
    inset 0 -1px 2px rgba(255, 255, 255, 0.14),
    0 0 0 0.5px rgba(255, 255, 255, 0.14),
    0 14px 36px rgba(0, 0, 0, 0.55),
    0 2px 8px rgba(0, 0, 0, 0.35);
}

@media (prefers-reduced-transparency: reduce) {
  .liquid-glass-capsule {
    background: var(--surface);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    border: 1px solid var(--border-strong);
  }
}
```

#### 4. Concentric Geometry & Fluid Active Droplet

- Outer shell: full continuous pill (`rounded-full`) with `padding: 6px` (`innerRadius = outerRadius - padding`, preserving exact concentric curvature).
- Active nav route indicator: elevated inner glass lens pill (`rounded-full`, `background: rgba(255, 255, 255, 0.08)`, stronger top specular sheen `inset 0 1px 0.5px rgba(255, 255, 255, 0.35)`, plus a `6px` `#C8FF00` precision micro-dot).
- Motion: in Phase 3A, transitions smoothly across routes via spring physics (`layoutId="apex-nav-droplet"`, critically damped spring). Under `prefers-reduced-motion: reduce`, switches instantaneously (`duration: 0`).
- Mobile Thumb Dock: fixed bottom centered capsule (`bottom: max(12px, env(safe-area-inset-bottom))`), `>= 48px` tap target height per route item, never obscuring Workout Cockpit primary actions (the `/my-workouts/[id]` distraction-free cockpit omits marketing navigation chrome entirely).

---

## 4. WebGL / Three.js + Custom GLSL Spatial Field Architecture (Phase 3B)

To maintain sub-second LCP and zero multi-megabyte media bloat, **MP4 background videos and scroll-scrubbed frame sequences are permanently banned**.

### Procedural Kinetic Field Shader Contract

- **Visual Expression:** Subtle procedural topographic / vector force-field isolines rendered on an Obsidian Carbon (`#090A0C`) shader plane behind the glass-free Hero typography and floating `hero-barbell-plates.png` hardware layer. Primary contours render in quiet dark titanium (`#1C2029`), with a single razor-thin kinetic lime (`#C8FF00`) focal isoline responding calmly to pointer and scroll inertia.
- **Uniform Contract:**
  - `uTime` (`float`): monotonic elapsed time scaled gently (`0.15x` drift)
  - `uMouse` (`vec2`): damped pointer NDC coordinates (`[-1, 1]`, smoothly interpolated, zero jitter)
  - `uScroll` (`float`): normalized hero scroll progress (`[0, 1]`)
  - `uResolution` (`vec2`): physical framebuffer pixel dimensions
  - `uAccentIntensity` (`float`): restrained kinetic lime highlight weight (`0.0–1.0`)
- **Performance & Resource Guardrails:**
  - `dpr={[1, 2]}` clamped strictly to `2` max.
  - `IntersectionObserver` + `document.visibilitychange` integration: switch to `frameloop="demand"` and halt `requestAnimationFrame` whenever the Hero canvas leaves the viewport or the browser tab is hidden.
  - Explicit deterministic cleanup on unmount: call `.dispose()` on `BufferGeometry`, `ShaderMaterial`, textures, and `WebGLRenderer` (zero GPU memory leaks across Next.js App Router transitions).
  - Context loss resilience: attach `webglcontextlost` (`event.preventDefault()`) and `webglcontextrestored` listeners; swap seamlessly to the static studio backdrop while context is unavailable.
  - **Static Fallback:** When `prefers-reduced-motion: reduce` is active, or on devices without WebGL2 / hardware acceleration, render `/visuals/studio-backdrop.webp` (`VISUAL_ASSETS.studioBackdrop`) with zero WebGL initialization overhead.

---

## 5. Studio Asset Manifest & Quality Audit

All production assets live under `public/visuals/` and are exported through the typed readonly manifest [`src/lib/visual-assets.ts`](../../src/lib/visual-assets.ts). Zero hardcoded asset paths or dimensions are permitted in Phase 3A/3B UI code.

### Production Assets (`public/visuals/`)

| Manifest Key        | File Path                          | Intrinsic Size | Aspect | Alpha Channel | File Size  | Zero Baked Text | Intended Phase 3 Placement                                       |
| ------------------- | ---------------------------------- | -------------- | ------ | ------------- | ---------- | --------------- | ---------------------------------------------------------------- |
| `heroBarbellPlates` | `/visuals/hero-barbell-plates.png` | `1200 × 900`   | `4:3`  | Yes (RGBA)    | `179.5 KB` | Verified        | Floating hero foreground hardware breaking GLSL field depth      |
| `bentoStrength`     | `/visuals/bento-strength.png`      | `800 × 800`    | `1:1`  | Yes (RGBA)    | `194.0 KB` | Verified        | Bento Grid card `01 / Strength` sculptural foreground object     |
| `bentoConditioning` | `/visuals/bento-conditioning.png`  | `800 × 800`    | `1:1`  | Yes (RGBA)    | `148.2 KB` | Verified        | Bento Grid card `02 / Conditioning` sculptural foreground object |
| `bentoBiometrics`   | `/visuals/bento-biometrics.png`    | `800 × 800`    | `1:1`  | Yes (RGBA)    | `63.6 KB`  | Verified        | Bento Grid card `03 / Biometrics` sculptural foreground object   |
| `studioBackdrop`    | `/visuals/studio-backdrop.webp`    | `1200 × 675`   | `16:9` | No (Opaque)   | `13.0 KB`  | Verified        | Static Hero/reduced-motion/WebGL fallback atmospheric backdrop   |

**Total Studio Pack Weight:** `598.3 KB` across all 5 optimized production assets.

### Localized Alt-Text Keys (Register in `src/i18n/messages/{az,en}.json` in Phase 3A)

| `altKey`                    | English (`en.json`) Target Copy                                             | Azerbaijani (`az.json`) Target Copy                                       |
| --------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `Visuals.heroBarbellPlates` | Machined matte obsidian Olympic barbell sleeve and calibrated weight plates | Cilalanmış mat obsidian Olimpiya ştanq qolu və kalibrlənmiş çəki diskləri |
| `Visuals.bentoStrength`     | Sculpted dark anodized titanium knurled dumbbell head                       | Tünd anodlaşdırılmış titan tırtıllı qantel başlığı                        |
| `Visuals.bentoConditioning` | Matte carbon-fiber and cast-iron competition kettlebell                     | Mat karbon lifli və çuqun yarış giryası                                   |
| `Visuals.bentoBiometrics`   | Precision dark titanium biomechanical measurement caliper                   | Dəqiq tünd titan biomexaniki ölçmə ştangensirkulu                         |
| `Visuals.studioBackdrop`    | Minimalist dark obsidian architectural studio backdrop                      | Minimalist tünd obsidian memarlıq studiyası fonu                          |

### Non-Production Visual Sign-Off Mockups (`docs/design/`)

Strictly for human visual approval prior to Phase 3A; **NEVER imported by `src/`**:

1. `docs/design/mockup-home-spatial.png` (`1344 × 756`, 16:9) — Obsidian Carbon homepage showing the authentic Apple iOS Liquid Glass floating top capsule navbar (with perimeter edge refraction over kinetic contour lines), glass-free Hero with floating barbell plates and `#C8FF00` primary CTA, and solid matte 1px hairline Bento grid peeking below.
2. `docs/design/mockup-workout-cockpit.png` (`1600 × 900`, 16:9) — Distraction-free `/my-workouts/[id]` Workout Cockpit showing the 3px `#C8FF00` top progress bar, session queue rail, active exercise card with tabular `JetBrains Mono` inputs, `48px` tactile steppers/triggers, status badges, and high-contrast `Complete Workout` / `Cancel Session` lifecycle buttons.

---

## 6. Accessibility (WCAG 2.2 AA/AAA), Motion Safety & `PrivateBoundary` Rules

### Accessibility & Ergonomics

- **WCAG 2.2 Contrast:** Normal text `>= 4.5:1`, large text & UI controls `>= 3.0:1` (primary typography exceeds `15:1` AAA across all dark surfaces).
- **Touch & Pointer Targets:** Minimum `48px × 48px` tactile targets for all Workout Cockpit inputs, `-`/`+` steppers, `Log Set`, `Add Set`, `Complete Workout`, and `Cancel Session` buttons (exceeding WCAG 2.2 `2.5.8` Target Size Minimum `24px` and mobile ergonomic standards).
- **Keyboard & Focus:** Preserve `Shell.skip` skip link, native `<button>` / `<a>` semantics, logical DOM tab order, and the high-contrast `2px solid var(--focus)` (`outline-offset: 4px`) `:focus-visible` indicator from `src/styles/globals.css`.
- **Reduced Motion & Reduced Transparency:** Honor both `prefers-reduced-motion: reduce` (zero spring/scroll/WebGL motion, static backdrop fallback, instant state swaps) and `prefers-reduced-transparency: reduce` (opaque matte `#121418` navbar capsule).

### `PrivateBoundary` & Architecture Preservation Rules

Phase 3A/3B UI work **MUST NOT** weaken any Stage 1–6 security or architectural invariants:

1. **`PrivateBoundary` Concealment (`src/components/private-boundary.tsx`):** Every authenticated route (`/profile/*`, `/my-programs*`, `/my-workouts*`, `/admin/*`) must remain wrapped inside `<PrivateBoundary context={...}>` so cached RSC/bfcache restorations start `hidden` and `inert` until `/api/private-context` responds `204`.
2. **Zero Private Data Leakage into Floating Chrome:** The Liquid Glass Navbar / Mobile Thumb Dock must never read, cache, or display private session payloads (workout titles, logged weights/reps, account email) outside `<PrivateBoundary>`.
3. **No Browser-Storage Persistence:** Do not store auth state, theme state, or draft workout sets in `localStorage` or `sessionStorage`.
4. **No-Store Security Headers:** Preserve `Cache-Control: private, no-store, max-age=0` on all auth, profile, program, workout, and admin routes configured in `next.config.ts`.
5. **Server Components by Default:** Keep layouts, marketing sections, catalog listings, and private page shells as React Server Components; isolate `"use client"` strictly to interactive Liquid Glass active-route state, WebGL canvas island, and Workout Cockpit controls.
