# APEXPRO v2 engineering rules

This branch is the Stage 1 production rebuild: Next.js App Router, React Server Components, strict TypeScript, next-intl and Tailwind v4. Legacy source is recoverable from Git; do not restore its runtime architecture.

- Node 24 LTS, npm. Use the pinned lockfile and npm ci.
- Required gates: npm run typecheck, npm run lint, npm run format:check, npm run test:run, npm run build, npm run test:e2e (after build).
- Zero lint warnings. Do not suppress diagnostics to pass gates.
- Use @/* as the only source alias; no parent import traversal or mixed server/client barrels.
- App Router files compose UI. Keep pure application contracts in lib or future features/<domain>; server infrastructure belongs under server and must import server-only. Database implementation is deferred.
- Server Components by default. Client boundaries only for browser interaction or required error boundaries. No domain-global provider tree or browser-storage persistence.
- All visible copy belongs in both i18n/messages/az.json and en.json. Use next-intl; AZ is default, canonical locales are /az and /en.
- Semantic values live in styles/tokens.css; globals.css maps them into Tailwind v4. One brand color definition. No theme switcher or animation system in Stage 1.
- Add shadcn primitives through the CLI using components.json. Keep the primitive set minimal.
- Environment reads go through server/config/env.ts. Never expose server secrets or raw exceptions in client results.
- No speculative feature trees. Future feature modules may use domain, contracts, application, infrastructure, server and ui when needed.
- No Stage 2 database/auth implementation or fitness product features without an explicit follow-up task.
- Do not commit, merge, rebase, reset, switch branches or rewrite history unless explicitly authorized.

Historical shop documents and docs/audit describe the legacy Vite reference and are not current implementation instructions.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
