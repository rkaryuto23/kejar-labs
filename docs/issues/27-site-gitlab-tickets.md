# 27 — GitLab data tracer: Tickets tab and issue counts

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

The first GitLab API data on the site (design §9). At build time, with a read-only token (`read_api`, CI variable `SITE_GITLAB_TOKEN`), fetch the kejar-lab issues labelled `spec::NNN` and their child tasks and linked MRs. The spec page gets a **Tiket** tab: slices (title, state, AFK/HITL, assignees, blocked by), each slice's repo tasks, and the MRs that close them, all linking to GitLab. The list gets an open/total issue count per spec.

Reuse `ci/lib/gitlab.ts` (and the labels `/to-tickets` writes, `ci/lib/tickets.ts`) rather than a second client. The fetch writes one JSON snapshot that the pages read, so the export stays static and tests can feed a fixture.

## Acceptance criteria

- [ ] One build-time fetch writes `gitlab.json` (issues, tasks, MRs per spec); pages read only that file
- [ ] **Tiket** tab shows slices with their tasks, assignees and closing MRs; the list shows issue counts
- [ ] Without a token or without network the site still builds: GitLab sections say the data isn't available, and the build log says why. In CI on `main` a missing token fails the build
- [ ] The token is never written into the export or the log
- [ ] Tests against the fake GitLab API used by `approval-gate`'s tests: pagination, a cross-repo slice with child tasks, a spec with no issues

## Blocked by

- #23
