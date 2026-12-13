# 09 — Amendment notification

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

After an `amendment` MR merges to `main`, a pipeline job posts a comment on every issue listed in its Affected issues section, so developers (and their agents) working on those issues learn the spec changed. The comment names the spec, links the merged MR, and quotes the MR title.

## Acceptance criteria

- [x] Runs only on `main` after merging an MR labelled `amendment`
- [x] Comments once on each listed issue: spec ID and title, link to the MR, MR title
- [x] `Affected issues: none` posts nothing
- [x] Re-running the job does not post duplicate comments
- [x] Uses a token with permission to comment (scope agreed in #01 or added here)
- [ ] Proven on GitLab: merging the test amendment from #08 comments on its listed issue

## Status

Built locally (2026-12-13): `ci/amendment-notify.ts` (job entry), `ci/lib/amendment-notice.ts` (comment text and marker), new calls in `ci/lib/gitlab.ts`, and the `amendment-notify` job (push pipelines on `main`). 232 tests pass, including end-to-end runs against a fake GitLab API that stores comments.

How it works:

- Finds the merged MR through the API's "merge requests for this commit" (works for merge commits, squash and fast-forward), and acts only on merged MRs labelled `amendment` that target `main`.
- Reads the amended specs by re-running #08's detection on the push (the commit before the push → now), so the comment names each spec's number and title and the files changed.
- Each comment ends with a hidden marker, `<!-- kejar-lab:amendment-notice mr=N -->`. Before commenting, the job reads all of the issue's comments (every page) and skips it if the marker is there, so retries never post twice.
- An issue it can't comment on (deleted, no permission) doesn't stop the others; the job fails at the end so someone retries. A description edited after merging into one without a valid section also fails, asking for a manual notice.
- Token: `GITLAB_WRITE_TOKEN` (api scope), as in #01.

GitLab proof waits on #01.

## Blocked by

- #08
