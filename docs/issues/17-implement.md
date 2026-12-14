# 17 — `/implement`, `/implement-spec` and `tdd`

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

In a code repo, `/implement <issue>` builds one kejar-lab ticket test-first and commits it on the current branch; `/implement-spec NNN` builds all of a spec's tickets on one integration branch, working the frontier of unblocked tickets. Code MRs close their own task with `Closes idsdeveloper/kejar/labs#N` (design §5).

Based on Pocock's `implement`, `implement-spec` and `tdd`, with the issue tracker fixed to the kejar-lab GitLab project.

## Acceptance criteria

- [x] `/implement` fetches the ticket and its spec, confirms test seams, works red → green, commits
- [x] `/implement-spec` works the ticket frontier and keeps one integration branch
- [x] Commit and MR text uses the closing reference for the task (cross-repo) or the issue (single-repo)
- [x] Never closes a slice issue itself: the slice closes after end-to-end verification (design §5, rule 3)
- [ ] Tried once in a code repo on a ticket from #16 (done against a fake GitLab; the real one waits for #01)

## Status

Built (2026-12-14): `.claude/skills/implement/`, `.claude/skills/implement-spec/`, `.claude/skills/tdd/` (with Pocock's `tests.md` and `mocking.md`); `ci/ticket-info.ts` (one ticket, its spec, blockers, child tasks and this repo's closing reference) and `ci/spec-tickets.ts` (a spec's tickets, their states, the frontier, and one repo's closing lines), both on `ci/lib/ticket-graph.ts`; read calls in `ci/lib/gitlab.ts`; `GITLAB_TOKEN` in CONTRIBUTING. 310 tests pass.

How the skills know the graph: they read it back from GitLab over the REST API, not from `.tickets/` drafts (only the publisher has those). Blockers come from each issue's *Blocked by* section; a task's parent from its "Part of #N" line; repos and spec from the `repo::` and `spec::` labels. The parsing tests feed in descriptions made by `/to-tickets`' own writers, so the two can't drift apart. Reading needs only a `read_api` token.

Decisions:
- `/implement-spec` keeps one integration branch **per repo** (same name, `spec/NNN-slug`) and one implementer per repo part of a ticket, so a front-end part can start against the API contract's mock while the API part is built. A ticket counts as done once all its parts are merged.
- If the current branch is the default branch, `/implement` creates `NNN-<ticket>-slug` first rather than committing there.
- The closing reference goes in the commit message and the MR description. `closingRef` can only return a child task for a cross-repo ticket, so no skill can close a slice issue by reference.
- Review uses Claude Code's `code-review` skill if the session has it (Pocock's isn't vendored), otherwise a review against the ticket and `eng.md`.

Trial, in a throwaway layout with a fake GitLab that both accepts and serves issues: `publish-tickets` published a two-ticket spec; from a made-up `api` repo, `ticket-info` gave #1 `Closes …#1` (single-repo) and #2 `Closes …#3` (its api task), flagging #2 as blocked by #1. The ticket was built red → green (three tests) and committed with its closing line; after #1 was closed, `spec-tickets` moved the frontier to #2 and gave the matrikulasi MR `Closes …#4`. Not tried yet: the real GitLab (#01), and `/implement-spec`'s subagents on a real spec.

Fixed along the way: an empty `GITLAB_TOKEN` passed the scripts' check (also in `publish-tickets`); design §5 named the project `kejar/kejar-lab`, not `kejar/labs`.

## Blocked by

- #16
