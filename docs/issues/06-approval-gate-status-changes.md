# 06 — Approval gate: status changes

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

Add status-based rules to `approval-gate`, using the before/after status from #03:

| Status change in the MR | Required approval |
|---|---|
| → `approved` | `product_lead` |
| → `staging`, `internal`, `public` | `release` |

## Acceptance criteria

- [ ] An MR moving a spec to `approved` fails until the product lead (not the author) approves
- [ ] An MR moving a spec to `staging`, `internal` or `public` fails until a `release` member (not the author) approves
- [ ] An MR that also changes `eng.md` needs both the status rule's group and `tech`
- [ ] `draft ↔ in-review` moves need no gated approval
- [ ] Unit tests cover each rule and combined rules
- [ ] Proven on GitLab with an approval MR and a release-stage MR

## Blocked by

- #03
- #05
