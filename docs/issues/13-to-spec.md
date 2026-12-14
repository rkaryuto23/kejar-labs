# 13 — `/to-spec`: write `prd.md`

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

A product person ends a `/grill-with-docs` session (or any conversation about a feature) with `/to-spec`, and gets `content/specs/NNN-slug/prd.md`: valid frontmatter, `status: draft`, the next free number, and the four product sections in Indonesian: Problem · Solution · User Stories · Out of Scope (design §3.1). No implementation decisions: those belong in `eng.md` (`/to-eng`).

Based on Pocock's `to-spec` (the product half). The skill must not guess the next number: it runs a small script that reads `origin/main` and uses the same rule as `spec-id-unique`.

## Acceptance criteria

- [ ] `bun ci/next-spec-id.ts` prints the next free number from `origin/main` (falls back to the working tree with a warning when there is no `origin/main`)
- [ ] `/to-spec` writes the folder and `prd.md` with all six frontmatter fields, `status: draft`, `owner` = the user's GitLab username (asked once if unknown)
- [ ] User stories are a numbered list using `CONTEXT.md` terms; new terms are added to `CONTEXT.md`
- [ ] The skill runs `bun run check` and fixes what it reports before finishing
- [ ] The skill ends by telling the user, in plain language, how to open the MR (branch name, what reviewers will see)
- [ ] Tried once by hand: a made-up feature produces a spec that passes `frontmatter-check` and `spec-id-unique`

## Blocked by

- #12
