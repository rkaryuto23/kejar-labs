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

Open risk, found while building (not part of this issue): in an MR pipeline GitLab runs the branch's own `.gitlab-ci.yml` and `ci/` scripts. An MR that edits them can weaken or remove the gate, and its pipeline would still pass. Gating those paths in `RULES` doesn't help, because the edited gate is the one that runs. Needs a decision before the pilot; options include running the gate code from main's copy, or pointing the project's CI config at a file in a separate project, which needs checking against GitLab Free.

## Blocked by

- #05
