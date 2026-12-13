# 03 — Status transition rules

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

Extend `frontmatter-check` to compare each spec's `status` in the MR against its value on `main` and reject illegal moves. Allowed moves are one step forward along the stored lifecycle:

```
(new) → draft → in-review → approved → staging → internal → public
```

plus `in-review → draft` (returned for rework). Everything else fails, including skipping stages, moving backwards from `approved` or later, and deleting an approved spec.

## Acceptance criteria

- [x] A new spec may only start at `draft` (or `in-review`, if opened directly for review)
- [x] Each allowed one-step move passes; `in-review → draft` passes
- [x] Skips (e.g. `draft → approved`, `draft → public`) fail with a message naming the allowed next status
- [x] Backward moves from `approved` or later fail
- [x] Removing a spec folder whose status on `main` is `approved` or later fails
- [x] Unit tests cover every allowed move and representative illegal ones
- [ ] Proven on GitLab with an MR attempting `draft → public`

## Status

Built locally (2026-12-13): `ci/lib/status.ts` (rules), `ci/lib/check-transitions.ts` (compares with main by spec number), `ci/lib/specs.ts` (reads specs from git), `ci/lib/base-ref.ts` (MR: target branch tip; push to main: previous commit; local: origin/main, optional). 115 tests pass, including real-git integration tests. GitLab proof waits on #01.

## Blocked by

- #02
