# 27 — Search (Ctrl+K)

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

Global search opened with Ctrl+K (⌘K on Mac) or a button in the top bar. The build writes a JSON index of spec titles, PRD and Eng text, glossary terms and ADRs; the browser searches it with a small library such as MiniSearch. Pixels has no command palette, so it is composed from `modal`, `search-field` and `list-item`, and reported to Pixels as a gap. Design §9.

## Acceptance criteria

- [ ] Index built at build time; size reported in the build output
- [ ] Results grouped by kind (Spesifikasi, Istilah, Keputusan), keyboard-navigable (arrows, Enter, Esc), focus returns where it was on close
- [ ] Prefix and typo-tolerant matching on Indonesian text
- [ ] Tests cover index building on the fixtures

## Blocked by

23, 26
