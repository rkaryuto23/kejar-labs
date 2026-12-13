# 09 — Amendment notification

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

After an `amendment` MR merges to `main`, a pipeline job posts a comment on every issue listed in its Affected issues section, so developers (and their agents) working on those issues learn the spec changed. The comment names the spec, links the merged MR, and quotes the MR title.

## Acceptance criteria

- [ ] Runs only on `main` after merging an MR labelled `amendment`
- [ ] Comments once on each listed issue: spec ID and title, link to the MR, MR title
- [ ] `Affected issues: none` posts nothing
- [ ] Re-running the job does not post duplicate comments
- [ ] Uses a token with permission to comment (scope agreed in #01 or added here)
- [ ] Proven on GitLab: merging the test amendment from #08 comments on its listed issue

## Blocked by

- #08
