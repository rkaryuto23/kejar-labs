# 25 — History tab and "changed after approval", from git

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

The Riwayat tab and the spec list's "changed after approval" flag, worked out from git history at build time: the approval is the commit that set `status: approved`; amendments are later commits touching `prd.md` or `prototype/`; promotions are later status changes. GitLab adds MR links and approvers later (#30). Design §9.

## Acceptance criteria

- [ ] The data layer reads `git log` for each spec folder (the build needs a full clone, and says so if history is shallow)
- [ ] `/specs/NNN-slug/riwayat` lists, newest first: creation, approval, each amendment, each promotion, with date, author and commit subject
- [ ] The spec list and spec header show "berubah setelah disetujui" when an amendment exists
- [ ] Tests build a throwaway git repo from the fixtures and check each event type, including a spec never approved and an `eng.md`-only change (not an amendment)

## Blocked by

23
