# 17 — `/implement`, `/implement-spec` and `tdd`

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

In a code repo, `/implement <issue>` builds one kejar-lab ticket test-first and commits it on the current branch; `/implement-spec NNN` builds all of a spec's tickets on one integration branch, working the frontier of unblocked tickets. Code MRs close their own task with `Closes idsdeveloper/kejar/labs#N` (design §5).

Based on Pocock's `implement`, `implement-spec` and `tdd`, with the issue tracker fixed to the kejar-lab GitLab project.

## Acceptance criteria

- [ ] `/implement` fetches the ticket and its spec, confirms test seams, works red → green, commits
- [ ] `/implement-spec` works the ticket frontier and keeps one integration branch
- [ ] Commit and MR text uses the closing reference for the task (cross-repo) or the issue (single-repo)
- [ ] Never closes a slice issue itself: the slice closes after end-to-end verification (design §5, rule 3)
- [ ] Tried once in a code repo on a ticket from #16

## Blocked by

- #16
