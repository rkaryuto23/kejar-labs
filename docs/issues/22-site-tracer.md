# 22 — Site tracer: `app/` skeleton, spec list from `content/`, built in CI

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

The thinnest end-to-end site (design §9): a Next.js App Router app in `app/` with `output: 'export'`, styled with `@kejar-pixels/react`, whose home page is a plain table of every spec read from `content/specs/` at build time: number, title, status, owner. Interface text is Indonesian.

Decisions made while planning (2026-12-16):

- **Bun workspace.** The root `package.json` lists `app` as a workspace; `app/` has its own `package.json` (Next, React 19, Pixels). The site reads specs through `ci/lib` (`frontmatter.ts`, `specs.ts`, `status.ts`), so the site and the checks can never disagree about what a spec is. One `bun install` at the root.
- **Pixels from a pinned commit.** `@kejar-pixels/react` and `@kejar-pixels/tokens` aren't on a registry; Pixels' quick start installs them from tarballs built in a checkout. A script (`bun run pixels`) clones `https://gitlab.com/idsdeveloper/kejar/pixels.git` at the commit pinned in `app/pixels.version` into a cache outside the repo, builds both packages, and leaves the two tarballs where `app/package.json` points. Nothing built is committed. Upgrading Pixels is a one-line MR. See ADR 0003 (`docs/adr/`).

## Acceptance criteria

- [x] `bun run site` (dev) and `bun run site:build` (static export to `app/out/`) work from the root
- [x] Home page lists every spec in `content/specs/`, ordered by number, with title, status and owner; an empty `content/specs/` shows an empty state, not an error
- [x] A spec whose `prd.md` fails the frontmatter contract is listed with a visible problem marker, and the build still succeeds (`frontmatter-check` is what blocks merges)
- [x] `bun run pixels` fetches and packs Pixels at the pinned commit; it is idempotent and needs no other Pixels checkout
- [x] `layout.tsx` loads Pixels' fonts, tokens and styles in the documented order; the **Tema gelap** toggle sets `data-theme="dark"`
- [x] A `site-build` CI job (GitLab and the temporary GitHub workflow) runs `bun run pixels`, installs, type-checks and builds the site on MRs that touch `app/`, `content/`, `ci/lib/` or the root package files
- [x] In development and tests the site reads `app/fixtures/` (three specs at different stages, one with a prototype, a `CONTEXT.md` with terms, one ADR) instead of `content/`, chosen by an environment variable, so no fake spec enters `content/`
- [x] `app/.claude/skills/kejar-pixels/SKILL.md` is Pixels' skill, verbatim, with its source and date; `app/CLAUDE.md` names the checkout path
- [x] Unit tests for the data layer (specs → list rows) against the fixtures, run by the existing `bun test`
- [x] `doctor` notes when the Pixels tarballs are missing and says to run `bun run pixels`
- [x] README and CONTRIBUTING describe how to run the site

## Status

Built (2026-12-16): `app/` (Next.js 16.5 static export, React 19.2, Pixels at `e87e938`), `app/scripts/pixels.ts` (`bun run pixels`), the data step `app/scripts/build-data.ts` with `app/data/`, `app/fixtures/`, the `site-build` job (GitLab and the GitHub workflow), a Pixels-tarball check in `doctor`, `app/README.md`, `app/CLAUDE.md`, and Pixels' skill in `app/.claude/skills/kejar-pixels/`. 344 tests pass.

Decisions made while building:

- **A data step instead of importing `ci/lib` in pages.** `ci/lib` uses Bun's APIs (`Bun.YAML`, `Bun.spawnSync`), which Next's build can't. A Bun script reads `content/` through `ci/lib` and writes `app/generated/site-data.json`; pages import only that and `app/data/types.ts`. #27's GitLab snapshot can follow the same path.
- **Next runs under Bun** (`bun --bun next …`). It builds and serves fine, so neither the CI image nor product computers need Node.
- **Pixels is cached outside the repo** (`~/.cache/kejar-lab/pixels`, or `$PIXELS_CACHE`): never a checkout someone works in, and `bun test` never finds Pixels' own tests. Packing runs Pixels' build only; its tests and generated-file checks need Python and are Pixels' CI's job. The cache uses `core.autocrlf=false`, and child commands get the real `bun` executable first on PATH (an npm-installed `bun` on Windows is a `.cmd` wrapper that can't pass Pixels' `"use client"` banner).
- **`overrides` in the root `package.json`** points `@kejar-pixels/tokens` at the tarball. Without it, Bun resolves the React package's peer dependency from npm, where it doesn't exist.
- Packing twice gives byte-identical tarballs, so `bun install --frozen-lockfile` holds on this machine. Whether Linux CI packs the same bytes is checked by the GitHub workflow.
- Status words are the stored values (`draft`, `in-review`, …) with Pixels tones: neutral for draft, info for in-review and the stages before public, success for approved and public. #24 replaces the words once `CONTEXT.md` names the stages.

Not tried yet: the GitLab `site-build` job (needs #01), and a visual pass in a browser (light, dark, 390px). The exported HTML, styles and font were checked over HTTP.

Found on the way: `ci/lib/doctor.test.ts` failed 8 of 9 tests on Windows (the fake computer used `/` paths, `doctor` joins with `\`); fixed in the test.

## Blocked by

None.
