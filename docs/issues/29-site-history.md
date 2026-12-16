# 29 — History tab and "changed after approval"

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

The spec page's **Riwayat** tab (design §9): when the spec was created, each status change (who, when, the MR), the approval (the merged MR that set `approved` and who approved it), each amendment (merged MRs labelled `amendment`, with their Affected issues) and each release-stage move. None of this is stored in `prd.md` (§3.2): it comes from git history and the GitLab API.

The list and spec header show **Diubah setelah disetujui** on a spec with at least one amendment merged after its approval (§4.1).

Git history: walk `main` for commits touching the spec folder, reading the status at each commit with the same code `frontmatter-check` uses (matched by number, so slug renames don't break history); attach MRs with "merge requests for this commit" (`ci/lib/gitlab.ts`). CI already fetches with `GIT_DEPTH: 0`.

## Acceptance criteria

- [ ] **Riwayat** lists events newest first, each linking to its commit or MR
- [ ] Approval shows the approving users from the MR's approvals; amendments show their Affected issues
- [ ] "Diubah setelah disetujui" appears on the list and spec page exactly when an amendment merged after approval
- [ ] A slug rename doesn't split the history
- [ ] Without GitLab data, git-only events still show (commits, status changes) and MR details say they're unavailable
- [ ] Tests on a real temporary git repo (as the transition tests do) plus the fake API

## Blocked by

- #27
