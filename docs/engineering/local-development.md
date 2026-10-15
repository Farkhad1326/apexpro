# Local APEXPRO development

## Configured Windows environment

Verified on `feature/profile-biometrics`, 2026-10-08, with Node 24.12.0, npm 11.6.2 and PostgreSQL 17.11. The homepage needs no backend configuration. `/az/exercises` and `/en/exercises` call the server database factory, which requires both `DATABASE_URL` and `AUTH_SECRET`. The initial failure was a missing `.env.local`, followed by the absence of any development database. No application change was needed.

The existing `.stage2-local/pgsql/bin` PostgreSQL distribution is reused. Development has its own persistent cluster in `.stage2-local/dev-data`, database `apexpro_dev`, listening only on `127.0.0.1:55433`. The existing test cluster remains in `.stage2-local/data`, port `55432`, database `apexpro_test`; its data and security configuration were not changed. Do not point the application or migration command at that test database. `compose.test.yml` uses disposable tmpfs storage and is for tests, not persistent development.

`.env.local` contains generated credentials and a random authentication secret. Both `.env.local` and `.stage2-local/` are Git-ignored. Windows ACLs on `.env.local`, `dev-data` and `dev-tls` restrict access to the current Windows user, SYSTEM and Administrators. Never print, paste, commit or share their contents. The development runtime role `apexpro_dev` is not a superuser and cannot create roles or databases; it has table DML and sequence access. `apexpro_dev_owner` owns the dedicated local cluster and is used only for migrations/provisioning. It is a local bootstrap superuser, not a production role design.

PostgreSQL requires SCRAM passwords and TLS for every TCP connection. Both development URLs use `sslmode=verify-full` and the local certificate as `sslrootcert`; certificate validation is enabled. The separate development certificate/key live in `.stage2-local/dev-tls` and expire on 2027-10-08. Renew them before expiry, preserving TLS verification. If moving the checkout, update absolute certificate paths in `.env.local` and `dev-data/postgresql.conf`. Local application HTTP is the existing supported development mode; production HTTPS, secure cookies and trusted-ingress checks remain enforced by application configuration.

## Start in future sessions

Use a normal host PowerShell terminal, rather than a restricted execution sandbox that cannot open local sockets:

```powershell
Set-Location D:\Final-React\apex-website
node --version
npm --version
# Install on a fresh checkout or after lockfile changes; no lockfile regeneration.
npm ci

# If status says already running, skip start.
& .\.stage2-local\pgsql\bin\pg_ctl.exe status -D .stage2-local/dev-data
& .\.stage2-local\pgsql\bin\pg_ctl.exe start -D .stage2-local/dev-data -l .stage2-local/dev-postgres.log -w

npm run dev -- --hostname 127.0.0.1
```

Open `http://localhost:3000/az/exercises` or `http://localhost:3000/en/exercises`. Next loads `.env.local` automatically. Keep the terminal running; use Ctrl+C to stop Next. PostgreSQL runs in the background and persists across application restarts. It is not installed as a Windows service, so start it again after a reboot. To stop only the development cluster cleanly after stopping the app:

```powershell
& .\.stage2-local\pgsql\bin\pg_ctl.exe stop -D .stage2-local/dev-data -m smart -w
```

Do not delete or reinitialize `dev-data`. Back it up before any database maintenance. No automatic migration, reset, exercise import, publication or account provisioning occurs at startup. A new development database contains bilingual taxonomy from migrations but no exercises; the localized empty-library state is expected. Publishing content still requires the existing authorized staff/MFA workflow and editorial approval.

## Variables and migrations

| Variable              | Local purpose                                                                   |
| --------------------- | ------------------------------------------------------------------------------- |
| `PUBLIC_SITE_URL`     | Canonical origin, `http://localhost:3000`                                       |
| `DATABASE_URL`        | Runtime role, `127.0.0.1:55433/apexpro_dev`, verified TLS                       |
| `DATABASE_DIRECT_URL` | Separate owner credentials, same development database, migrations only          |
| `AUTH_SECRET`         | Persisted cryptographically random secret, at least 32 characters               |
| `DATABASE_TEST_URL`   | Explicit shell configuration for the isolated test base; omitted from local env |
| `RESEND_API_KEY`      | Real email provider credentials, needed for verification/reset email delivery   |
| `EMAIL_FROM`          | Verified sender address paired with the email provider                          |
| `AUTH_IP_HEADER`      | Optional in development; production requires a trusted ingress-overwritten one  |

At the initial environment setup, email provider credentials were unavailable and verification/reset delivery was unconfigured. The subsequent [Stage 3 manual QA setup](stage-3-manual-qa.md) adds an explicitly enabled development-only private file outbox, a legitimately verified QA ADMIN account and six unapproved drafts. Follow that guide for authentication, MFA and publication testing. Resend remains unconfigured. Keep the same `AUTH_SECRET` between sessions; rotating it can invalidate encrypted authentication state.

Shell migration commands do not automatically read `.env.local`. In a dedicated PowerShell session, load only the direct URL without displaying it, verify the local target, and apply the committed chain:

```powershell
$devDirectLine = Get-Content .env.local | Where-Object { $_.StartsWith('DATABASE_DIRECT_URL=') }
$env:DATABASE_DIRECT_URL = $devDirectLine.Substring('DATABASE_DIRECT_URL='.Length)
$devTarget = [Uri]$env:DATABASE_DIRECT_URL
if ($devTarget.Host -ne '127.0.0.1' -or $devTarget.Port -ne 55433 -or $devTarget.AbsolutePath -ne '/apexpro_dev') {
  throw 'Unexpected development migration target'
}
$env:NODE_ENV = 'development'
npm run db:migrate
Remove-Item Env:DATABASE_DIRECT_URL, Env:NODE_ENV
```

All nine committed migrations (`0000`–`0008`) were applied to the verified empty development database. Runtime DML/sequence grants and owner default privileges were applied after migration; future owner-created public tables/sequences inherit those grants. No existing database was reset and no migration SQL was edited.

## Tests remain separate

The preexisting Windows test cluster can be started independently:

```powershell
& .\.stage2-local\pgsql\bin\pg_ctl.exe start -D .stage2-local/data -l .stage2-local/postgres.log -o '-p 55432 -h 127.0.0.1' -w
$env:DATABASE_TEST_URL = 'postgresql://apexpro_test:local-test-only@127.0.0.1:55432/apexpro_test'
npm run test:integration
```

Skip start if that cluster is already running. Integration tests create and clean up their own disposable child databases. They do not migrate/reset the base or use development data. Full browser tests additionally require the test TLS certificate/key. The original certificate expired on 2026-10-15; the [S6-B hotfix recovery record](stage-6-hotfix-f1.md) documents renewal through 2026-10-22 and the explicit browser trust requirement. TLS-error bypasses are no longer enabled. For this machine, use the renewed certificate/key configured in the test PostgreSQL cluster (also copied under `.stage2-local/tls`):

```powershell
$env:CATALOG_TEST_CERT = Join-Path (Get-Location) '.stage2-local/data/apexpro-catalog-test.crt'
$env:CATALOG_TEST_KEY = Join-Path (Get-Location) '.stage2-local/data/apexpro-catalog-test.key'
$env:NODE_EXTRA_CA_CERTS = $env:CATALOG_TEST_CERT
# Enroll the reviewed certificate in browser trust as documented in the recovery record.
# Stop the development server first; keep DATABASE_TEST_URL from above.
npm run build
npm run test:e2e
```

Stop Next before the build/browser gates, which need ports 3000/3001/3443 free. Never substitute development credentials into the test configuration.

## Verification and commands executed

Local provisioning used the existing `pg_ctl status/start`, read-only `psql` inventory, `initdb` with SCRAM and an ignored password file, creation of the new development role/database, and `npm run db:migrate` targeting only `127.0.0.1:55433/apexpro_dev`. Ignored one-time Python/Node helpers generated secrets and a TLS certificate, applied runtime grants, and checked database identity, migration history, TLS and public taxonomy counts. Temporary plaintext password/role-creation files were removed. Existing test-cluster files were not modified.

| Verification                        | Result                                                              |
| ----------------------------------- | ------------------------------------------------------------------- |
| `npm ci`                            | Passed; pinned lockfile unchanged                                   |
| `npm run typecheck`                 | Passed                                                              |
| `npm run lint`                      | Passed; zero lint warnings                                          |
| `npm run format:check`              | Passed                                                              |
| `npm run test:run`                  | Passed; 75 tests                                                    |
| `npm run build`                     | Passed                                                              |
| `npm run test:integration`          | Passed; 111 tests in isolated test child databases                  |
| `npm run test:e2e` after build      | Passed; 15 foundation and 8 catalog tests                           |
| `npm audit --omit=dev`              | Passed; zero production vulnerabilities                             |
| Development database                | Nine migrations, 16 public tables, verified TLS, non-superuser role |
| Development library in Chromium     | AZ/EN HTTP 200, seeded filters and empty state, with/without JS     |
| Negative database connection checks | Plaintext, untrusted certificate and incorrect password rejected    |

The full install reported five existing high-severity advisories in the broader dependency tree. No dependencies were upgraded and no forced audit fix was run. No Stage 1–3 application logic, migration SQL, production database or existing data was changed. No commit or branch operation was performed.
