# 08 — Amendment check

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

An `amendment-check` CI job, plus an `approval-gate` rule, for changes to a spec that is already `approved` or later (design §4.1). When an MR changes `prd.md` or anything in `prototype/` of such a spec:

1. The MR gets the `amendment` label automatically.
2. The pipeline fails unless the MR description contains an **Affected issues** section listing at least one kejar-lab issue reference, or the explicit line `Affected issues: none`.
3. `approval-gate` requires `product_lead` approval.

Changes only to `eng.md` are not amendments.

## Acceptance criteria

- [x] Changing `prd.md` or `prototype/` of an `approved`+ spec adds the `amendment` label
- [x] Missing Affected issues section fails with an example of the expected format
- [x] Listed references are checked to exist in the kejar-lab project; unknown ones fail
- [x] Product lead approval is required; author approval ignored
- [x] Changes to a `draft` or `in-review` spec are not treated as amendments
- [x] Unit tests cover detection, description parsing and the `eng.md`-only case
- [ ] Proven on GitLab with an amendment MR against an approved test spec

## Status

Built locally (2026-12-13): `ci/lib/amendments.ts` (detection), `ci/lib/affected-issues.ts` (description parsing), `ci/amendment-check.ts` (job entry), an amendment rule in `approval-gate`, the `amendment-check` job (MR pipelines only), and an MR template with the Affected issues section. 222 tests pass, including end-to-end runs of the job against a fake GitLab API.

How it decides:

- **What counts:** the `prd.md` text (the `status:` line ignored) or any file under `prototype/` of a spec that is `approved` or later on main's tip or where the branch started. So release moves (`approved → staging`), slug renames and `eng.md` changes are not amendments.
- **Compared with where the branch started,** by spec number and path, so a stale branch isn't blamed for an amendment main made meanwhile.
- **Label:** added when the MR amends, removed if a later push undoes the amendment. #09 can rely on it.
- **Affected issues:** a heading (`## Affected issues` and a list) or an inline line (`Affected issues: #12, #15`). Accepts `#12`, `idsdeveloper/kejar/kejar-lab#12` or the issue URL; rejects other projects' issues and MRs; `none` must be written out. Each issue is checked to exist through the API.

Needs a second token, `GITLAB_WRITE_TOKEN` (api scope), to set the label; #01 now asks for it. #01 also now says the tokens must be **masked but not protected**: GitLab hides protected variables from MR pipelines on unprotected branches, so the original instruction would have broken `approval-gate` too.

Not yet handled: CI-captured approval screenshots in `prototype/approved/` (Phase 4) would count as an amendment if committed through an MR. Decide when building that job.

GitLab proof waits on #01.

## Blocked by

- #06
