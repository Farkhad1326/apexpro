# APEXPRO v2 — exercise catalog

APEXPRO is undergoing a production rebuild as a modular monolith. Stage 3 adds a PostgreSQL-backed AZ/EN Exercise Catalog and protected management workflows to the Stage 1/2 foundations. The tiny homepage verifies infrastructure and links to the library; it is not the production homepage.

## Runtime and setup

Use Node.js **24.12.0** (24 LTS) and npm **11.6.2**, as recorded in .nvmrc and package.json. All direct dependencies are pinned; commit the npm lockfile during human review.

```sh
npm ci
# Backend routes also require local PostgreSQL and .env.local; see guide below.
npm run dev
```

Open http://localhost:3000. PUBLIC_SITE_URL defaults to that origin; set it to the actual HTTPS origin before a production build. It is server-only despite its name and is deliberately not prefixed NEXT_PUBLIC_. Public foundation pages and builds require no database/auth credentials. The Exercise Library requires database/auth configuration even for anonymous reading. See the [local development guide](docs/engineering/local-development.md) for persistent Windows PostgreSQL, startup, migrations and test isolation. Authentication requires the server configuration described below.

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

Before E2E testing, run npm run build and npx playwright install chromium. On Linux use npx playwright install --with-deps chromium. The foundation suite uses 127.0.0.1:3000 and canonical PUBLIC_SITE_URL http://localhost:3000. The catalog suite starts a separate production server behind a localhost HTTPS test proxy on ports 3001/3443, with isolated PostgreSQL and TLS fixtures described in the Stage 3 guide. Keep all three ports free. CI configures the disposable test TLS setup explicitly.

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
  features/exercises/   Catalog domain, server workflows/repository and localized UI
  i18n/                 Typed locale config, navigation and tiny AZ/EN messages
  lib/                  Pure identity/policies, results, environment schema, utilities
  server/               Auth adapter, identity services/repository, email, logs, config
  styles/               Semantic tokens and Tailwind v4 mapping
  proxy.ts              Locale routing and safe root redirect
 tests/e2e/             Production smoke suite
 tests/catalog-e2e/     Real PostgreSQL and staff-MFA catalog browser workflows
 tests/integration/     Real PostgreSQL identity/security flows
 drizzle/               Committed SQL and schema snapshots
```

Layouts and pages are Server Components. next-intl's client provider receives only Error messages for the localized error boundary; it holds no domain state. Framework error boundaries are Client Components. The global boundary has a provider-independent dictionary fallback and never displays exception details. The Button supports both a semantic native button and Radix composition.

TypeScript enables strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes and noEmit. The only source alias is @/*. Pure code can be unit-tested without a Next runtime. Server infrastructure imports server-only so accidental browser imports fail at build time. Environment access outside the validated configuration module is lint-restricted.

The Result<T> convention discriminates ok:true/data from ok:false/error. Public errors contain an allowlisted language-independent code, optional field error codes and request ID. Map codes to localized UI at presentation boundaries. Never return exceptions, SQL, secrets or provider responses. Stage 2 logs only a safe allowlisted server envelope.

styles/tokens.css owns semantic values, including one brand color, surfaces, borders, status, focus, radii and motion duration. globals.css exposes Tailwind utilities. Light and .dark scopes exist without a theme provider or switching UI. Values are temporary foundation choices, not final visual approval. Native landmarks, a keyboard skip link, visible focus, correct language and reduced-motion overrides establish the accessibility baseline.

The sitemap includes public foundation and AZ/EN library entry pages. robots additionally allows library detail paths; dynamic exercise details are not enumerated in the static sitemap. Management pages enforce server authorization, use noindex metadata and stay out of public discovery. Robots is not access control.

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

Stage 3 implements the localized Exercise Catalog at `/az/exercises` and `/en/exercises`, with protected management at `/{locale}/admin/exercises`. See the [Stage 3 implementation report and operational guide](docs/engineering/stage-3-completion.md) for schema, source review, safe draft import, the legacy/media assessment and exact verification results. The complete `npm run test:e2e` gate now also requires an isolated TLS-enabled test database and localhost certificates; its setup is documented there. `npm run exercises:import -- USER_UUID SESSION_UUID --dry-run` previews the six editorial candidates using a real staff MFA session; `--apply` inserts drafts without publishing them.

Other fitness product domains, polished auth/settings UI, role-administration UI, production homepage, payments and media infrastructure remain deferred. No cloud resources or production admin credentials are created.
