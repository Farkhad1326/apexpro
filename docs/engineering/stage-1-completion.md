# APEXPRO Stage 1 completion report

Stage 1 is implemented and verified. No Stage 2 implementation was started.

## 1. Starting commit and branch

- Repository: D:/Final-React/apex-website
- Branch at start and finish: foundation/next-base
- Starting and final HEAD: 65be4880b38083d14085e7d283f609950625b4f1
- Initial working tree: clean, verified before inspection or edits.
- No branch switch, commit, merge, reset, rebase, sibling repository or Git initialization was performed. All edits remain unstaged for review.

## 2–5. Runtime and exact dependency versions

Actual execution runtime: **Node v24.12.0, npm 11.6.2**. Node 24 LTS is enforced by package engines and .nvmrc. Next.js **16.4.0**, React/React DOM **19.3.0** and next-intl **4.14.9** are stable, exact pins. packageManager records npm 11.6.2. All direct dependencies are pinned in the lockfile.

| Package                  | Exact version | Scope       |
| ------------------------ | ------------- | ----------- |
| @playwright/test         | 1.63.0        | Development |
| @radix-ui/react-slot     | 1.4.0         | Runtime     |
| @tailwindcss/postcss     | 4.3.3         | Development |
| @types/node              | 24.10.1       | Development |
| @types/react             | 19.3.0        | Development |
| @types/react-dom         | 19.3.0        | Development |
| class-variance-authority | 0.7.1         | Runtime     |
| clsx                     | 2.1.1         | Runtime     |
| eslint                   | 9.39.5        | Development |
| eslint-config-next       | 16.4.0        | Development |
| eslint-config-prettier   | 10.1.8        | Development |
| lucide-react             | 1.52.0        | Runtime     |
| next                     | 16.4.0        | Runtime     |
| next-intl                | 4.14.9        | Runtime     |
| postcss                  | 8.5.29        | Development |
| prettier                 | 3.9.9         | Development |
| react                    | 19.3.0        | Runtime     |
| react-dom                | 19.3.0        | Runtime     |
| server-only              | 0.0.1         | Runtime     |
| tailwind-merge           | 3.7.0         | Runtime     |
| tailwindcss              | 4.3.3         | Development |
| typescript               | 5.9.3         | Development |
| vitest                   | 5.0.3         | Development |
| zod                      | 4.6.5         | Runtime     |

A compatible stable transitive override pins @swc/core to 1.16.0 for next-intl. No database, authentication, state-management, upload, payment or animation dependency was added.

## 6. Dependencies removed

The following former direct dependencies are absent from the new manifest:

- @eslint/js
- @radix-ui/react-accordion
- @radix-ui/react-avatar
- @radix-ui/react-dialog
- @radix-ui/react-dropdown-menu
- @radix-ui/react-label
- @radix-ui/react-progress
- @radix-ui/react-scroll-area
- @radix-ui/react-select
- @radix-ui/react-separator
- @radix-ui/react-tabs
- @radix-ui/react-tooltip
- @tailwindcss/vite
- @vitejs/plugin-react
- autoprefixer
- dompurify
- eslint-plugin-react-hooks
- eslint-plugin-react-refresh
- framer-motion
- globals
- i18next
- mini-svg-data-uri
- motion
- next-themes
- react-hot-toast
- react-i18next
- react-icons
- react-router-dom
- recharts
- swiper
- tailwindcss-animate
- tw-animate-css
- vite

Vite 8.3.3 exists only as Vitest's transitive development dependency. No production script, configuration or application module depends on the old Vite runtime.

## 7. Relevant final tree

```text
src/
├── app/
│   ├── layout.tsx
│   ├── not-found.tsx
│   ├── global-error.tsx
│   ├── robots.ts
│   ├── sitemap.ts
│   └── [locale]/
│       ├── layout.tsx
│       ├── not-found.tsx
│       ├── error.tsx
│       ├── [...rest]/page.tsx
│       └── (marketing)/page.tsx
├── components/ui/button.tsx
├── i18n/
│   ├── locales.ts
│   ├── locales.test.ts
│   ├── routing.ts
│   ├── navigation.ts
│   ├── request.ts
│   ├── types.d.ts
│   └── messages/{az,en}.json
├── lib/
│   ├── utils.ts
│   ├── result.ts
│   ├── result.test.ts
│   ├── env-schema.ts
│   └── env-schema.test.ts
├── server/config/env.ts
├── styles/{tokens,globals}.css
└── proxy.ts
tests/e2e/foundation.spec.ts
.github/workflows/ci.yml
docs/engineering/{foundation,stage-1-completion}.md
next.config.ts
postcss.config.mjs
vitest.config.ts
playwright.config.ts
tsconfig.json
eslint.config.js
components.json
.env.example
.nvmrc
.npmrc
.prettierrc.json
.prettierignore
.editorconfig
.gitattributes
```

No empty speculative features/, db/ or components/apex/ trees were created.

## 8. Legacy files removed or replaced

Inspected and removed the 295-file legacy src tree: Vite entry, React Router routes/guards/layouts, global providers and contexts, localStorage services, product/admin UI, old i18next runtime/dictionaries, shared data, old shadcn/MagicUI primitives, homepage implementation and media. Removed the 401 legacy exercise/store seed images from public. No legacy data was imported.

Removed vite.config.js, tailwind.config.js, index.html, the obsolete scripts/fix-product-folders.mjs script, the empty codex.patch, and .21st source-bound design configuration. Deleted the ignored Vite dist output and obsolete empty tool directories. Replaced package manifest/lock, TypeScript/lint/shadcn configuration, README and AGENTS.md with Stage 1 instructions. Added formatting, runtime, editor, environment and CI configuration. settings.json received only formatter normalization.

SHOP_DESIGN.md, SHOP_README.md and docs/audit remain useful historical reference documents, clearly identified as legacy in current engineering documentation. They are excluded from formatting churn and not compiled. The complete legacy application remains recoverable at the starting Git commit.

## 9. Locale architecture

next-intl routing uses explicit /az and /en prefixes with AZ default. src/proxy.ts redirects / to a strictly validated APEXPRO_LOCALE cookie, otherwise /az, including when Accept-Language prefers English. Explicit locale navigation updates the remembered preference. Unsupported URL prefixes are never rewritten beneath a valid locale; they return 404. The locale layout validates URL parameters independently.

Locale-aware navigation comes from one routing configuration. The root 404 has no locale provider, so it uses next/link with getPathname and the default locale. Unknown localized paths call notFound through a catch-all route and display localized content. HTML lang, titles, canonical URLs and language alternates match the active locale. Only a tiny foundation dictionary was introduced, with typed message keys and a parity test.

## 10. Design tokens

styles/tokens.css is the semantic source of truth: background/foreground, three surfaces, primary/accent and foregrounds, muted, borders, status colors, focus, radii and motion durations. A single --brand definition feeds primary and accent. globals.css maps semantics to Tailwind v4 utilities. Light and simple .dark scopes exist; no theme provider or switcher exists. Reduced-motion media queries remove transitions and animation. Temporary palette values do not constitute final design approval.

## 11. Server/client decisions

Root/locale layouts and all pages are Server Components. There is no use-client directive on a layout or route tree. Only the required localized/global error boundaries explicitly use client code. next-intl supplies narrowly scoped Error messages to its client provider; children remain server-rendered. Navigation hydration is handled by the library. There is no domain-global client state or provider pyramid.

Server configuration and request infrastructure import server-only. Pure utility/schema/result code is independent of Next. The sole source alias is @/*. No parent traversal or mixed server/client barrel was added. New application code is TypeScript; strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes and noEmit are enabled.

## 12. Error/result conventions

Result<T> discriminates ok:true/data and ok:false/error. Public errors allow only the eight approved language-independent codes plus optional field error identifiers and request ID. The failure helper copies only allowlisted fields, with serialization tests for all eight codes. Callers must keep sensitive content out of those fields. No exception message, stack, SQL, provider payload or secret is displayed. Translated accessible local/global error recovery and not-found UI are present. Global error recovery does not assume a surviving provider.

## 13. Environment structure

The Zod schema validates PUBLIC_SITE_URL as an HTTP(S) origin without credentials, paths, query or fragment. Missing values default to http://localhost:3000. Malformed values fail explicitly without echoing supplied values. server/config/env.ts owns the environment read and is protected by server-only; lint prohibits direct process.env access elsewhere in production source. .env.example documents the canonical origin. No Stage 2 service variable is required. Deployments must deliberately set the real HTTPS origin before building metadata endpoints.

## 14. Vitest

Vitest 5.0.3 runs in Node with @/ alias resolution and includes only src/**/*.test.ts. Three meaningful suites cover result narrowing/serialization/allowlisting, exact locale validation and message parity, and safe environment validation. **27 tests pass**. No product feature tests or count-padding tests were created.

## 15. Playwright and accessibility

Playwright 1.63.0 uses Chromium with two workers and its own production next start server at 127.0.0.1:3000. It refuses to reuse an unrelated server, retains traces on failure, and uses retries only in CI. **12 tests pass**. Coverage includes default/remembered locale redirects, invalid cookie fallback, AZ/EN content and document language, canonical/hreflang metadata, bidirectional language navigation and persistence, invalid locales/routes and working home links, keyboard skip access, reduced-motion behavior, no-JavaScript navigation, robots and sitemap.

Valid-page browser console errors and page errors are asserted absent; 404 tests assert no page errors. Final server output contained normal startup only. Expected 404 network responses are not treated as application exceptions. Semantic main/nav/headings, accessible link names, native buttons, visible focus, document language and reduced motion form the accessibility baseline; this is not a full accessibility certification. Error boundaries compile, but no public exception-injection route was introduced.

## 16. CI and SEO

.github/workflows/ci.yml runs on Linux for pushes and pull requests: npm ci, typecheck, lint, format check, unit tests, production build, Chromium installation and smoke tests. It uses read-only repository permissions and uploads failure traces. All steps genuinely fail the job on error. No deployment, database or migration step exists. The hosted GitHub job has not been run from this uncommitted working tree; equivalent commands were executed locally on Windows.

Metadata uses validated metadataBase, localized titles/descriptions, canonical URLs, AZ/EN alternates and x-default AZ. Sitemap includes only the two public foundation URLs with alternates. Robots permits those exact paths and otherwise disallows crawling, requiring future public pages to be added deliberately. Future authenticated/admin surfaces remain excluded; robots is not authorization.

## 17. Commands executed

Git safety and inspection: git branch --show-current; git status --porcelain; git rev-parse HEAD; git ls-files; git show HEAD:package.json; git diff --check; git diff --shortstat; final status and boundary/remnant searches.

Dependency work: npm view queries and official documentation checks; npm install (including no-save and package-lock-only retries); npm update --package-lock-only; npm ci; npm audit --json; npm audit --omit=dev --json; npx shadcn@4.21.4 add button --yes / --help / --view and explicit Tailwind-v4 registry inspection; npx playwright install chromium.

Verification: npm run format; npm run typecheck; npm run lint; npm run format:check; npm run test:run; npm run build; npm run build -- --webpack (diagnostic); npm run test:e2e. Earlier failing runs were repaired and rerun; only the final results below are completion evidence. The final E2E invocation removed the command runner's conflicting NO_COLOR flag from that process environment; no application warning was suppressed.

## 18. Exact final gate results

| Gate                            | Exit       | Result                                                                                    |
| ------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| npm ci                          | 0          | 434 packages installed from lock; audit caveat below                                      |
| npm run typecheck               | 0          | Next route types generated; strict tsc passed                                             |
| npm run lint                    | 0          | 0 errors, 0 warnings; max-warnings=0                                                      |
| npm run format:check            | 0          | All matched files use Prettier style                                                      |
| npm run test:run                | 0          | 3 suites, 27 tests passed                                                                 |
| npm run build                   | 0          | Next 16.4.0 Webpack production compilation, TypeScript, prerendering and traces completed |
| npm run test:e2e                | 0          | 12 Chromium tests passed in 12.5s                                                         |
| git diff --check                | 0          | No whitespace errors                                                                      |
| Legacy domain boundary searches | No matches | Removed domain trees cannot cross-import                                                  |
| Production dependency audit     | 0          | 0 vulnerabilities                                                                         |

The build exposes only /_not-found, /[locale], /[locale]/[...rest], /robots.txt, /sitemap.xml and the locale proxy. Locale pages are dynamically server-rendered; robots/sitemap are prerendered. Final code gate runs emitted no lint/typecheck/build warnings. A formatting-only documentation report was added after the code gates and the final format check is rerun for it.

## 19. Warnings and unresolved issues

- Full npm audit reports **5 high-severity development-tooling package findings**, all one unpatched braces/micromatch/fast-glob chain under @next/eslint-plugin-next and eslint-config-next. braces 3.0.3, micromatch 4.0.8 and fast-glob 3.3.3 are their current stable releases; no patched stable chain is available. npm's forced fix proposes an incompatible lint-config downgrade. Production-only audit reports zero findings.
- ESLint 9.39.5 is pinned to satisfy Next's bundled React/import/accessibility plugin peer ranges; npm has marked this ESLint major deprecated. ESLint 10 caused peer conflicts. Revisit when those supported ranges advance. No lint rule was disabled to hide warnings.
- Turbopack PostCSS worker startup failed on this Windows host, including outside sandbox. Supported Webpack dev/build scripts are used consistently. next-intl's SWC 1.16.13 native cache loader rejected host ACLs; compatible stable 1.16.0 is pinned and clean installation/gates pass.
- shadcn's current registry Button was inspected through CLI generation. The automatic add hit Windows/npm issues and attempted unnecessary cn/radix-ui packages. The generated primitive was applied with the local cn utility, the narrow @radix-ui/react-slot package, semantic colors and explicit focus styles. No extra full Radix aggregate or cn package was retained.
- An initial broad cleanup was rejected by automatic approval review. After separate source/asset/tool inspection, the narrower authorized cleanup succeeded. Nothing remains blocked.
- Final visual design, full accessibility audit, runtime exception-injection testing and execution of the hosted Linux CI job are outside this local foundation verification.

## 20–21. Git diff and final status

Tracked-file diff summary at completion:

```text
712 files changed, 6474 insertions(+), 66001 deletions(-)
```

Git's diff summary excludes new untracked files. Full working-tree status by file: **9 modified, 703 deleted, 43 new/untracked, 0 staged**. All additions are the foundation source, test, documentation and configuration files listed above. Deletions are the inspected legacy application/assets and obsolete tools. The branch remains foundation/next-base and HEAD remains the starting commit. The working tree is intentionally dirty for human review. Nothing has been committed or merged.

## 22. Stage 2 deferrals

PostgreSQL, Drizzle ORM/Kit, schemas/migrations, Better Auth, sessions and server authorization are deferred. No login, registration, RBAC, exercise library/admin, fitness profile, biometrics, workouts/routines/execution/history, analytics, nutrition, membership, payments, store, blog system, production homepage, motion/canvas/scroll video or legacy import was implemented. No deployment occurred. Stage 1 stops here.
