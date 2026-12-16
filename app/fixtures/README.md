# Site fixtures

Made-up content the site reads in development and tests (`bun run site`, `bun test`), so no fake spec ever enters `content/`. Laid out like the repo root: `content/specs/`, `content/CONTEXT.md`, `content/adr/`.

- `001`: `approved`, with a prototype (later issues: amended after approval).
- `002`: `in-review`.
- `003`: `draft`, with an `eng.md`.
- `004`: no frontmatter, on purpose: the site lists it with a problem marker instead of failing.

These specs are never checked by `frontmatter-check` or `prototype-check`, which read only `content/`.
