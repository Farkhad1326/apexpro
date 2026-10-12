# Stage 5 manual acceptance procedure

This is the original acceptance procedure. Formal Stage 5 engineering closure, final integration evidence, independent reviews and the precise subset of operator-reported completed real-browser manual checks are recorded in [Stage 5 integration and closure assessment](stage-5-integration-closure.md). The original pre-integration status and pending-review restriction below are historical and superseded by that report; the procedure remains a reference for broader QA and content review.

Changes are uncommitted on `feature/training-programs`. Automated fixtures are not
scientific or linguistic approval. Manual acceptance and independent review are pending.

## Database preparation

Review migrations 0011–0013 first. The implementation did not migrate `apexpro_dev`.
For isolated verification, follow the existing test-cluster/TLS instructions in
[local development](local-development.md), build, and run `npm run test:integration`
and `npm run test:e2e`. Helpers create/drop disposable child databases only.

For operator-approved persistent local manual QA, back up the development database,
load the existing direct URL privately, verify host `127.0.0.1`, port `55433`, database
`apexpro_dev` and TLS certificate verification, then apply `npm run db:migrate`.
Never print credentials, reset the cluster, use test fixture approval as real content
review or run migrations against an unverified target. Restart `npm run dev` afterward.
Preserve the existing development auth secret, QA accounts and exercise publication.

## Personal programs (repeat in AZ and EN)

1. Sign in using the real verified QA account. Open `/az/my-programs` or `/en/my-programs`.
2. Create a titled empty program and save. Reload and verify the draft persists.
3. Add two days, rename them, move each up/down using keyboard controls, and confirm
   day removal cancels without modifying the draft when declined.
4. Search published exercises, including a tracking filter. Add only genuine approved
   development content; the limited catalog may support only a small routine.
5. Enter sets/repetition range for a repetition exercise. Verify duration/distance
   fields appear only for compatible exercises, and added versus assistance load is
   distinct. Try invalid ranges/units and verify a meaningful validation response.
6. Save and reload. Confirm ordering, exact targets and retained catalog provenance.
7. Duplicate. Edit/save the copy and verify the original is unchanged.
8. Activate a complete plan. Edit/save it and verify it returns to draft. Activate two
   complete programs if available; the product has no single-primary restriction.
9. Archive using confirmation. Verify it remains readable and can be duplicated into
   a draft, while editing the archived original is unavailable.
10. Open the same editable program in two tabs. Save different titles/targets. Verify
    the stale save conflicts and reload shows the winner.
11. Sign in as a second account and visit the first account's exact program URL.
    Verify no private title, days or targets are exposed. Repeat with a staff account.
12. Switch accounts/sign out while a program editor is open, including Back/Forward,
    resumed tabs and stale form submission. Verify concealment/reload and session-proof
    rejection, and confirm no values are written into the new account.

## Library and staff workflows

1. Browse `/az/programs` and `/en/programs` anonymously. Empty content must stay empty
   when real approved exercises/content are insufficient. Search/filter empty states
   and pagination must remain clear and retain query parameters.
2. Sign in as authorized staff and complete recent MFA. Open `/en/admin/programs/new`.
3. Create a draft with a stable slug, objective, bilingual names/descriptions/audience,
   limitations and substantive review notes. Record actual provenance. Add nonempty
   days with bilingual labels and genuinely published exercises.
4. Save and run readiness validation. Missing content, incomplete targets, unavailable
   exercises or changed catalog versions must block publication.
5. Have an actual qualified editorial/native-language reviewer inspect the content.
   Resolve unsupported claims and technique/measurement references. Do not fabricate
   citations, credentials or approval. Attest and publish only after that review.
6. Browse the published template anonymously in each language. Verify the exact
   published structure, limitations, provenance and publication time/revision.
7. Save a new editorial draft. Confirm anonymous readers still see the previously
   published revision. Publish the reviewed new revision and verify the pointer changes.
8. Adopt a published revision using an ordinary account and explicit confirmation.
   Save edits and reload the personal copy; the template and other copies must remain
   unchanged. Verify source-revision provenance is preserved.
9. Archive the template with staff authority. Confirm public browsing/adoption are
   withdrawn and existing personal copies remain intact.
10. In an isolated environment only, archive/unpublish an exercise used in a plan.
    Verify retained snapshots are honestly labeled, future selections exclude it,
    draft data remains readable, and activation/publication is blocked.

## Visual and operational acceptance

- Inspect desktop and phone widths for readable labels, wrapping, keyboard focus,
  move controls, confirmation and pending/error/success states.
- Check both locale switches and meaningful empty states. Public browse should work
  without JavaScript; the interactive editor requires JavaScript.
- Verify no browser console exceptions, horizontal overflow or private prefetch reuse.
- Confirm logs/client errors contain no program contents, biometrics, session tokens
  or raw database exceptions.
- Record results and reviewer identity separately from automated fixture results.

Do not commit, merge, push or start Stage 6 before independent review.
