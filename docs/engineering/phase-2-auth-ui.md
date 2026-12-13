# Phase 2 — Production Auth & Account Security UI

## Scope & Branch Baseline

- **Base commit (Stage 6 integration tests):** `f4e39d58bdab8c8ccd89cbba5429a4acf32c59bc` on `feature/s6f-start-resume-ui`
- **Active branch:** `feature/phase2-auth-ui`
- **Server auth / schema / migration modifications:** None. All flows consume only the existing allowlisted `/api/auth/[...all]` endpoints (`src/server/auth/http.ts`) and read non-sensitive account state under the existing identity lock.

## Implemented Routes

| Route                        | Access                                                                | Rendering & Headers                                                                                              | Capabilities                                                                                                                                                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/{locale}/sign-in`          | Public (redirects active verified `Actor` to sanitized `returnTo`)    | `force-dynamic`, `robots: noindex/nofollow`, `Cache-Control: private, no-store, max-age=0`                       | Email + password sign-in, show/hide toggle, inline TOTP 2FA & backup-code recovery step, allowlisted status notices, full-document post-auth navigation                                                                                                                                                                              |
| `/{locale}/sign-up`          | Public (redirects active verified `Actor` to `/{locale}/my-programs`) | `force-dynamic`, `robots: noindex/nofollow`, `Cache-Control: private, no-store, max-age=0`                       | Name, email, 12–128 char password + confirmation, memory cleanup on success, verification prompt with resend action                                                                                                                                                                                                                  |
| `/{locale}/verify-email`     | Public                                                                | `force-dynamic`, `robots: noindex/nofollow`, `Cache-Control: private, no-store, max-age=0`                       | Precedence-hardened query resolution (`error` and `token` evaluated before `verified=1`), mount-time `?token=` URL scrubbing, explicit single-use confirmation with transient (`0`/`429`/`5xx`) retry retention, non-enumerating resend form                                                                                         |
| `/{locale}/reset-password`   | Public                                                                | `force-dynamic`, `robots: noindex/nofollow`, `Cache-Control: private, no-store, max-age=0`                       | Non-enumerating reset request form (no token) and confirm new-password form (`?token=...`) with immediate mount-time URL token scrubbing and clean URL preservation on error or completion                                                                                                                                           |
| `/{locale}/profile/security` | Private owner-only (`ProfileShell` + `PrivateBoundary`)               | `force-dynamic`, `robots: noindex/nofollow`, covered by `/:locale/profile/:path*` `private, no-store, max-age=0` | Non-sensitive security overview, Change Password, TOTP 2FA setup (QR + copyable manual secret + `otpauth://` URI + one-time backup codes with `role="alert"` copy errors, in memory only) & activation, 15-minute MFA renewal (`maxLength={12}` TOTP inputs), backup code regeneration, Disable 2FA, Sign out & Sign out all devices |

## Allowlisted `/api/auth/*` Endpoints Consumed

All client requests flow through `src/features/auth/ui/auth-client.ts` -> `authFetch` (`src/lib/auth-transition.ts`) with `credentials: "same-origin"` and `cache: "no-store"`:

1. `POST /api/auth/sign-in/email`
2. `POST /api/auth/sign-up/email`
3. `POST /api/auth/send-verification-email`
4. `GET /api/auth/verify-email`
5. `POST /api/auth/request-password-reset` (email links route through existing `GET /api/auth/reset-password/:token`)
6. `POST /api/auth/reset-password`
7. `POST /api/auth/change-password`
8. `POST /api/auth/two-factor/enable`
9. `POST /api/auth/two-factor/verify-totp` (never sends `trustDevice: true`)
10. `POST /api/auth/two-factor/verify-backup-code` (never sends `trustDevice: true`)
11. `POST /api/auth/two-factor/disable`
12. `POST /api/auth/two-factor/generate-backup-codes`
13. `POST /api/auth/sign-out`
14. `POST /api/auth/revoke-sessions`

## Preserved Security Invariants

- **Strict Safe Redirects:** `sanitizeReturnTo` in `src/features/auth/domain/contracts.ts` accepts only same-origin relative paths under `/${locale}/`, safely percent-decodes pathnames (rejecting malformed percent-encoding, decoded traversal, and encoded auth-loop bypasses like `/en/%73ign-in`), and blocks protocol-relative URLs, external schemes, backslashes, control chars, auth loop routes, and `/api/` paths.
- **Full-Document Auth Boundaries & Public DB-Free Homepage:** `(marketing)/page.tsx` renders purely public/DB-free full-document `<PrivateLink>` entry links (`/sign-in`, `/exercises`, `/programs`), and `AuthShell` uses `<PrivateLink>` exclusively so Next.js never prefetches `private, no-store` auth routes or soft-navigates across private boundaries. `optionalPublicActor()` on `/sign-in` and `/sign-up` short-circuits to `null` before touching PostgreSQL unless an exact Better Auth session cookie (`better-auth.session_token` or `__Secure-better-auth.session_token`) is present.
- **Mount-Time Token Scrubbing, Query Precedence & Dev-Log Hygiene:** `VerifyEmailView` and `ResetPasswordForm` capture `?token=` into ephemeral React state and scrub the query string via `window.history.replaceState` immediately on mount without auto-consuming single-use tokens on `GET`. `resolveVerifyEmailQuery` evaluates `error` and `token` ahead of `verified=1` so error redirects never display false verification success. `next.config.ts` ignores `/\/(verify-email|reset-password)/` alongside `/\/api\/auth\//` in development request logging.
- **Zero Browser Storage:** Passwords, tokens, TOTP secrets, backup codes, and private account state are kept strictly in React memory; zero `localStorage`, `sessionStorage`, or `IndexedDB` usage (asserted in `src/features/auth/ui/auth-forms.test.ts`).
- **Session, Same-Tab Redirect & Cross-Tab Synchronization:** Every auth mutation uses `authFetch` to broadcast `apexpro-auth-transition` and post-auth transitions call `completeAuthNavigation` (`window.location.assign`). Session-destroying actions in `SecurityPanel` coordinate via `beginAuthRedirect()` / `clearAuthRedirect()` (`src/lib/auth-transition.ts`, with a 5-second safety fallback) so `PrivateBoundary` conceals private content immediately (`hidden inert`) without calling `window.location.reload()` over the intentional redirect, while preserving 100% of cross-tab invalidation guarantees.
- **Single-Flight Submission Locks & Transient Retry:** All auth forms guard async handlers synchronously with `useRef` single-flight locks to prevent same-tick double-submits. `VerifyEmailView` retains the unconsumed verification token in React memory on transient failures (`status === 0`, `429`, `>= 500`) for in-place retry while clearing it on success or terminal `4xx` responses.
- **Server-Authoritative Revocation & Fresh MFA:** Changing password or disabling 2FA revokes all user sessions server-side and redirects cleanly to `/{locale}/sign-in`. Disabling 2FA or regenerating backup codes respects the 15-minute `mfaVerifiedAt` server requirement and surfaces inline TOTP renewal when stale. Current-password errors distinguish `invalidCurrentPassword` (change password) from `wrongCurrentPassword` (2FA/backup-code flows).
- **Non-Sensitive Server Projection:** `src/features/auth/server/security-state.ts` (`server-only`) revalidates the `Actor` under `lockIdentity` and exposes only `email`, `displayName`, `twoFactorEnabled`, `mfaFresh`, and `isStaff`.
- **Scoped Translations & No Indexing:** All auth pages set `robots: { index: false, follow: false }` and pass only `{ Auth: messages.Auth }` to client components. Locale switcher links in `AuthShell` preserve only non-sensitive pathnames (never `?token=`).

## Verification Results

All six verification gates passed under isolated Node `v24.22.1` (`D:\Tools\node-v24.22.1-win-x64`):

- `npm run typecheck` — passed (`0` errors)
- `npm run lint` — passed (`eslint . --max-warnings=0`, `0` errors, `0` warnings)
- `npm run format:check` — passed (`All matched files use Prettier code style!`)
- `npm run test:run` — passed (`31` test files, `398` tests passed, including `49` unit tests in `src/features/auth/domain/contracts.test.ts`, `8` server gating tests in `src/features/auth/server/security-state.test.ts`, and `18` AZ/EN SSR, boundary, precedence, and hygiene tests in `src/features/auth/ui/auth-forms.test.ts`)
- `npm run build` — passed (`next build --webpack` compiled cleanly with safe build-only env values on unused port `1`, `https://example.invalid`, `AUTH_IP_HEADER=x-real-ip`, `EMAIL_FROM=no-reply@example.invalid`; all 5 auth/security routes rendered as dynamic `ƒ`)
- `git diff --check` — passed (`0` issues)
