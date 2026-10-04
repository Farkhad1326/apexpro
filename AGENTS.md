# AGENTS.md — Project Rules for AI Coding Agents

## 1. Project Overview
`apex-website` is a React 19 + Vite 7 fitness platform (`type: "module"`, mixed `.jsx`/`.js` and `.tsx`/`.ts`) comprising a public/user client app (workouts, exercise library, routine builder, store, blog, assessment flow, membership, and user dashboard) and a permission-gated admin panel. Styling uses Tailwind CSS v4 (`@tailwindcss/vite` + `tailwind.config.js`), routing uses `react-router-dom` v7 (`src/app/router/AppRoutes.jsx`), UI primitives use Radix UI (`shadcn/ui` New York style) and `magicui`, and localization supports Azerbaijani (`az`) and English (`en`) via `i18next` + `react-i18next`.

## 2. Commands
| Action | Command | Notes |
| :--- | :--- | :--- |
| Install | `npm install` | Standard npm lockfile (`package-lock.json`) |
| Dev server | `npm run dev` | Runs `vite` |
| Production build | `npm run build` | Runs `vite build` |
| Lint | `npm run lint` | Runs `eslint .` (`eslint.config.js`, `**/*.{js,jsx}`) |
| Preview build | `npm run preview` | Runs `vite preview` |

- **Gate requirement**: Both `npm run build` and `npm run lint` must pass before any task is considered done.
- **Lint baseline**: Exit code `0`, `0 errors`, `25 warnings`. Do **not** introduce new warnings or errors.

## 3. Folder Structure (`src/`)
- `src/app/` — **App shell only**:
  - `App.jsx` — Root component.
  - `providers/` — Global context providers (`AppProviders.jsx`, `AuthContext.jsx`, and domain state providers).
  - `router/` — `AppRoutes.jsx` (single source of truth for all public `/`, `/dashboard`, and `/admin` routes).
  - `guards/` — **All** route guards and `permissions.js`.
  - `layouts/` — **All** page-level layouts (public, dashboard, admin).
- `src/admin/` — **Admin domain**:
  - `components/` — Admin-shared UI (`layout/`, `tactical/`).
  - `features/` — Feature modules (`blog/`, `exercises/`, `faq/`, `store/orders/`, `store/products/`, `store/reviews/`, `users/`, `workouts/`).
  - `pages/` — Top-level admin route pages.
- `src/client/` — **Public & user domain**:
  - `components/` — Client-shared UI and `layout/`.
  - `features/` — Feature modules (`assessment/`, `auth/`, `company/`, `dashboard/`, `legal/`, `membership/`, `store/`, `workouts/`).
  - `pages/` — Public and user route sections (`home/`, `exercises/`, `builder/`, `faq/`, `blog/`, `settings/`).
- `src/shared/` — **Cross-domain shared code**:
  - `ui/` — `shadcn/` and `magicui/` primitives.
  - `lib/` — Shared utilities and helpers.
  - `hooks/` — Cross-domain React hooks.
  - `data/` — Shared seed datasets (`blog/`, `exercises/`, `store/`, `workouts/`).
  - `assets/` — Static `images/` and `styles/global.css`.
- `src/i18n/` — Localization setup and `locales/` (`az.json`, `en.json`).

## 4. Dependency Rules (Strict)
- `src/admin/` must **NOT** import from `src/client/`, and `src/client/` must **NOT** import from `src/admin/`. Anything needed by both domains belongs in `src/shared/`.
- `src/shared/` must **NOT** import from `app`, `admin`, or `client`.
- **No circular imports.**
- Use `@/` for all cross-folder imports; use relative imports (`./`) **only** within the same feature folder. Never use `../` parent traversal.
- Use only the `@/` alias. Do not use the `@client`, `@admin`, `@shared`, `@app`, `@features` aliases in new code.
- Defined aliases (`vite.config.js` & `tsconfig.json`): `@` (`./src`), `@client` (`./src/client`), `@admin` (`./src/admin`), `@shared` (`./src/shared`), `@app` (`./src/app`), `@features` (`./src/client/features`). `components.json` maps `ui` -> `@/shared/ui/shadcn`, `components` -> `@/shared/ui`, `utils` -> `@/shared/lib/utils`, `lib` -> `@/shared/lib`, `hooks` -> `@/shared/hooks`.

## 5. Feature Folder Convention
- Inside each feature, include **only** the subfolders that contain files: `components/`, `hooks/`, `services/`, `model/`, `pages/` (plus `data/` or `images/` when strictly feature-local).
- **Naming**: Components and pages use `PascalCase` (`.jsx`/`.tsx`), hooks use `useXxx` (`.js`/`.tsx`), services use `xxxService.js`, folders use lowercase `kebab-case`.
- Files inside `src/shared/ui/shadcn/` and `src/shared/ui/magicui/` keep their CLI `kebab-case` names.

## 6. Where Does a New File Go?
| File Type | Target Location |
| :--- | :--- |
| New page | `src/client/features/<feature>/pages/`, `src/client/pages/<section>/`, or `src/admin/pages/Admin<Name>.jsx` (register in `src/app/router/AppRoutes.jsx`) |
| New component | Feature: `<feature>/components/` · Domain-wide: `src/{client,admin}/components/` · Cross-domain: `src/shared/ui/` |
| New hook | Feature: `<feature>/hooks/useXxx.js` · Cross-domain: `src/shared/hooks/` |
| New service | `<feature>/services/xxxService.js` |
| New global provider | `src/app/providers/` (wired into `AppProviders.jsx`); feature-scoped state goes in `<feature>/model/` |
| New route guard | `src/app/guards/` |
| New layout | `src/app/layouts/` |
| New shared util | `src/shared/lib/` |
| New seed data | Cross-domain: `src/shared/data/<domain>/` · Feature-only mock: `<feature>/data/` |

## 7. Editing Rules
- Make UI/visual changes **only** when explicitly requested; never alter Tailwind classes, copy, or i18n keys as a side effect.
- Route every user-facing string through `react-i18next`, adding keys to **both** `src/i18n/locales/az.json` and `src/i18n/locales/en.json`.
- Import paths and file/folder names are case-sensitive. The import must match the exact casing on disk (the project is developed on Windows but deployed on Linux).
- Do not rename exports or move files unless the task is an explicit refactor; use `git mv` when moving tracked files.
- When renaming only the letter case of a file or folder, do it in two steps through a temporary name with `git mv`.
- Do not add npm dependencies without asking first.
- When replacing an old implementation, delete superseded files in the same change after grep-verifying zero remaining references.
- Separate UI from logic: components render; `services/`, `hooks/`, and `model/` contexts own data fetching, state, and business rules.
- Do not hand-edit `src/shared/ui/shadcn/` primitives unless required; add new primitives via the shadcn CLI so `components.json` aliases remain valid.

## 8. Known Unfinished / Parked Code (Do Not Delete Without Asking)
- Admin FAQ feature (`src/admin/features/faq/`): `src/admin/features/faq/components/FaqDrawer.jsx`, `src/admin/features/faq/components/FaqEditModal.jsx`, `src/admin/features/faq/components/FaqGrid.jsx`, `src/admin/features/faq/components/FaqHeader.jsx`, `src/admin/features/faq/components/FaqRow.jsx`, `src/admin/features/faq/components/FaqToolbar.jsx`, `src/admin/features/faq/services/faqService.js`
- Admin store reviews sub-components (`src/admin/features/store/reviews/`): `src/admin/features/store/reviews/components/ReviewEditModal.jsx`, `src/admin/features/store/reviews/components/ReviewsDrawer.jsx`, `src/admin/features/store/reviews/components/ReviewsGrid.jsx`, `src/admin/features/store/reviews/components/ReviewsHeader.jsx`, `src/admin/features/store/reviews/components/ReviewsRow.jsx`, `src/admin/features/store/reviews/components/ReviewsToolbar.jsx`, `src/admin/features/store/reviews/services/reviewsService.js`
- Membership / Elite files (`src/client/features/membership/`): `src/client/features/membership/components/EliteBadge.jsx`, `src/client/features/membership/components/EliteBenefits.jsx`, `src/client/features/membership/components/MembershipManager.jsx`, `src/client/features/membership/components/PaywallCard.jsx`, `src/client/features/membership/components/PlanCard.jsx`, `src/client/features/membership/components/UpgradeCTA.jsx`, `src/client/features/membership/hooks/useEliteProfile.js`, `src/client/features/membership/hooks/useMembership.js`, `src/client/features/membership/model/eliteProfile.constants.js`, `src/client/features/membership/model/membership.constants.js`, `src/client/features/membership/pages/EliteProfilePage.jsx`, `src/client/features/membership/services/eliteProfileService.js`, `src/client/features/membership/services/membershipService.js`
- Unused/parked components & hooks: `src/admin/components/AdminThemeToggle.jsx`, `src/client/components/layout/NavbarTracker.jsx`, `src/client/pages/exercises/components/ExerciseStats.jsx`, `src/client/pages/exercises/hooks/useExerciseFilter.js`, `src/shared/hooks/useScrollTop.js`
- MagicUI primitives (`src/shared/ui/magicui/`): `src/shared/ui/magicui/animated-gradient-text.tsx`, `src/shared/ui/magicui/blur-in.jsx`, `src/shared/ui/magicui/marquee.tsx`, `src/shared/ui/magicui/number-ticker.tsx`, `src/shared/ui/magicui/pulsating-button.tsx`, `src/shared/ui/magicui/shiny-button.tsx`, `src/shared/ui/magicui/sparkles-text.tsx`

## 9. Definition of Done
1. `npm run build` passes with zero errors.
2. `npm run lint` exits `0` with `0 errors` and `<= 25 warnings` (no new warnings).
3. Boundary checks return nothing:
   - `git grep -nE "@/?client/" -- src/admin`
   - `git grep -nE "@/?admin/" -- src/client`
   - `git grep -nE "@/?(client|admin|app)/" -- src/shared`
4. Every route imported and rendered in `src/app/router/AppRoutes.jsx` resolves cleanly.
