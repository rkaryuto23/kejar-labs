# 24 — Prototype tab: iframe, theme and state

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

`/specs/NNN-slug/prototipe` shows the spec's `prototype/index.html` in an iframe served from the site's own origin. The prototype follows the site's theme and opens the state named in the URL. Prototypes themselves are not changed. Design §9.

## Acceptance criteria

- [ ] The export copies each spec's `prototype/` folder so it is served same-origin
- [ ] On load, and when the site theme changes, the site sets `data-theme` on the prototype's `<html>` to match
- [ ] The page's hash passes through to the iframe: `prototipe#keadaan=kosong` opens that state; changing state in the prototype updates the page's hash, so the address can be shared
- [ ] A link opens the prototype alone in a new tab
- [ ] A spec with no prototype shows an empty state
- [ ] Works with the fixture prototype built from `.claude/skills/prototype/TEMPLATE.html`

## Blocked by

23
