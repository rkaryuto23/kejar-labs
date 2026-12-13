# 06 — Approval gate: status changes

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

Add status-based rules to `approval-gate`, using the before/after status from #03:

| Status change in the MR | Required approval |
|---|---|
| → `approved` | `product_lead` |
| → `staging`, `internal`, `public` | `release` |

## Acceptance criteria

- [x] An MR moving a spec to `approved` fails until the product lead (not the author) approves
- [x] An MR moving a spec to `staging`, `internal` or `public` fails until a `release` member (not the author) approves
- [x] An MR that also changes `eng.md` needs both the status rule's group and `tech`
- [x] `draft ↔ in-review` moves need no gated approval
- [x] Unit tests cover each rule and combined rules
- [ ] Proven on GitLab with an approval MR and a release-stage MR

## Status

Built locally (2026-12-13): two rules added to `RULES` in `ci/lib/approval-gate.ts`, and `statusMoves()` in `ci/lib/check-transitions.ts` lists the specs whose status differs from main's, matched by number like the transition check. 175 tests pass, including end-to-end runs of the job for an approval MR (blocked until `@lead` approves; other approvers don't count) and a release-stage MR (blocked until a `release` member approves).

Notes:

- Status moves compare main's tip with the branch, the same as `frontmatter-check`, because that is what merging changes.
- A spec created straight at `approved` also needs `product_lead`, though `frontmatter-check` rejects it anyway.
- The failure message names the spec and the move, e.g. `content/specs/001-a/prd.md (in-review → approved)`.
- GitLab proof waits on #01.

## Blocked by

- #03
- #05
