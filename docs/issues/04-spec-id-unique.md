# 04 — Spec ID uniqueness check

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

A `spec-id-unique` CI job that fails an MR adding a spec whose number already exists on `main`, or that appears twice within the branch. This catches two people creating the same next number on parallel branches.

## Acceptance criteria

- [ ] Fails when a new `content/specs/NNN-*` folder reuses an `NNN` present on `main` (even with a different slug)
- [ ] Fails when the branch itself contains two folders with the same `NNN`
- [ ] Renaming a spec's slug while keeping its number passes
- [ ] Failure message suggests the next free number
- [ ] Unit tests cover the cases above
- [ ] Proven on GitLab with two branches both adding the same number: the second MR is blocked after the first merges

## Blocked by

- #02
