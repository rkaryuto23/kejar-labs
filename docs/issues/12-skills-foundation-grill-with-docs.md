# 12 — Skills foundation + `/grill-with-docs`

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

The first skill end to end, and everything later skills share. A Claude Code session opened in kejar-lab (or in a code repo with `--add-dir ../kejar-lab`) knows where things live, and `/grill-with-docs` interviews the user about a plan, challenges their words against `content/CONTEXT.md`, and writes new terms and decisions into `CONTEXT.md` and `content/adr/` as they are settled.

Based on Matt Pocock's `grill-with-docs`, `grilling` and `domain-modeling` (MIT), changed only where kejar-lab's layout differs: the glossary is `content/CONTEXT.md` (upstream says `GLOSSARY.md`), ADRs are in `content/adr/` (upstream: `docs/adr/`), and domain terms stay Indonesian with an English gloss (design §3.3).

## Acceptance criteria

- [x] `CLAUDE.md` at the repo root tells any session the layout, the language rules, where the glossary and ADRs are, and that changes go through MRs
- [x] `.claude/skills/grill-with-docs/`, `grilling/` and `domain-modeling/` exist, adapted as above; only `/grill-with-docs` is in the slash menu (the other two are called by it)
- [x] Upstream credit and the MIT licence text are kept in `.claude/skills/CREDITS.md`
- [x] A `skills-check` CI job fails when a skill's `SKILL.md` has no frontmatter, a `name` that differs from its folder, an empty `description`, or a link to a file that doesn't exist
- [x] Unit tests cover each `skills-check` failure and a valid skill
- [ ] Tried once by hand: `/grill-with-docs` on a small made-up plan adds a term to `CONTEXT.md` in the agreed format

## Status

Built (2026-12-14): `CLAUDE.md`; `.claude/skills/grill-with-docs`, `grilling`, `domain-modeling` (with `CONTEXT-FORMAT.md` and `ADR-FORMAT.md`); `.claude/skills/CREDITS.md`; `ci/lib/skills.ts`, `ci/lib/read-skills.ts`, `ci/skills-check.ts` and the `skills-check` job. `CLAUDE.md` was added to the shared files that need product + tech approval. 248 tests pass. The hand trial of `/grill-with-docs` is still open: it needs a real interactive session.

Two choices made here, open to review: ADRs are written in English (design §3.3 doesn't say), and a replaced ADR is marked `superseded by NNNN` instead of deleted (upstream deletes it; the site's Keputusan page shows replaced decisions).

## Blocked by

None. Does not need GitLab.
