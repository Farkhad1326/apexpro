# APEXPRO v2 — persistence and identity foundation

APEXPRO is undergoing a production rebuild as a modular monolith. This branch adds the Stage 2 persistence and identity foundation to Stage 1. The tiny homepage verifies routing, localization, server rendering and semantic styling; it is not the production homepage.

## Runtime and setup

Use Node.js **24.12.0** (24 LTS) and npm **11.6.2**, as recorded in .nvmrc and package.json. All direct dependencies are pinned; commit the npm lockfile during human review.

```sh
npm ci
# Optional: copy .env.example to .env.local
npm run dev
```

Open http://localhost:3000. PUBLIC_SITE_URL defaults to that origin; set it to the actual HTTPS origin before a production build. It is server-only despite its name and is deliberately not prefixed NEXT_PUBLIC_. Public foundation pages and builds require no database/auth credentials. Authentication requires the server configuration described below.

## Quality commands

| Command              | Purpose                                             |
| -------------------- | --------------------------------------------------- |
| npm run dev          | Next development server                             |
| npm run build        | Production build                                    |
| npm run start        | Serve the production build                          |
| npm run typecheck    | Generate Next route types and run strict TypeScript |
| npm run lint         | Next/React/TypeScript ESLint; warnings fail         |
| npm run format       | Apply Prettier                                      |
| npm run format:check | Check formatting                                    |
| npm test             | Vitest watch mode                                   |
| npm run test:run     | Run pure foundation and identity tests              |
| npm run test:e2e     | Playwright Chromium smoke tests against production  |

Before E2E testing, run npm run build and npx playwright install chromium. On Linux use npx playwright install --with-deps chromium. Playwright starts and stops its own production server on 127.0.0.1:3000; keep that port free. Its canonical metadata assertions use the documented local PUBLIC_SITE_URL (http://localhost:3000). CI supplies it explicitly.

CI on Linux runs npm ci, typecheck, lint, formatting, unit tests, PostgreSQL migrations/integration tests, production dependency audit, production build and Playwright. Failure traces are retained as artifacts. There is no deployment job.

The dev/build scripts use Next's supported Webpack bundler for reproducible Windows execution. A compatible SWC patch is pinned for next-intl's plugin. See the engineering decisions below for tooling compatibility and the documented development-only audit findings.

## Locale behavior

- Canonical public routes are /az and /en; the default is Azerbaijani.
- / redirects to a valid APEXPRO_LOCALE cookie, otherwise /az. Accept-Language does not override the default at /.
- Explicit locale navigation updates the next-intl cookie. Invalid remembered values fall back to AZ.
- Unsupported locale prefixes return HTTP 404 without rewriting to a valid locale. Unknown localized paths show localized 404 content; nonlocalized failures use AZ.
- next-intl routing and navigation share one configuration. HTML lang, titles, canonical URLs, AZ/EN alternates and sitemap entries match the active locale.

## Architecture

```text
src/
  app/                  App Router layouts, minimal page, errors, SEO endpoints
  components/ui/        CLI-generated shadcn Button
  db/                   Server-only PostgreSQL client and identity schema
  i18n/                 Typed locale config, navigation and tiny AZ/EN messages
  lib/                  Pure identity/policies, results, environment schema, utilities
  server/               Auth adapter, identity services/repository, email, logs, config
  styles/               Semantic tokens and Tailwind v4 mapping
  proxy.ts              Locale routing and safe root redirect
 tests/e2e/             Production smoke suite
 tests/integration/     Real PostgreSQL identity/security flows
 drizzle/               Committed SQL and schema snapshots
```

Layouts and pages are Server Components. next-intl's client provider receives only Error messages for the localized error boundary; it holds no domain state. Framework error boundaries are Client Components. The global boundary has a provider-independent dictionary fallback and never displays exception details. The Button supports both a semantic native button and Radix composition.

TypeScript enables strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes and noEmit. The only source alias is @/*. Pure code can be unit-tested without a Next runtime. Server infrastructure imports server-only so accidental browser imports fail at build time. Environment access outside the validated configuration module is lint-restricted.

The Result<T> convention discriminates ok:true/data from ok:false/error. Public errors contain an allowlisted language-independent code, optional field error codes and request ID. Map codes to localized UI at presentation boundaries. Never return exceptions, SQL, secrets or provider responses. Stage 2 logs only a safe allowlisted server envelope.

styles/tokens.css owns semantic values, including one brand color, surfaces, borders, status, focus, radii and motion duration. globals.css exposes Tailwind utilities. Light and .dark scopes exist without a theme provider or switching UI. Values are temporary foundation choices, not final visual approval. Native landmarks, a keyboard skip link, visible focus, correct language and reduced-motion overrides establish the accessibility baseline.

Only the two public foundation URLs appear in the sitemap. robots allows those exact paths and otherwise disallows crawling; future public pages must deliberately extend this policy. Authenticated/admin pages must never be added to the public sitemap and will require server authorization and noindex metadata when implemented. Robots is not access control.

See [engineering decisions](docs/engineering/foundation.md). Historical SHOP_DESIGN.md, SHOP_README.md and docs/audit remain reference documents describing the former Vite app. That app and its media are recoverable at Git commit 65be4880b38083d14085e7d283f609950625b4f1. They are not compiled or shipped by the new runtime. Vitest may use Vite internally as a development-only test dependency; application execution uses Next exclusively.

## Stage 2 backend and deferred work

Stage 2 implements PostgreSQL, Drizzle migrations, Better Auth, Argon2id credentials, verification/reset, database sessions, trusted Actors, explicit roles/permissions, staff MFA, durable rate limiting, safe logging and real PostgreSQL tests. See [identity engineering guide](docs/engineering/identity-foundation.md) for architecture, security behavior, environment variables and limitations.

Additional commands:

| Command                  | Purpose / connection                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| npm run db:generate      | Generate SQL from schema; no connection                                      |
| npm run db:check         | Check migration metadata; no connection                                      |
| npm run db:migrate       | Apply migrations using DATABASE_DIRECT_URL only                              |
| npm run test:integration | Real PostgreSQL using DATABASE_TEST_URL only; creates/drops a fresh child DB |

Start the pinned local PostgreSQL service with `docker compose -f compose.test.yml up -d --wait`. Set DATABASE_TEST_URL as shown in the engineering guide, then run the integration suite. Shell commands require explicit environment variables; Next application commands load .env.local. No migration runs at startup or build. CI includes migrations and PostgreSQL integration tests.

Fitness product domains, real auth/settings UI, role-administration UI, production homepage, payments, media, legacy import and Stage 3 remain deferred. No cloud resources or production admin credentials are created.
