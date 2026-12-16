# 23 — Spec page: PRD, Prototype and Eng tabs

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

One static page per spec at `/specs/NNN-slug/`, linked from the list (#22), with tabs (design §9): **PRD** (rendered `prd.md`, frontmatter shown as a header: status, initiative, owner, repos), **Prototipe** (the spec's `prototype/index.html` in an iframe), **Eng** (rendered `eng.md`). Tabs for missing files say what's missing and which skill writes it (`/prototype`, `/to-eng`).

The prototype is copied into the export unchanged, so the iframe shows exactly the HTML on `main` (ADR 0002). The site sets the prototype's `data-theme` to match its own and passes its hash through, so `prototipe#keadaan=kosong` opens one state, and a "Buka di tab baru" link opens it full page.

## Acceptance criteria

- [ ] Every spec gets a page; tabs are paths (`/specs/NNN-slug/`, `…/prototipe/`, `…/eng/`) so each can be linked
- [ ] Markdown renders headings, lists, tables, code and links; relative links inside `prd.md`/`eng.md` resolve to the right site page or file
- [ ] `prototype/` (with any files beside `index.html`) is copied into `app/out/` and shown in a sandboxed iframe that still loads Pixels' CSS
- [ ] Missing `eng.md` or prototype shows an empty state naming the skill that creates it
- [ ] Readable at 390px wide and in **Tema gelap**
- [ ] Tests: slug → page params, prototype copy, relative-link rewriting

## Blocked by

- #22
