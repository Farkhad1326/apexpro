# Stage 6 — S6-B migration F1 hotfix and browser TLS recovery

Date: 2026-10-15 (Asia/Baku). Status: **required hotfix test gates passed;
independent S6-B re-acceptance required**.

## Authority and migration safety

The independent audit blocked S6-B for F1 and reported an expired local test
certificate. The operator authorized only a targeted migration preflight fix,
regression tests, test-only certificate recovery, related documentation and a
commit after all required gates pass. S6-C is not authorized.

Baseline: clean `stage6/workout-sessions` at
`c73ad0c394ca7ae0469667665011523cd4fb0b61`. Local Git history places 0017 only in
that feature commit; the checked-in workflow targets a disposable PostgreSQL
service, with no deployment job. Local records alone cannot exclude manual
external deployment. The operator explicitly confirmed in this hotfix conversation
that 0017 has **not been distributed or applied outside disposable testing**.
That confirmation permits correction of the unreleased 0017 definition.

Migrations 0000–0016, Drizzle schemas, snapshots and journal metadata are unchanged.
No forward migration or journal rewrite is used to conceal the defect. All test
data writes target generated child databases on `127.0.0.1:55432`; persistent
development `127.0.0.1:55433/apexpro_dev` is not accessed.

## F1 root cause and correction

Installing a lifecycle trigger does not validate existing rows. The original 0017
preflight audited initialization, prescribed slot population, generation and
deletion evidence, but omitted the runtime guard's completion-readiness predicate.
An applied-0016 database could therefore retain an invalid COMPLETED aggregate
after procedural protections were installed.

The preflight now rejects a COMPLETED parent if any slot is PENDING, no slot is
COMPLETED, or a SKIPPED slot exists without explicit parent acknowledgement. It
raises SQLSTATE `23514`, `Invalid preexisting workout completion`, before function,
trigger or grant installation. The predicate matches the existing runtime terminal
guard. Existing initialization/slot and declarative constraints remain in force.

CANCELLED parents are excluded from completion-only requirements. Explicit zero
repetitions or zero distance on a valid COMPLETED slot counts as an attempt.
No observation, status, source record or generation is repaired, fabricated,
cancelled or deleted by the audit. Drizzle's migration transaction rolls back the
failed upgrade and leaves the prior 0016 state inspectable.

## Reproducible upgrade fixtures

`tests/integration/workouts-upgrade.test.ts` adds seven applied-0016 cases:

| Fixture | Persisted state                                                            | Expected upgrade |
| ------- | -------------------------------------------------------------------------- | ---------------- |
| A       | COMPLETED; three PENDING slots, no attempts                                | Reject           |
| B       | COMPLETED; all SKIPPED, acknowledgement true, no attempts                  | Reject           |
| C       | COMPLETED; attempts plus SKIPPED, acknowledgement false                    | Reject           |
| D1      | COMPLETED; explicit zero reps, remaining slots skipped and acknowledged    | Accept           |
| D2      | COMPLETED; explicit zero meters with positive duration, acknowledged skips | Accept           |
| D3      | COMPLETED; all attempted, no skips, acknowledgement false                  | Accept           |
| E       | CANCELLED; saved attempt, PENDING and SKIPPED slots, acknowledgement false | Accept           |

Before the fix, A/B/C failed because migration incorrectly succeeded; all eight
other focused tests passed. After correction, the focused suite passed all 11.
For rejected upgrades, assertions compare complete workout/owner/receipt data,
sealed source records, function definitions/owners/ACLs, triggers and relation/
column/schema grants, and require the journal to remain at 17 entries. Accepted upgrades
preserve source and workout data, reach 18 entries, install all 13 expected workout
triggers and 11 functions, and tolerate a repeat migrator without installation
changes. Existing applied-0015 preservation and fresh-migration tests remain part
of the required full integration gate.

## Certificate diagnosis and recovery boundary

The failure at `scripts/catalog-e2e-server.ts` is the outbound PostgreSQL
`verify-full` probe. The expired self-signed **server certificate**, not a client
certificate or production CA, is shared by test PostgreSQL and the localhost HTTPS
proxy. Both ignored copies had SHA-256
`EA88C2C554339258E08B8A36C9DF1F59BAA29BAB5A10555D66DC5B721C6C21F7`,
and expired on 2026-10-15 at 08:18:59 UTC / 12:18:59 Asia/Baku.

Following the existing Stage 3 local-certificate workflow, the bundled Python
cryptography library renewed the ignored localhost certificate/key in
`.stage2-local/tls` and the test cluster's already-configured copies in
`.stage2-local/data`. Only the test cluster configuration was reloaded; development
TLS files and production secrets were untouched. The renewed RSA-2048/SHA-256
certificate is valid until 2026-10-22 12:16:06 UTC, has localhost/127.0.0.1 SANs,
server-auth usage, and critical permitted-name constraints for those local names.
Its SHA-256 is
`E69675E8645891B777067287549131261404E30629156D462CF177979D3F04C5`;
Windows SHA-1 thumbprint is `FAD9205B3469A5726210B69465EE7527360AC224`.
Private keys remain ignored and are never printed or committed.

PostgreSQL `sslmode=verify-full` with the renewed explicit trust file succeeded
using TLS 1.3. Additional test-cluster controls accepted the explicitly trusted
certificate and rejected an untrusted connection (`DEPTH_ZERO_SELF_SIGNED_CERT`)
and a mismatched hostname (`ERR_TLS_CERT_ALTNAME_INVALID`). This is distinct from
browser trust. Existing Playwright
`ignoreHTTPSErrors: true` settings, including separately created contexts, have
been removed or set false. No TLS-error override, insecure Node setting or browser
certificate-error flag is permitted.

Windows current-user trust enrollment from the headless tool process stalled;
the operator reported no visible confirmation dialog. The stalled processes were
stopped and absence of the temporary root entry verified. This certutil version
does not support `-silent` for `-addstore`; no registry or trust-policy bypass is
used. The operator subsequently imported and approved the exact certificate from
an interactive PowerShell terminal. Read-only inspection verified the matching
Current User Root entry and no matching Local Machine Root entry. For a subsequent
run, use a terminal on the operator's visible desktop:

```powershell
Import-Certificate -FilePath 'D:\Final-React\apex-website\.stage2-local\tls\server.crt' -CertStoreLocation Cert:\CurrentUser\Root
```

Approve only the reviewed test certificate. The hotfix browser command sets
`NODE_EXTRA_CA_CERTS` to its absolute PEM path in the launching environment so Node's
HTTPS readiness probe validates the same certificate. Keep PostgreSQL verify-full
and Playwright verification enabled. After the run, remove only the newly enrolled
test thumbprint and verify absence; do not remove unrelated trust entries.

After the complete 65-test browser pass, headless removal also stalled. The
task-owned removal process was stopped; the operator removed the exact thumbprint
interactively. Final inspection verified its absence from both Current User and
Local Machine Root stores. No unrelated certificate was removed.

Other runners, including CI, must provision explicit browser trust for their own
short-lived fixture certificate before running this strict configuration. The
existing CI certificate-generation step alone is not browser trust enrollment.
Remote CI trust provisioning/execution was not verified by this local run; do not
restore TLS-error ignoring as a substitute.

The existing provisioning helper is suitable for a new disposable cluster. Its
COPY targets cannot overwrite existing files; renewal on this existing stopped/
controlled test instance used the ignored configured files, preserving their ACLs,
then `pg_ctl reload`. Renew before expiry and recheck the presented certificate,
SANs, key match, access permissions and verified connection. Trust enrollment is an
explicit local operator step, not application startup or migration behavior.

References: [PostgreSQL 17 SSL](https://www.postgresql.org/docs/17/ssl-tcp.html),
[Node additional CA trust](https://nodejs.org/docs/latest-v24.x/api/cli.html#node_extra_ca_certsfile),
[Playwright readiness TLS](https://playwright.dev/docs/test-webserver),
[Chromium local trust](https://chromium.googlesource.com/chromium/src/+/main/net/data/ssl/chrome_root_store/faq.md),
[Windows certificate tooling](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil).

## Verification and release obligations

| Command / proof                                                          | Final result                                                                                                                           |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:integration -- tests/integration/workouts-upgrade.test.ts` | PASS: 11 tests; final rerun includes schema ACL rollback assertions                                                                    |
| `npm run test:integration`                                               | PASS: 308 tests in 12 files, including seven new upgrade cases; fresh full chain, applied-0015 upgrade and applied-0016 matrix covered |
| `npm run test:run`                                                       | PASS: 163 tests in 13 files                                                                                                            |
| `npm run typecheck`                                                      | PASS                                                                                                                                   |
| `npm run lint`                                                           | PASS: zero warnings                                                                                                                    |
| `npm run format:check`                                                   | PASS                                                                                                                                   |
| `npm run db:check`                                                       | PASS                                                                                                                                   |
| `npm run db:generate`                                                    | PASS: 28 tables, no schema drift or generated migration                                                                                |
| `npm run build`                                                          | PASS on host rerun                                                                                                                     |
| `npm run test:e2e`                                                       | PASS: 16 foundation + 17 catalog/profile/account + 32 program tests = 65; normal browser/readiness/database TLS verification           |
| PostgreSQL TLS controls                                                  | PASS: trusted certificate accepted, untrusted certificate and incorrect hostname rejected                                              |
| `git diff --check` and protected-source comparison                       | PASS                                                                                                                                   |

The final focused rerun strengthened the full integration run's rollback evidence
with explicit schema-ACL equality; no database implementation changed between
those two passing runs. No final suite tests were skipped. The original three red
cases prove the defect existed before the SQL change. A sandboxed build failed
with EPERM creating a generated `.next` directory; the host rerun passed without
source changes or suppressed diagnostics. Headless trust enrollment required the
operator's interactive confirmation; browser tests were not run with a bypass.
Browser teardown emitted the existing safe dependency-disconnection envelopes
while dropping disposable databases; the complete command exited successfully.

Post-test inventory found zero generated workout function-owner roles. Only the
same two preexisting inactive UUID test databases documented by the original
foundation run remained; neither was deleted or changed by cleanup.

Independent targeted re-review is still required. The original foundation report's
verification predates this audit and is not evidence that F1 was covered. Remote
CI execution/trust provisioning and human QA were not run by this hotfix.

There is no Stage 6 service, action or UI implementation in this hotfix. Canonical
owner-only authorization, ticket lifetime, generation, idempotency, deletion and
retention contracts remain unchanged. Production provisioning, cleanup monitoring,
backup/restoration safeguards and later S6-C authorization remain separate gates.
