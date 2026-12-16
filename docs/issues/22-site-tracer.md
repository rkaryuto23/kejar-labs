# 22 — Site tracer: `app/` skeleton, spec list from `content/`, built in CI

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

The thinnest end-to-end site (design §9): a Next.js App Router app in `app/` with `output: 'export'`, styled with `@kejar-pixels/react`, whose home page is a plain table of every spec read from `content/specs/` at build time: number, title, status, owner. Interface text is Indonesian.

Decisions made while planning (2026-12-16):

- **Bun workspace.** The root `package.json` lists `app` as a workspace; `app/` has its own `package.json` (Next, React 19, Pixels). The site reads specs through `ci/lib` (`frontmatter.ts`, `specs.ts`, `status.ts`), so the site and the checks can never disagree about what a spec is. One `bun install` at the root.
- **Pixels from a pinned commit.** `@kejar-pixels/react` and `@kejar-pixels/tokens` aren't on a registry; Pixels' quick start installs them from tarballs built in a checkout. A script (`bun run pixels`) clones `https://gitlab.com/idsdeveloper/kejar/pixels.git` at the commit pinned in `app/pixels.version` (or reuses `../kejar-pixels` if it is at that commit), runs `pack:library`, and leaves the two tarballs where `app/package.json` points. Nothing built is committed. Upgrading Pixels is a one-line MR. See ADR 0003 (`docs/adr/`).

## Acceptance criteria

- [ ] `bun run site` (dev) and `bun run site:build` (static export to `app/out/`) work from the root
- [ ] Home page lists every spec in `content/specs/`, ordered by number, with title, status and owner; an empty `content/specs/` shows an empty state, not an error
- [ ] A spec whose `prd.md` fails the frontmatter contract is listed with a visible problem marker, and the build still succeeds (`frontmatter-check` is what blocks merges)
- [ ] `bun run pixels` fetches and packs Pixels at the pinned commit; it is idempotent and works without `../kejar-pixels`
- [ ] `layout.tsx` loads Pixels' fonts, tokens and styles in the documented order; the **Tema gelap** toggle sets `data-theme="dark"`
- [ ] A `site-build` CI job (GitLab and the temporary GitHub workflow) runs `bun run pixels`, installs, type-checks and builds the site on MRs that touch `app/`, `content/`, `ci/lib/` or the root package files
- [ ] In development and tests the site reads `app/fixtures/` (three specs at different stages, one with a prototype, a `CONTEXT.md` with terms, one ADR) instead of `content/`, chosen by an environment variable, so no fake spec enters `content/`
- [ ] `app/.claude/skills/kejar-pixels/SKILL.md` is Pixels' skill, verbatim, with its source and date; `app/CLAUDE.md` names the checkout path
- [ ] Unit tests for the data layer (specs → list rows) against the fixtures, run by the existing `bun test`
- [ ] `doctor` notes when the Pixels tarballs are missing and says to run `bun run pixels`
- [ ] README and CONTRIBUTING describe how to run the site

## Blocked by

None.
