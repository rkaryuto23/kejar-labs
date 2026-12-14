# 31 — Pages deploy, schedule and access control

**Type:** HITL · **Labels:** `phase::4`, `hitl`

## What to build

Publish the site on GitLab Pages, visible to project members only, rebuilt on every merge to `main` and every 30 minutes, showing when it was last built. Design §9.

## Acceptance criteria

- [ ] `pages` job publishes the export from `app-build`; base path set for the project's Pages URL
- [ ] Pages access control on: a non-member is refused, a member sees the site
- [ ] Pipeline schedule every 30 minutes rebuilds it
- [ ] Footer shows "Terakhir diperbarui" with the build time
- [ ] README and CONTRIBUTING link the site

## Blocked by

01, 29
