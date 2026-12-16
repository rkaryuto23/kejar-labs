# kejar-lab site

The website that shows `content/`: specs, glossary and decisions (design §9, issues 22–32). Read-only; editing happens in merge requests.

## Run it

From the repo root, with Bun 1.4+ (no Node needed):

```sh
bun run pixels       # once, and after app/pixels.version changes: packs Pixels into app/vendor/
bun install
bun run site         # http://localhost:3000, with the made-up specs in app/fixtures/
bun run site:build   # static export of the real content/ into app/out/
```

`SITE_CONTENT=content bun run site` shows the real `content/` in development; `SITE_BASE_PATH=/labs` builds for a site served under a path.

## Pixels

`@kejar-pixels/react` and `@kejar-pixels/tokens` aren't on a registry ([ADR 0003](../docs/adr/0003-site-uses-pixels-react-from-a-pinned-checkout.md)). `bun run pixels` clones Pixels at the commit in `app/pixels.version` into `~/.cache/kejar-lab/pixels` (or `$PIXELS_CACHE`), builds both packages and copies the tarballs to `app/vendor/`, which isn't committed. To upgrade Pixels, put the new commit in `app/pixels.version`, run `bun run pixels` and `bun install`, check the site, and commit the pin and `bun.lock` together.

## Layout

```
app/
├── app/            ← pages (Next.js App Router) and site.css
├── components/     ← site components built from Pixels
├── data/           ← types the pages read, and the Bun code that reads content/ through ci/lib
├── scripts/        ← build-data.ts (the data step), pixels.ts (bun run pixels)
├── fixtures/       ← made-up content for development and tests
└── pixels.version  ← the pinned Pixels commit
```
