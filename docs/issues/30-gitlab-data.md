# 30 — GitLab data: Tiket tab, derived status, issue counts

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

Fill the GitLab data module with read-only API calls: `spec::NNN` issues and their child tasks, assignees and linked MRs. The Tiket tab lists slices and tasks; the spec list shows issue counts; status shows `in-development` when derived (design §3.2) and the site shows the further-along of stored and derived status (§4). Riwayat gains MR links and approvers.

## Acceptance criteria

- [ ] Read-only token from an environment variable; without it, the site builds as before and says GitLab data is missing
- [ ] `/specs/NNN-slug/tiket`: slices with state, AFK/HITL, assignees, child tasks per repo, linked MRs
- [ ] Spec list: open/closed issue counts; status derived as design §3.2
- [ ] Riwayat: approval and amendment events link their MR and show the approver
- [ ] Tests over recorded API responses; no network in tests

## Blocked by

01, 23
