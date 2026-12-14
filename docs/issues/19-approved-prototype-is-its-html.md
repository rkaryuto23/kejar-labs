# 19 — The approved prototype is its HTML: drop screenshots, check class names

**Type:** AFK · **Labels:** `afk`

## What to build

The design planned a `prototype-screenshots` CI job: at approval, capture every prototype state into `prototype/approved/` as the record of what was approved, because prototypes load Pixels' unversioned stylesheet and their look drifts. Instead, the record is the prototype's HTML at approval, which people and the AI skills read as markup ([ADR 0002](../adr/0002-approved-prototype-is-its-html.md)).

To make that record trustworthy:

- `prototype-check` checks class names against Pixels' live stylesheet. An unknown class fails a prototype in progress, and warns (without failing) once the spec is approved.
- One guide says how to read a prototype, and the skills that build from a spec point to it.
- The design and docs stop promising screenshots.

## Acceptance criteria

- [x] ADR 0002 records the decision, its reasons and what is lost
- [x] `prototype-check` reads Pixels' class names (its stylesheet's selectors and its demos' markup, from pixels.kejar.id or `PIXELS_CSS` / `PIXELS_HTML`) and reports classes neither Pixels nor the page's own `<style>` defines
- [x] Unknown classes fail a prototype before approval and only warn after; if Pixels can't be read, class names aren't checked and the job says so
- [x] `.claude/skills/prototype/READING.md` says how to read a prototype; `/to-eng`, `/to-tickets`, `/implement` and `/implement-spec` point to it
- [x] `docs/design.md` (§4, layout, §6, §7, §9, §12), the README, the `/prototype` skill and template, the explainer and issue 08 no longer mention screenshots

## Status

Built (2026-12-14): `ci/lib/pixels-classes.ts` (class names from a stylesheet's selectors, skipping comments, strings and `url()`), `unknownClasses` in `ci/lib/prototype.ts`, the approved/in-progress split in `ci/lib/read-prototypes.ts`, and the CLI's warnings in `ci/prototype-check.ts`. Against the live stylesheet it reads 1,264 class names, 633 of them `kp-` components; the rest are text styles and Pixels' docs-site classes, which exist but aren't components (the check catches names that don't exist, not misuse). The skill's template passes: its own classes are all styled in its `<style>`.

Found while trying it: Pixels documents classes that have no CSS rule of their own (`td.kp-table-nothing`, styled through its row), so the stylesheet alone flagged correct markup. Pixels' demo markup is now a second source of real class names. Trial: a prototype built from the live `button`, `table`, `table-states` and `table-legends` demos passes; adding `kp-typo` fails it. 317 tests pass.

## Blocked by

- #14
