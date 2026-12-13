# 04 — Spec ID uniqueness check

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

A `spec-id-unique` CI job that fails an MR adding a spec whose number already exists on `main`, or that appears twice within the branch. This catches two people creating the same next number on parallel branches.

## Acceptance criteria

- [x] Fails when a new `content/specs/NNN-*` folder reuses an `NNN` present on `main` (even with a different slug)
- [x] Fails when the branch itself contains two folders with the same `NNN`
- [x] Renaming a spec's slug while keeping its number passes
- [x] Failure message suggests the next free number
- [x] Unit tests cover the cases above
- [ ] Proven on GitLab with two branches both adding the same number: the second MR is blocked after the first merges

## Status

Built locally (2026-12-13): `ci/lib/spec-ids.ts` (rules), `ci/spec-id-unique.ts` (job entry), `spec-id-unique` job in `.gitlab-ci.yml`. The check reads three snapshots: main's tip, the merge base, and the branch. A number is a collision when it is new on the branch (not at the merge base) and main has another folder with it; this is what separates "another MR took 005" from "this MR renamed 005's slug", which look the same when comparing only main's tip with the branch. 132 tests pass, including a real-git test of two branches adding the same number. GitLab proof waits on #01.

Known overlap: in a collision, `frontmatter-check` also compares the two different specs by number and may report a status move or a deletion. Renumbering fixes both.

## Blocked by

- #02
