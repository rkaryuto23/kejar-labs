# The kejar-lab site (`app/`)

The read-only website over `content/` (design §9). Next.js App Router, static export, Pixels React components (ADR 0003). Interface text is Indonesian; terms come from `content/CONTEXT.md`.

## Pixels

- The Pixels checkout for this site is `~/.cache/kejar-lab/pixels` (or `$PIXELS_CACHE`), at the commit in `app/pixels.version`. Use it for `/kejar-pixels`: its `site/kit/DESIGN.md`, `site/kit/AGENTS.md` and `site/docs/` match the installed packages. Don't use another checkout, such as `../pixels`, which may be at a different version.
- Check the installed exports in `app/node_modules/@kejar-pixels/react/dist/*.d.ts` before using a component.
- Use Pixels tokens (`var(--…)` from `tokens.css`) in `app/app/site.css`; no hard-coded colors or sizes.

## How it fits together

- **Data step:** `app/scripts/build-data.ts` (Bun) reads specs through `ci/lib` and writes `app/generated/site-data.json`. Pages import only that JSON and the types in `app/data/types.ts`: `ci/lib` uses Bun's APIs, which pages can't.
- **Fixtures:** `bun run site` reads `app/fixtures/`; `bun run site:build` reads `content/`. `SITE_CONTENT=fixtures|content` overrides. Never add a made-up spec to `content/`.
- Next runs under Bun (`bun --bun next …`), so no Node is needed.
- `app/` is its own package (own `bun.lock`), not part of the root install; install it with `bun run site:install`.

## Checks

From the repo root: `bun test` (data layer), `bun run site:typecheck`, `bun run site:build`. Check pages with the keyboard, in both themes, and at 390px wide.
