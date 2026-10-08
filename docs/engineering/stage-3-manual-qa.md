# Stage 3 local manual QA

Prepared on 2026-10-08 on `qa/stage3-manual`, based on `apexpro-v2` commit `6b3e906b6dae180020d3c022d4bb65f4ddb319a8`. The QA implementation is being finalized for integration into `apexpro-v2`; `feature/profile-biometrics` will advance to the resulting integration HEAD without Stage 4 implementation. Preexisting edits to AGENTS.md, README.md and local-development.md were preserved. No push or database reset is part of this work.

## Start and private files

The persistent development database is `127.0.0.1:55433/apexpro_dev`, with verified TLS and the existing restricted runtime role. See [local development](local-development.md) for cluster startup. Keep the original authentication secret.

```powershell
Set-Location D:\Final-React\apex-website
# Skip if PostgreSQL is already running.
& .\.stage2-local\pgsql\bin\pg_ctl.exe status -D .stage2-local/dev-data
# If stopped:
& .\.stage2-local\pgsql\bin\pg_ctl.exe start -D .stage2-local/dev-data -l .stage2-local/dev-postgres.log -w
npm run dev -- --hostname 127.0.0.1
```

Use `http://localhost:3000` in the browser, even though Next announces `127.0.0.1`. The fixed localhost origin is required for authentication. Bind only to loopback using the command above.

`.env.local` now opts into `LOCAL_EMAIL_CAPTURE=file`. The QA page and email capture require all of: `NODE_ENV=development`, this explicit opt-in, canonical origin `http://localhost:3000`, and a database URL for `127.0.0.1:55433/apexpro_dev` with `sslmode=verify-full`. Production always uses the existing Resend adapter and production configuration requirements. A production build returns 404 for `/az/qa` and `/en/qa`, even if the local flag is present.

The loopback QA auth adapter supplies one fixed local client IP because there is no ingress proxy. All local testers share the existing rate-limit bucket. Origin/CSRF checks, verification, session rules, MFA freshness and authorization still apply. This adapter cannot activate in production. Next development logging excludes auth URLs and Server Function argument logs; application security logs retain their existing redacted envelope.

Private local files are Git-ignored under `.stage2-local/manual-qa/`. Windows ACL inheritance is disabled on that directory; access is limited to the current Windows account, SYSTEM and Administrators. Files use restrictive creation modes on systems that support them. Never paste their contents into chat, logs, screenshots or Git.

- `credentials.json`: new QA account email, randomly generated password and user UUID. Open in a local editor to sign in. The password was never printed or hardcoded.
- `mail/*.json`: captured verification/reset email recipient, kind and private URL. Open in a local editor. Verification links expire after one hour and are single-use. The initial verification link has already been consumed.
- Local preparation/browser helper scripts: ignored, one-time operator tooling, not application startup tasks.

No public mailbox endpoint exists. To verify a newly registered account, open the newest matching verification file and open its `url` in the same browser. For an expired link use **Resend verification email** on the QA page. Opening a mail file does not itself verify the account.

## Account and MFA

The prepared QA account was created through `/api/auth/sign-up/email`. An unverified password login was rejected. Its captured email was consumed through `/api/auth/verify-email`, and the verified flag was checked in the development database. Only then did an explicit operator command grant `ADMIN` to that exact UUID/email. `ADMIN` is the least staff role supported by the current model; its existing permissions include more than exercises. It has no `roles.manage` permission. No SUPERADMIN was created or changed.

The reusable bootstrap is deliberately separate from registration and app startup:

```powershell
$env:NODE_ENV = 'development'
node --env-file=.env.local --conditions=react-server --import=tsx scripts/qa-grant-admin.ts USER_UUID EMAIL --grant-local-qa-admin
Remove-Item Env:NODE_ENV
```

Replace both identity arguments with the specific verified local QA identity. The command refuses missing confirmation, a wrong target environment, an inactive/unverified account, a mismatched email or an account already holding any staff role. It adds only ADMIN under the existing identity/administration locks; it never removes roles or changes last-SUPERADMIN protections. It is not a general role-management API.

A temporary real TOTP enrollment was used to verify staff access and run the existing importer. It was disabled afterward through the real MFA endpoint, which revoked sessions. The human tester subsequently completed real authentication and their own TOTP enrollment. Keep that enrollment; the instructions below also describe initial setup for a newly prepared account. No enrollment secrets or recovery codes from the temporary check were logged or persisted in QA files.

1. Open [English QA access](http://localhost:3000/en/qa) or [AZ QA access](http://localhost:3000/az/qa).
2. Read the private `credentials.json` in a local editor. Use **Sign in**, not Register, for this account.
3. Admin access should still be denied before MFA.
4. In **Enroll TOTP**, enter the account password. The private enrollment URI and recovery codes appear at the bottom of the page.
5. Scan the QR code displayed on the QA page. It is rendered locally as SVG in your browser; no secret is sent to a QR service. Alternatively, copy the **Private manual setup key** into your authenticator's manual time-based/TOTP setup. Use issuer APEXPRO, SHA-1, six digits and a 30-second period, as specified by the URI. Keep the device clock synchronized.
6. Save the recovery codes privately. In **Verify TOTP**, enter the current six-digit code. This completes enrollment and establishes staff MFA assurance. Hide enrollment details afterward.
7. For later logins, **Sign in** requests a second factor; submit the current code with **Verify TOTP**. Do not click Enroll TOTP again for an already enrolled account.
8. Staff assurance expires after 15 minutes. Reverify a current TOTP code on the QA page and retry the admin operation. A full logout/login plus TOTP also establishes a fresh session.

### Replacing an exposed pending enrollment

On 2026-10-08, the pending QA enrollment and recovery codes were reported exposed in a screenshot. Read-only checks confirmed that the enrollment was still unverified and MFA had not been enabled. A real password login followed by the supported `/api/auth/two-factor/enable` endpoint replaced the pending enrollment secret and recovery-code records. No direct authentication-table mutation, password reset, MFA bypass or disabled protection was used. The generated plaintext credentials were not printed or saved. The human tester subsequently enrolled and confirmed their authenticator through the legitimate flow.

For a still-unconfirmed enrollment only, sign in and select **Enroll TOTP** once to display fresh credentials for your authenticator. Better Auth replaces any previous unconfirmed setup and generates a fresh QR, manual key and recovery-code set. Use only that newest set and remove the exposed entry from your authenticator. Save the new recovery codes privately before submitting **Verify TOTP**. The QR, key, URI and recovery-code display is cleared when verification succeeds, a replacement is requested, sign-out starts or you select Hide. Do not screenshot or share any of these credentials. An already confirmed enrollment cannot be replaced by clicking Enroll TOTP; its existing authentication protections remain in force.

The replacement/confirmation regression uses an isolated child database: old pending TOTP/recovery credentials are rejected, the replacement confirms through Better Auth, and an already confirmed enrollment refuses replacement. The real QA account is now enrolled, as confirmed by the human tester. AZ/EN QR checks used mocked fake data and an independent local decoder; manual-key entry, zero external requests and display clearing passed. The renderer is pinned as `qrcode.react@4.2.0`; no production configuration was changed.

## Content and publication

The existing importer ran with the real verified account/session and fresh TOTP assurance: dry run, apply, then a second apply. Six candidates were created; the second apply reported all six as existing and did not overwrite edits:

- `bodyweight-squat`
- `push-up`
- `forearm-plank`
- `dumbbell-romanian-deadlift`
- `band-assisted-pull-up`
- `goblet-squat`

All six were imported as unapproved drafts, without automatic publication. The human tester subsequently edited, validated and published Goblet Squat, and confirmed it appears in the public Exercise Library. The other five candidates remain available for draft review; local QA approvals are not professional scientific sign-off.

Publication still requires the existing saved-content checks. For local workflow testing, append to the selected draft's provenance: **Local development QA workflow approval only. No professional scientific, clinical or native-language editorial sign-off is claimed. Do not promote this approval to production.** Review the fields and check the approval boxes only for this local test. Keep existing provenance and sources. No publication validation was bypassed, and no production content was touched.

## Ordered human QA checklist and remaining follow-up

Completed by the human tester: real QA authentication, TOTP enrollment, draft editing, validation and publication, and Goblet Squat appearing in the public library. The checklist below remains the full reproducible workflow. Further AZ/EN detail review, search/filter combinations, archiving/public removal, logout and ordinary-account denial checks remain follow-up work unless separately recorded by the tester. Do not repeat registration or enrollment for the existing account.

1. **Verification:** for an additional ordinary test account, Register on `/en/qa`, confirm login fails before verification, retrieve the captured link locally, open it and then sign in. This account receives no staff privileges. Sign out before switching accounts.
2. **QA administrator:** sign in with the prepared account and verify its existing TOTP. For a new account only, enroll as above. Confirm access is denied before MFA and allowed afterward.
3. **Admin list:** open [English management](http://localhost:3000/en/admin/exercises) or [AZ management](http://localhost:3000/az/admin/exercises). Expect the six imported exercises, with Goblet Squat published after the completed human check. Click `goblet-squat` for a useful equipment-filter test.
4. **Draft editor:** the prepared goblet squat is at [EN editor](http://localhost:3000/en/admin/exercises/aa1847dd-f4f5-47de-aa7e-bc6732c03f4c) or [AZ editor](http://localhost:3000/az/admin/exercises/aa1847dd-f4f5-47de-aa7e-bc6732c03f4c). Check AZ/EN names, descriptions, ordered instructions, cautions, movement/tracking/resistance, primary/secondary muscles, required equipment alternatives, optional equipment, source URLs and provenance. Save one change and confirm it persists after reload. Saving changes leaves the exercise a draft.
5. **Publication checks:** click **Validate saved content** before approval and confirm missing approvals are reported. Add the QA-only provenance note, review/check both translation approvals and editorial approval, then **Save draft changes**. Validate again. Validation and publication read saved content; unsaved changes do not count. Click **Publish saved content** once eligible.
6. **Public details:** open [EN goblet squat](http://localhost:3000/en/exercises/goblet-squat) and [AZ goblet squat](http://localhost:3000/az/exercises/goblet-squat). Expect the selected exercise's language and metadata. Draft URLs for the other exercises should return 404.
7. **Search and filters:** open [EN library](http://localhost:3000/en/exercises) and [AZ library](http://localhost:3000/az/exercises). Search by the displayed translated name. For goblet squat, try `equipment=dumbbell`, `equipment=kettlebell`, `muscle=quadriceps` and `tracking=load_reps`; combine filters, reload and use Reset. A nonsense search shows no-match guidance. A zero-published, unfiltered library shows the separate empty-catalog guidance.
8. **Archiving:** return to the editor and click **Archive exercise**. Reload both public libraries and details; the exercise should disappear and the detail URL should return 404. With no other publications, the unfiltered library returns to its empty-catalog state. An archived exercise can be edited but remains archived under the existing workflow.
9. **Logout/authorization:** use **Sign out** on the QA page. Revisit list and editor; expect a sign-in alert and no editable content. Repeat with an ordinary verified account and expect permission denial. Public browsing remains available. An admin page may return HTTP 200 containing the denial alert; assess content access, not only HTTP status.
10. **Finish:** leave the selected exercise archived, sign out and record observations separately. Do not copy local QA approvals or credentials into production.

## Limits and verification

This is local QA enablement with the human-completed checks recorded above; the remaining manual checks and professional scientific content review are not claimed complete. The QA page is a small development console, not a production authentication product: it provides registration, resend, password login, TOTP enrollment/verification and logout; it does not add a full recovery/password-reset UI or account-role administration. Resend remains unconfigured. The outbox captures messages only on the guarded development target. Running `npm start` instead of `npm run dev` intentionally disables these local facilities.

Browser regression publication/archive testing uses isolated test child databases, not `apexpro_dev`. No production system or base test database was reset. The separate test TLS certificate expires on 2026-10-15; renew it before future isolated browser runs after expiry.

| Executed check                   | Final result                                                                                                                                                                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                         | Passed; lockfile unchanged. npm reported five preexisting high-severity advisories in the broader dependency tree. No dependency upgrades or forced fixes.                                                                                |
| `npm run typecheck`              | Passed                                                                                                                                                                                                                                    |
| `npm run lint`                   | Passed, zero warnings                                                                                                                                                                                                                     |
| `npm run format:check`           | Passed                                                                                                                                                                                                                                    |
| `npm run test:run`               | Passed, 83 tests, including eight local-capture safety tests                                                                                                                                                                              |
| `npm run build`                  | Passed                                                                                                                                                                                                                                    |
| `npm run test:e2e` after build   | Passed, 16 foundation and 8 catalog browser tests; includes production QA-page denial and isolated publication/archive workflow                                                                                                           |
| `npm run test:integration`       | Passed, 112 tests in disposable isolated child databases, including pending TOTP replacement and legitimate confirmation                                                                                                                  |
| Persistent development readiness | Real registration, unverified-login denial, captured-email verification, password login, pre-MFA denial, TOTP enrollment/verification, TOTP login challenge, admin list/editor/validation, CSRF denial and logout/anonymous denial passed |
| Public development library       | AZ/EN empty-catalog and no-match states rendered with and without JavaScript; clean browser run reported zero runtime errors                                                                                                              |
| Importer                         | Dry run, apply and repeat apply passed; six drafts created, repeat skipped all existing records                                                                                                                                           |
| Local bootstrap                  | Repeat staff grant, production activation and test activation refused                                                                                                                                                                     |
| Final development state          | Human tester confirmed QA authentication and TOTP enrollment, draft editing/validation/publication and Goblet Squat in the public library; remaining checks are listed above                                                              |

An initial unit-test invocation hit the execution sandbox's temporary-module limitation; it passed when rerun on the host. During implementation, a Next request-wrapper incompatibility and a strict optional-property type error were fixed before the successful final gates. A clean final browser readiness run passed after correcting its validation-label expectation. These automated checks do not replace the human checklist above.
