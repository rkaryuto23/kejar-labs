# 31 — Deploy: GitLab Pages, members only, rebuilt on merge and every 30 minutes

**Type:** HITL (needs a project Maintainer in GitLab settings) · **Labels:** `phase::4`, `hitl`

## What to build

Publish the site (design §9): a `pages` job builds the export and publishes it with GitLab Pages, visible to project members only. It runs on every merge to `main` and on a 30-minute pipeline schedule, so GitLab data (issues, MRs) stays fresh. Every page shows **Terakhir diperbarui** with the build time and commit.

The schedule runs only `pages`, not the checks.

## Acceptance criteria

- [ ] `pages` job on `main` pushes and on the schedule only; it uses `SITE_GITLAB_TOKEN` (a project access token, `read_api`, Reporter, masked and protected)
- [ ] Settings (by a Maintainer): Pages access control on, Pages visibility "Only project members"; a 30-minute pipeline schedule on `main`
- [ ] A signed-out browser and a non-member are refused; a member sees the site
- [ ] Each page shows Terakhir diperbarui (build time in WIB, short commit)
- [ ] Prototypes load inside the Pages site (Pixels CSS from `pixels.kejar.id` is allowed by the iframe)
- [ ] README lists the site's URL and how the token is rotated

## Blocked by

- #01
- #22
