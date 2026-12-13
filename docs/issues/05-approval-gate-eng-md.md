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
- [ ] An MR touching only non-gated files passes without approvals
- [ ] An MR touching an `eng.md` fails until a `tech` member other than the author approves; output says which group is missing
- [ ] The author's approval is ignored even if they are in the `tech` group
- [ ] Revoking the approval makes the job fail again on the next run
- [ ] Unit tests cover rule matching and author exclusion with mocked API responses
- [ ] Proven on GitLab with a real MR: blocked, approved by tech, passes after the job is re-run

## Blocked by

- #02
