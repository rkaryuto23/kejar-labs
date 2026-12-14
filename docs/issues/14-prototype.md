# 14 — `/prototype`: Pixels HTML prototype with a state switcher

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

From a spec's `prd.md`, `/prototype` writes `content/specs/NNN-slug/prototype/index.html`: one standalone page styled by `https://pixels.kejar.id/styles.css`, Indonesian UI copy, and a **state switcher** (idle, some, all, empty, disabled, …) so a reviewer can see every state without code (design §7). The prototype is shown to users live from the internal site, so it must work by opening the file, with no build step.

Based on Pocock's `prototype` (UI branch only), plus Pixels' own agent guide (`https://pixels.kejar.id/llms.txt`, `kit/AGENTS.md`). Unlike upstream, the prototype is not throwaway: it is the approved record of the UI, and stays on `main`.

## Acceptance criteria

- [x] The skill reads the spec's user stories and lists the states the prototype will cover before building
- [x] Output links only Pixels' CSS (and its fonts); no other network requests, no frameworks, no build step
- [x] The state switcher covers every state named in the user stories, and is visibly marked as a prototype control
- [x] Copy uses `CONTEXT.md` terms, in Indonesian
- [x] A `prototype-check` CI job fails when a spec's `prototype/index.html` doesn't link Pixels' stylesheet or loads scripts from another host
- [x] Tried once by hand on the test spec from #13

## Status

Built (2026-12-14): `.claude/skills/prototype/` (`SKILL.md`, `TEMPLATE.html` with the state switcher, `#keadaan=<id>` links, `data-go` for clickable flows and a dark-theme toggle); `ci/pixels-demo.ts` (prints a Pixels item's live demo markup to copy); `ci/prototype-check.ts` and the `prototype-check` job. 267 tests pass.

Rules `prototype-check` enforces: links `https://pixels.kejar.id/styles.css`; stylesheets, fonts and images only from Pixels, `data:` or the prototype's own folder; no scripts from any host, Pixels included (its scripts belong to its docs site); `lang="id"`; an element with `data-prototype-states`.

Hand trial, in a throwaway copy: a five-state prototype for the made-up "Absensi lewat kode QR" spec, built from Pixels markup, passed `prototype-check`. Opened in Chromium at 1280px and 390px, light and dark: no console errors, Inter loads from Pixels, `#keadaan=` and `data-go` work. Not tried yet: a product person running `/prototype` (#18).

Found on the way: Pixels' workflow patterns (`taking-attendance`, `app-shell`, …) have no static markup, only example pages built by script; the skill says to build them from their components.

## Blocked by

- #12
