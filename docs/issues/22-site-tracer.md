# 22 — Site tracer: `app/` with pinned Pixels, spec list from fixtures

**Type:** HITL (needs Pixels read access) · **Labels:** `phase::4`, `hitl`

## What to build

The thinnest end-to-end site: a Next.js App Router app in `app/`, built as a static export, using `@kejar-pixels/react` from a pinned Pixels checkout (ADR 0003), that lists specs grouped by stage. In development and tests it reads `app/fixtures/`; in the Pages build it reads `content/`. Design §9.

## Acceptance criteria

- [ ] `app/` has its own `package.json` and `bun.lock` and is not a root workspace; the root `bun install`, `bun run check` and `bun run doctor` behave as before
- [ ] `app/pixels.version` holds one Pixels tag or commit; `app/README.md` explains cloning Pixels to `../kejar-pixels` at that pin, `bun run pack:library`, and installing the two tarballs, as Pixels' Quick Start does
- [ ] Root layout imports `@kejar-pixels/tokens/fonts.css`, `@kejar-pixels/tokens/tokens.css`, `@kejar-pixels/react/styles.css` in that order
- [ ] Theme follows the system setting; a **Tema gelap** toggle sets `data-theme="dark"` on `<html>` and is remembered in the browser, with no flash of the wrong theme on load
- [ ] `app/.claude/skills/kejar-pixels/SKILL.md` is Pixels' skill, verbatim, with its source URL and date; `app/CLAUDE.md` names the checkout path
- [ ] `app/fixtures/` holds three specs at different stages (one amended after approval, one with a prototype), a `CONTEXT.md` with terms and an alias, and one ADR
- [ ] One data module loads specs from fixtures or `content/` (chosen by an environment variable); GitLab reads go through a separate module that returns nothing for now
- [ ] `/` shows specs in a Pixels `table` grouped by stage with `status-label`, filters by stage, initiative, owner and repo; Indonesian text; base path from an environment variable
- [ ] `bun test` covers the data module against the fixtures; `bun run build` produces a static export

## Blocked by

None. Needs a Pixels pin and read access on the machine that builds it (ADR 0003).
