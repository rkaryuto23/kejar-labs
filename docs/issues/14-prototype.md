# 14 — `/prototype`: Pixels HTML prototype with a state switcher

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

From a spec's `prd.md`, `/prototype` writes `content/specs/NNN-slug/prototype/index.html`: one standalone page styled by `https://pixels.kejar.id/styles.css`, Indonesian UI copy, and a **state switcher** (idle, some, all, empty, disabled, …) so a reviewer can see every state without code (design §7). The prototype is shown to users live from the internal site, so it must work by opening the file, with no build step.

Based on Pocock's `prototype` (UI branch only), plus Pixels' own agent guide (`https://pixels.kejar.id/llms.txt`, `kit/AGENTS.md`). Unlike upstream, the prototype is not throwaway: it is the approved record of the UI, and stays on `main`.

## Acceptance criteria

- [ ] The skill reads the spec's user stories and lists the states the prototype will cover before building
- [ ] Output links only Pixels' CSS (and its fonts); no other network requests, no frameworks, no build step
- [ ] The state switcher covers every state named in the user stories, and is visibly marked as a prototype control
- [ ] Copy uses `CONTEXT.md` terms, in Indonesian
- [ ] A `prototype-check` CI job fails when a spec's `prototype/index.html` doesn't link Pixels' stylesheet or loads scripts from another host
- [ ] Tried once by hand on the test spec from #13

## Blocked by

- #12
