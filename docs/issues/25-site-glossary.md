# 25 — Glossary page: `CONTEXT.md`, searchable, with term → spec links

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

`/glosarium/` renders `content/CONTEXT.md` as a list of terms with their English gloss and definition, a search box that filters as you type (term and gloss, case- and accent-insensitive), and for each term the specs whose `prd.md` uses it. Each term has an anchor so specs and chat can link to it.

Parse terms from the format in `.claude/skills/domain-modeling/CONTEXT-FORMAT.md`, the same one the skill writes; if the file has no terms yet, say so and point to `/grill-with-docs`.

## Acceptance criteria

- [ ] Every term in `CONTEXT.md` is shown with its gloss and definition, in file order
- [ ] Search filters terms in the browser; no matches shows an empty state
- [ ] Each term lists the specs mentioning it (whole-word match in `prd.md`), linking to the spec page
- [ ] Each term has a stable anchor (`/glosarium/#siswa`)
- [ ] Tests: parsing the CONTEXT format, term matching (whole word, Indonesian casing)

## Blocked by

- #22
