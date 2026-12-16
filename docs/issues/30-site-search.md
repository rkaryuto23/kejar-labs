# 30 — Global search (Ctrl+K)

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

A search dialog on every page, opened with Ctrl+K / ⌘K or a search button in the header (design §9). It searches specs (number, title, initiative, PRD text), glossary terms and decisions, grouped by kind, and goes to the result with Enter. The index is built at export time and loaded on first open; no server.

## Acceptance criteria

- [ ] Ctrl+K and ⌘K open it from any page; Esc closes; arrows and Enter navigate (Pixels' dialog/command components where they exist)
- [ ] Results grouped as Spesifikasi · Glosarium · Keputusan; a spec number (`001`) jumps straight to that spec
- [ ] Matching ignores case and accents; Indonesian text works without stemming
- [ ] The index is a separate file fetched on first open, so pages don't grow
- [ ] Tests for index building and ranking (title beats body)

## Blocked by

- #23
- #25
- #26
