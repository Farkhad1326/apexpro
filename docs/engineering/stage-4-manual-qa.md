# Stage 4 local manual QA closure

Recorded on 2026-10-09 (Asia/Baku) on `apexpro-v2`, starting from `d92bc2bb7161c0e6ccd8858bdd348bc146edf800` with a clean working tree. Stage 4 implementation commit `4b3f1c33455fa4156950dcc7b6e764c31c05f765` is already integrated; migrations 0009 and 0010 are committed. This report records completed human-operated acceptance tests and introduces no implementation or security fixes.

## Environment and evidence

The human tests used the local Next.js development application at `http://localhost:3000` and the persistent development PostgreSQL database `apexpro_dev`. The operator reported successfully applying migrations 0009 and 0010 after creating a PostgreSQL custom-format backup. The backup archive listing was successfully inspected; a full restore was not tested. No production deployment or production database migration is claimed.

Results below are human-reported local manual tests, supported in several cases by screenshots reviewed in the prior conversation. This documentation task did not rerun the workflows, independently inspect the database or connect to PostgreSQL. Screenshots are not claimed to be stored in the repository, and automated proof of every manual step is not claimed. The report omits account identifiers, observation UUIDs, credentials, private email contents and session tokens.

For previous automated security and regression evidence, see the [Stage 4 privacy remediation report](stage-4-privacy-remediation.md). The [Stage 4 implementation report](stage-4-completion.md) retains its historical pre-remediation results and qualifications. These separate reports do not establish exhaustive security coverage, browser-engine parity or production verification.

## Manual acceptance results

### QA-01 — Fitness Profile creation: PASS

The user created a fitness profile with hypertrophy goal, intermediate experience, four preferred weekly sessions, 120-minute session duration and gym environment. The application displayed successful save confirmation and subsequently showed the saved selections.

### QA-02 — Measurement creation and persistence: PASS

A body-weight observation was created and appeared in measurement history. The user explicitly confirmed it remained after browser refresh.

### QA-03 — Unit preference conversion: PASS

Switching the profile display preference to imperial units caused existing measurement history to display pounds rather than kilograms. The measurement edit form continued showing the original canonical metric value. This is UI evidence; no direct SQL verification of canonical persistence is claimed.

### QA-04 — Measurement correction: PASS

A weight observation was changed from 85 kg to 86 kg. History displayed approximately 189.598 lb. The edit form previously showed the exact stored canonical value with six fractional digits.

### QA-05 — Multiple observation types and ordering: PASS

A 90 cm waist-circumference observation was added. History showed approximately 35.433 in alongside the previously recorded weight observation. The more recent observation appeared first.

### QA-06 — Individual observation deletion: PASS

The waist-circumference record was deleted. The user confirmed deletion succeeded and the weight observation remained.

### QA-07 — Concurrent stale-edit protection: PASS

The same weight observation was opened in two browser tabs. Tab A updated it to 87 kg. Tab B attempted a stale update to 88 kg and received the Azerbaijani stale-version error. After refresh, the observation still displayed 87 kg.

### QA-08 — Logout privacy and session transition: PASS

The user signed out in one browser tab. Previously rendered private content in another tab was automatically concealed. After refresh, the application required authentication instead of displaying personal data.

Transient blank-screen behavior is a potential availability/UX follow-up. It is not evidence of a privacy leak; these observations do not establish its underlying cause.

### QA-09 — Ordinary-account isolation: PASS

A second ordinary USER account was created through real registration, captured verification email and Better Auth sign-in. It displayed a new, empty fitness profile and an empty measurement history, without the first account's observations.

### QA-10 — Cross-owner observation URL access: PASS

While authenticated as the second account, the user opened the existing edit URL belonging to the first account's weight observation. The application displayed “Bu ölçmə əlçatan deyil.” No foreign measurement value or editable form was displayed.

## Timestamp clarification

A discrepancy between observation and entry timestamps was initially questioned. The human tester confirmed that the observation time had been manually selected. This does not establish a timezone defect and is not recorded as a confirmed bug.

## Open and deferred follow-ups

| Follow-up                                          | Classification and status                                                                                                           |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| PrivateBoundary context-request timeout recovery   | Open availability/UX resilience follow-up; the transient blank screen does not by itself prove a timeout or privacy defect.         |
| Deterministic delayed-response race coverage       | Open regression-coverage follow-up; this manual report does not establish deterministic race coverage.                              |
| Wider browser-engine testing                       | Deferred verification expansion; browser-engine parity is not established.                                                          |
| Irrelevant body-fat estimation method controls     | Optional UX improvement; not recorded as a confirmed data-integrity or privacy bug.                                                 |
| Professional Azerbaijani-language editorial review | Deferred language-quality review; local acceptance does not substitute for professional review.                                     |
| Remaining Stage 3 manual QA                        | Separate and still open as described in [Stage 3 manual QA](stage-3-manual-qa.md); these Stage 4 results do not close those checks. |

All ten listed Stage 4 manual acceptance checks passed within the stated evidence limits. No new confirmed bug is established by the timestamp question or transient blank-screen observation. The follow-ups above remain open or deferred; no Stage 5 work is included.
