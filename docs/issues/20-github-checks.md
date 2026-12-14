# 20 — Temporary: run the checks on GitHub

**Type:** AFK · **Labels:** `afk`

## What to build

While kejar-lab lives on GitHub (until #01 gives the GitLab project), pull requests get no CI: `.gitlab-ci.yml` only runs on GitLab. A GitHub Actions workflow runs the same checks on every pull request and on `main`, so a PR shows green or red instead of relying on someone running `bun run check`.

## Acceptance criteria

- [x] `.github/workflows/checks.yml` runs the type check, `bun test`, and each `bun run check` job as its own step, on pull requests and pushes to `main`
- [x] Same Bun version as local work (1.4.4), `bun install --frozen-lockfile`, full git history (the checks compare with `origin/main`)
- [x] Read-only token (`permissions: contents: read`); a newer push cancels the older run
- [x] Marked temporary in the file and the README, with what differs from GitLab
- [x] Green on its first pull request (PR #3, every step passed)

## Differences from the GitLab pipeline

- Checks run from the PR's own `ci/`, not `main`'s (GitLab's `.run-check`): nothing relies on these results for merging yet, so there is nothing for a PR to weaken.
- `approval-gate` only reports who would have to approve; GitHub approvals aren't read.
- `amendment-notify` (a post-merge job that comments on GitLab issues) has no GitHub equivalent.

## When the repo moves to GitLab

Delete `.github/` in the same MR that makes `.gitlab-ci.yml` the pipeline of record.

## Blocked by

None.
