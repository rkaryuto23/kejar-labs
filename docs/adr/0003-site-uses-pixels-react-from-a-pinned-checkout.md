# 0003 — The site uses `@kejar-pixels/react` from a pinned Pixels checkout

- Status: accepted (2026-12-14, revised 2026-12-16), revisit if Pixels publishes its packages to a registry
- Deciders: product lead, tech team

## Context

The site (`app/`, design §9) is built with Next.js and should look and behave like Kejar's products. Pixels offers two ways in: the public stylesheet `https://pixels.kejar.id/styles.css` with plain markup (what prototypes use, ADR 0002), and the React packages `@kejar-pixels/react` and `@kejar-pixels/tokens`.

The packages are not on any registry. Pixels' Quick Start installs them by cloning the **private** repo `gitlab.com/idsdeveloper/kejar/pixels`, running `bun run pack:library`, and adding the two local tarballs; the tarballs must be at those paths wherever the app installs, including CI.

## Decision

- The site uses `@kejar-pixels/react` and `@kejar-pixels/tokens`, installed as the Quick Start describes, not the public stylesheet.
- The Pixels checkout is **pinned**: one commit in `app/pixels.version`, used by local setup and CI. `bun run pixels` clones Pixels at the pin into a cache outside the repo (`~/.cache/kejar-lab/pixels`), never a checkout someone works in, and packs the tarballs into `app/vendor/` (not committed). Upgrading Pixels is an MR that bumps the pin.
- People use their own GitLab login for Pixels. CI uses a **read-only deploy token** (`PIXELS_GIT_USER`, `PIXELS_GIT_TOKEN`), sent as a header and never written to a URL or git config. Until a token exists, CI doesn't build the site.
- `app/` is its **own package** (own `package.json` and `bun.lock`), not a root workspace, so the root `bun install`, `bun run check`, `bun run doctor` and the CI checks never need Pixels.
- The site still reads specs through `ci/lib`: a Bun data step (`app/scripts/build-data.ts`) imports `../ci/lib` and writes the JSON the pages read. That import needs no workspace, and pages can't import `ci/lib` anyway, since it uses Bun's APIs.
- The Pixels `kejar-pixels` skill is kept at `app/.claude/skills/kejar-pixels/`, so it guides site work and not `/prototype`.
- Prototypes are unchanged: still standalone HTML on the public stylesheet.

## Why

- Real components bring Pixels' behaviour (keyboard, focus, dark theme) rather than re-creating it from class names.
- The Pixels skill and guides are written for this setup, so Claude Code can build and review the site against the same rules as the products.
- A pin makes builds repeatable: the site never changes because Pixels moved, and an upgrade is a reviewed change.
- Keeping `app/` out of the root install limits the private dependency to the people and jobs that build the site; product people never need Pixels access.
- The data step gives the site and the checks one definition of a spec without the workspace.

## Consequences

- Building the site, locally or in CI, needs read access to the private Pixels repo. Losing it stops the site from building, not the specs or the gates.
- CI doesn't build the site until a read-only Pixels deploy token is set up: on GitLab after #01, as masked, protected CI variables; the `site-build` job is skipped without them.
- A change to `ci/lib` can break the site; `site-build` runs on it once it runs at all.
- If Pixels publishes the packages to a registry (design §13), the clone step is replaced by a normal dependency; the pin becomes a version number.

## Alternatives considered

- **Public stylesheet with plain markup (like prototypes):** no private access needed, but no React behaviour, no pinning (latest only), and Pixels' skill and guides don't apply.
- **Committing the tarballs to `app/vendor/`:** no token in CI, but binary files in git and an upgrade path nobody can review.
- **Waiting for a registry:** blocks Phase 4 on another team.
- **`app/` as a root Bun workspace** (tried on 2026-12-16, on the mistaken belief that Pixels was public): one install, but every `bun install` and every CI job would have needed Pixels access. Dropped the same day; the data step already gives the reuse the workspace was for.
