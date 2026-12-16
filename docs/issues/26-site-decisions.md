# 26 — Decisions page: `content/adr/`

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

`/keputusan/` lists product ADRs from `content/adr/` (number, title, status, date) with a page per ADR. An ADR marked `superseded by NNNN` (the convention from #12) is shown as replaced, with a link to its replacement, and sorted below the current ones. Only `content/adr/`: `docs/adr/` is about kejar-lab itself and stays off the site.

## Acceptance criteria

- [ ] List and per-ADR pages, built from `content/adr/*.md` in the format of `.claude/skills/domain-modeling/ADR-FORMAT.md`
- [ ] Replaced ADRs are marked, link to their replacement, and the replacement links back
- [ ] No ADRs yet shows an empty state
- [ ] Tests for parsing number, title and supersession

## Blocked by

- #22
