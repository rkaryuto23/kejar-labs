# 05 — Approval gate tracer: eng.md needs tech approval

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

The first end-to-end path through `approval-gate` (ADR 0001): an MR that changes any `eng.md` **fails the pipeline until a member of the tech group has approved it**. The MR author's own approval never counts.

This slice establishes the reusable parts: loading approver groups from `.gitlab/approvers.yml`, reading the MR's changed files and approvals through the GitLab API, and a rules table mapping "what changed" to "which group must approve", so later slices only add rules.

```yaml
# .gitlab/approvers.yml (shape)
product_lead: [<username>]
tech:         [<username>, ...]
release:      [<username>]
product:      [<username>, ...]
```

## Acceptance criteria

- [ ] `.gitlab/approvers.yml` exists with real usernames from #01 and is validated by the job (unknown keys or empty groups fail)
- [x] An MR touching only non-gated files passes without approvals
- [x] An MR touching an `eng.md` fails until a `tech` member other than the author approves; output says which group is missing
- [x] The author's approval is ignored even if they are in the `tech` group
- [x] Revoking the approval makes the job fail again on the next run
- [x] Unit tests cover rule matching and author exclusion with mocked API responses
- [ ] Proven on GitLab with a real MR: blocked, approved by tech, passes after the job is re-run

## Status

Built locally (2026-12-13): `ci/lib/approvers.ts` (reads and validates `.gitlab/approvers.yml`), `ci/lib/approval-gate.ts` (rules table and the check), `ci/lib/gitlab.ts` (MR author and approvals from the API), `ci/lib/git.ts` (changed files since the branch left main), `ci/approval-gate.ts` (job entry), `approval-gate` job in `.gitlab-ci.yml` (MR pipelines only). 161 tests pass, including end-to-end runs of the job against a fake GitLab API: blocked, approved by tech, revoked.

Decisions made while building:

- **Groups are read from main's `approvers.yml`,** not the branch's, so an MR can't add its own approver. The branch's copy must still be valid.
- **Each required group needs a different person.** This already covers #07's "one person in both groups can't satisfy both".
- **Changed files come from git** (everything since the branch left main, renames counted on both paths), not from the API, so the job needs only two API calls.
- **A missing or rejected token fails the job (exit 2)** rather than passing.

Still open:

- `.gitlab/approvers.yml` holds placeholder names (`replace-me-…`) until #01 collects the real usernames.
- GitLab proof waits on #01.
- To check on GitLab during the dry run (#11): whether approvals given before a new push still count. If GitLab Free keeps them, someone could approve, then the author could push more `eng.md` changes and pass on the re-run.

## Blocked by

- #02
