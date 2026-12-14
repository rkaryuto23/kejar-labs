# 26 — Glossary and Decisions

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

`/glosarium` renders `content/CONTEXT.md`, filterable, and each term lists **Dipakai di**: the specs whose `prd.md` contains the term or one of its aliases as a whole word, ignoring case. `/keputusan` lists and renders `content/adr/`. Design §9.

## Acceptance criteria

- [ ] Terms parsed from `CONTEXT.md` as `domain-modeling` writes them, with aliases where listed
- [ ] A Pixels `search-field` filters terms as you type
- [ ] **Dipakai di** links each matching spec; whole-word, case-insensitive; tests cover an alias and a near-miss (term inside a longer word)
- [ ] `/keputusan` lists ADRs with number, title and status; each has its own page
- [ ] Site navigation (Pixels `app-shell`) links Spesifikasi, Glosarium, Keputusan

## Blocked by

22
