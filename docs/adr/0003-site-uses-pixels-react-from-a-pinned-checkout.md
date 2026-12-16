# 0003 — The site uses `@kejar-pixels/react` from a pinned Pixels checkout

- Status: accepted (2026-12-14, revised 2026-12-16), revisit if Pixels publishes its packages to a registry
- Deciders: product lead, tech team

## Context

The site (`app/`, design §9) is built with Next.js and should look and behave like Kejar's products. Pixels offers two ways in: the public stylesheet `https://pixels.kejar.id/styles.css` with plain markup (what prototypes use, ADR 0002), and the React packages `@kejar-pixels/react` and `@kejar-pixels/tokens`.

The packages are not on any registry. Pixels' Quick Start installs them by cloning `gitlab.com/idsdeveloper/kejar/pixels` beside the app (`../kejar-pixels`), running `bun run pack:library`, and adding the two local tarballs; the tarballs must be at those paths wherever the app installs, including CI. The repo can be cloned without a login (checked 2026-12-16).

## Decision

- The site uses `@kejar-pixels/react` and `@kejar-pixels/tokens`, installed as the Quick Start describes, not the public stylesheet.
- The Pixels checkout is **pinned**: one tag or commit in `app/pixels.version`, used by local setup and CI. `bun run pixels` clones Pixels at the pin into a cache outside the repo (`~/.cache/kejar-lab/pixels`), never a checkout someone works in, and packs the tarballs into `app/vendor/`. Upgrading Pixels is an MR that bumps the pin.
- No token: the repo is public. If it becomes private, CI gets a read-only deploy token.
- `app/` is a **root Bun workspace** with its own `package.json`, and reads specs through `ci/lib`, so the site and the CI checks share one definition of a spec. `bun run check` and `bun run doctor` never import the site.
- The Pixels `kejar-pixels` skill is kept at `app/.claude/skills/kejar-pixels/`, so it guides site work and not `/prototype`.
- Prototypes are unchanged: still standalone HTML on the public stylesheet.

## Why

- Real components bring Pixels' behaviour (keyboard, focus, dark theme) rather than re-creating it from class names.
- The Pixels skill and guides are written for this setup, so Claude Code can build and review the site against the same rules as the products.
- A pin makes builds repeatable: the site never changes because Pixels moved, and an upgrade is a reviewed change.
- A workspace lets the site reuse `ci/lib` for frontmatter, status and spec reading instead of re-implementing them, which would drift from the checks.

## Consequences

- A root `bun install` installs the site's dependencies too, so it needs the Pixels tarballs: run `bun run pixels` first. `doctor` says so when they are missing.
- Every site build, local or CI, clones Pixels at the pin. If the repo becomes private, losing read access stops the site from building, not the specs or the gates.
- A change to `ci/lib` can break the site, so the `site-build` job runs on it.
- If Pixels publishes the packages to a registry (design §13), the clone step is replaced by a normal dependency; the pin becomes a version number.

## Alternatives considered

- **Public stylesheet with plain markup (like prototypes):** no clone needed, but no React behaviour, no pinning (latest only), and Pixels' skill and guides don't apply.
- **Committing the tarballs to `app/vendor/`:** no clone in CI, but binary files in git and an upgrade path nobody can review.
- **Waiting for a registry:** blocks Phase 4 on another team.
- **`app/` as a standalone package, outside the workspace** (this ADR's 2026-12-14 version): keeps Pixels out of the root install, but the site would re-implement reading specs. Replaced on 2026-12-16.
