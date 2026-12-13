# 07 — Approval gate: shared files

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

Add a rule to `approval-gate` for files both teams depend on: changes to `content/CONTEXT.md`, `content/adr/`, `.claude/skills/` or `.gitlab/` need **one approval from the `product` group and one from the `tech` group** (neither the author).

## Acceptance criteria

- [x] An MR touching any shared path fails until it has one `product` and one `tech` approval from people other than the author
- [x] One person who is in both groups cannot satisfy both requirements alone
- [x] Changing `.gitlab/approvers.yml` itself is covered by this rule
- [x] Unit tests cover each shared path and the both-groups edge case
- [ ] Proven on GitLab with a `CONTEXT.md` change

## Status

Built locally (2026-12-13): two rules in `RULES` (`ci/lib/approval-gate.ts`), one for `product` and one for `tech`, both triggered by `SHARED_PATHS`. Since #05 each required group needs a different approver, so one person in both groups covers only one. 187 tests pass, including end-to-end runs for a `CONTEXT.md` change (blocked with only tech, passes with tech + product) and an `approvers.yml` change.

Notes:

- Folders match by prefix (`content/adr/…`); `content/CONTEXT.md` matches exactly, so `CONTEXT.md.bak` or `docs/adr/` don't count.
- An MR that changes both `eng.md` and a shared file needs one tech approval, not two.
- GitLab proof waits on #01.

Risk found while building, partly fixed (2026-12-13): in an MR pipeline GitLab runs the branch's own `.gitlab-ci.yml` and `ci/` scripts, so an MR could weaken or remove the gate and still pass.

- **Fixed:** the `.run-check` step in `.gitlab-ci.yml` runs `frontmatter-check`, `spec-id-unique` and `approval-gate` from the target branch's copy of `ci/`. `ci/` and `.gitlab-ci.yml` are now shared paths (product + tech). `ci/run-check.test.ts` proves an MR that rewrites `approval-gate` to always pass is still blocked.
- **Still open:** `.gitlab-ci.yml` itself comes from the MR, so an MR can delete a job or the `.run-check` step. To check during #01: whether GitLab Free lets the project's CI config path point to a file in a separate project only maintainers of that project can change (`.gitlab-ci.yml@group/project`). If not, the dry run (#11) should at least confirm reviewers see `.gitlab-ci.yml` changes, which now need product + tech approval, though only when the gate still runs.

## Blocked by

- #05
