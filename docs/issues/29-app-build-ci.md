# 29 — `app-build` CI job and smoke test

**Type:** HITL (needs the Pixels deploy token) · **Labels:** `phase::4`, `hitl`

## What to build

A GitLab CI job that clones Pixels at `app/pixels.version` with a read-only deploy token, installs, runs the app's tests, builds the export, and runs one Playwright smoke test over it. It runs when `app/**` or `content/**` changes, so a spec that breaks the site fails its own MR. GitLab only: not added to the temporary GitHub workflow. Design §9, ADR 0003.

## Acceptance criteria

- [ ] Deploy token stored as a masked CI variable; never printed
- [ ] Job runs on MRs changing `app/**` or `content/**`, and on `main`
- [ ] Smoke test over the built export: list → spec → each tab → glossary → search, by keyboard, in light and dark, at 390px wide; no console errors
- [ ] Clear failure message when Pixels can't be cloned (token missing or expired)
- [ ] README "CI jobs" table updated

## Blocked by

22, and the Pixels deploy token
