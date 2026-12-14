# 13 — `/to-spec`: write `prd.md`

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

A product person ends a `/grill-with-docs` session (or any conversation about a feature) with `/to-spec`, and gets `content/specs/NNN-slug/prd.md`: valid frontmatter, `status: draft`, the next free number, and the four product sections in Indonesian: Problem · Solution · User Stories · Out of Scope (design §3.1). No implementation decisions: those belong in `eng.md` (`/to-eng`).

Based on Pocock's `to-spec` (the product half). The skill must not guess the next number: it runs a small script that reads `origin/main` and uses the same rule as `spec-id-unique`.

## Acceptance criteria

- [x] `bun ci/next-spec-id.ts` prints the next free number from `origin/main` (falls back to the working tree with a warning when there is no `origin/main`)
- [x] `/to-spec` writes the folder and `prd.md` with all six frontmatter fields, `status: draft`, `owner` = the user's GitLab username (asked once if unknown)
- [x] User stories are a numbered list using `CONTEXT.md` terms; new terms are added to `CONTEXT.md`
- [x] The skill runs `bun run check` and fixes what it reports before finishing
- [x] The skill ends by telling the user, in plain language, how to open the MR (branch name, what reviewers will see)
- [x] Tried once by hand: a made-up feature produces a spec that passes `frontmatter-check` and `spec-id-unique`

## Status

Built (2026-12-14): `ci/next-spec-id.ts` with `ci/lib/next-spec-id.ts` (counts specs on `origin/main` and in the working tree, `--fetch` updates first, notes when it may be stale); `.claude/skills/to-spec/` (`SKILL.md`, `PRD-TEMPLATE.md`); "Getting set up" in `CONTRIBUTING.md`. 254 tests pass.

Hand trial, in a throwaway copy, following the skill's steps: the made-up spec "Absensi lewat kode QR" got number 001, passed every check, and a second spec on the same branch got 002. Not tried yet: a real `/to-spec` run by a person, and the GitLab push that opens the MR (`git push -o merge_request.create`), which needs the GitLab project.

Choices made here: the Indonesian headings are Masalah · Solusi · Cerita pengguna · Di luar cakupan · Catatan lanjutan (the same as the site design); the owner's GitLab username is saved in `git config kejar-lab.gitlab-username` after the first ask; a draft spec can be merged as a draft.

## Blocked by

- #12
