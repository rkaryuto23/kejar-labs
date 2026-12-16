# 24 — Spec list: stage board and filters

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

The spec list becomes the page the product lead lives on (design §9): a **Tabel** / **Papan** switch, where the board has one column per stage (`draft → in-review → approved → staging → internal → public`), and filters by stage, initiative, owner and repo. Filters and the view live in the URL so a filtered view can be shared. Filtering runs in the browser over data embedded at build time; the export stays static.

Stage labels shown to people come from `CONTEXT.md` once those terms exist; until then use the status values as written.

## Acceptance criteria

- [ ] Table and board views over the same filtered set; switching keeps the filters
- [ ] Filters for stage, initiative, owner and repo, each multi-select, combined with AND; options come from the specs themselves
- [ ] View and filters are kept in the query string; reloading or sharing the URL restores them
- [ ] Board columns follow the lifecycle order, empty columns shown
- [ ] Keyboard-usable (Pixels components), readable at 390px
- [ ] Tests for the filter logic and URL round-trip

## Blocked by

- #22
