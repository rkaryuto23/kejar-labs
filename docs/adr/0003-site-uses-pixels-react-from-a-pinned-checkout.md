# 0003 — The site uses `@kejar-pixels/react` from a pinned Pixels checkout

- Status: accepted (2026-12-14), revisit if Pixels publishes its packages to a registry
- Deciders: product lead, tech team

## Context

The site (`app/`, design §9) is built with Next.js and should look and behave like Kejar's products. Pixels offers two ways in: the public stylesheet `https://pixels.kejar.id/styles.css` with plain markup (what prototypes use, ADR 0002), and the React packages `@kejar-pixels/react` and `@kejar-pixels/tokens`.

The packages are not on any registry. Pixels' Quick Start installs them by cloning the private repo `gitlab.com/idsdeveloper/kejar/pixels` beside the app (`../kejar-pixels`), running `bun run pack:library`, and adding the two local tarballs; the tarballs must be at those paths wherever the app installs, including CI.

## Decision

- The site uses `@kejar-pixels/react` and `@kejar-pixels/tokens`, installed as the Quick Start describes, not the public stylesheet.
- The Pixels checkout is **pinned**: one tag or commit in `app/pixels.version`, used by local setup and CI. Upgrading Pixels is an MR that bumps the pin.
- CI clones Pixels at the pin with a **read-only deploy token** stored as a CI variable.
- `app/` is its own package (own `package.json` and `bun.lock`), not a root workspace, so the product team's `bun install`, `bun run check` and `bun run doctor` never need Pixels.
- The Pixels `kejar-pixels` skill is kept at `app/.claude/skills/kejar-pixels/`, so it guides site work and not `/prototype`.
- Prototypes are unchanged: still standalone HTML on the public stylesheet.

## Why

- Real components bring Pixels' behaviour (keyboard, focus, dark theme) rather than re-creating it from class names.
- The Pixels skill and guides are written for this setup, so Claude Code can build and review the site against the same rules as the products.
- A pin makes builds repeatable: the site never changes because Pixels moved, and an upgrade is a reviewed change.
- Keeping `app/` out of the root workspace limits the cost of the private dependency to the people who work on the site.

## Consequences

- Every site build, local or CI, needs read access to the private Pixels repo. Losing that access stops the site from building, not the specs or the gates.
- The tech team arranges the pin and the deploy token with the Pixels team before the first site issue (#22).
- Cloud sessions can only build the site once a Pixels read token is saved as an environment secret.
- If Pixels publishes the packages to a registry (design §13), the clone step is replaced by a normal dependency; the pin becomes a version number.

## Alternatives considered

- **Public stylesheet with plain markup (like prototypes):** no private access needed, but no React behaviour, no pinning (latest only), and Pixels' skill and guides don't apply.
- **Committing the tarballs to `app/vendor/`:** no token in CI, but binary files in git and an upgrade path nobody can review.
- **Waiting for a registry:** blocks Phase 4 on another team.
