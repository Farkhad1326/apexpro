# Stage 1 decisions

## Framework and boundaries

Next.js 16.4.0 and React 19.3.0 are pinned stable releases. Integration follows the [Next App Router installation guide](https://nextjs.org/docs/app/getting-started/installation), [next-intl routing setup](https://next-intl.dev/docs/routing/setup) and [shadcn Next installation](https://ui.shadcn.com/docs/installation/next). Next 16 uses src/proxy.ts. No experimental framework settings are enabled.

Development and production builds explicitly use Next's supported Webpack path. Turbopack's PostCSS worker exited before connecting on the implementation Windows host, including outside its sandbox. The Next framework version remains unchanged. next-intl's SWC dependency is pinned through an override to compatible stable 1.16.0: 1.16.13's compressed native carrier rejected this host's cache ACLs. Re-evaluate the override when the upstream Windows loader issue is resolved.

TypeScript 5.9.3 and ESLint 9.39.5 match the peer ranges of the bundled Next lint plugins. npm reports ESLint 9 as deprecated; ESLint 10 currently conflicts with those plugins' peer declarations. This is a development-tooling maintenance issue, not a suppressed lint diagnostic. The remaining full audit findings are the unpatched braces dependency chain in Next's ESLint tooling; the production-only audit has zero findings. Do not apply npm audit fix --force, which proposes an incompatible Next lint-config downgrade.

The top-level server layout owns the document and obtains the locale from next-intl request configuration. It supports default-language root 404s without relying on a dynamic locale root layout. The nested locale layout independently validates the URL locale before rendering. Root and localized missing-route handling are explicit; a catch-all route calls notFound for localized unknown paths. Rendering is dynamic in Stage 1; no static-generation promise is made. Keep future per-page canonical metadata out of shared layouts to avoid inheriting the homepage canonical on new routes.

The nonlocalized root 404 uses next/link with a server-generated localized pathname. It must not use the provider-dependent next-intl Link because no locale provider survives validation of an invalid URL locale.

Only required error recovery and next-intl navigation hydration use client interaction. Server pages pass through the narrow next-intl provider as server children; the provider does not turn their implementation into client code. No credentials are passed to it. Future infrastructure modules must import server-only. Keep application contracts framework-independent and serializable, and enforce future authorization at the server boundary.

## Environment and errors

The pure Zod schema accepts an HTTP(S) origin only, without credentials, path, query or fragment. Server configuration reads PUBLIC_SITE_URL once through that schema. Missing values default to localhost to avoid requiring undeployed services. Malformed values fail explicitly without echoing their contents. Production deployments must set the real HTTPS origin; metadata routes use that value at build time.

Error/result helpers allow only the eight approved codes. Field values should be stable error identifiers, localized by consumers. Extra top-level exception fields are discarded by the failure helper. Callers must still avoid putting sensitive material into approved fields. Error boundaries display safe translated copy, never raw Error.message, stack or digest. Global recovery works without assuming a layout/provider survived; its initial fallback language is AZ.

## Verification scope

Vitest exercises pure result serialization, locale validation/message parity and environment validation. Playwright tests production HTTP routes and statuses, browser console errors, locale navigation/cookies, document language, metadata, SEO endpoints, keyboard skip access, reduced motion and no-JavaScript rendering. CI runs the same commands on Linux. Tests do not claim full accessibility certification or product flow coverage. Runtime exception injection is deliberately not exposed through a public test route.

## Legacy removal

The old src tree was inspected before removal: its app shell, domain contexts, localStorage services, dictionaries, UI primitives, seed data and feature media all belonged to the Vite reference. public held only legacy exercise/store seed images. The Vite configuration, HTML entry, Tailwind configuration, obsolete product-folder script and .21st source-bound design configuration were removed. Historical shop and audit documentation is retained. Git preserves the full reference application at the recorded starting commit; no parallel legacy runtime remains in this branch.

## Next stage

Stage 2 owns database connectivity, schema/migrations, authentication, sessions and authorization. Add feature directories only when concrete work needs them. Product features, final visual design, observability integration and deployment remain outside this foundation task.
