# 16 — `/to-tickets`: slices as GitLab issues

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

From an approved spec and its `eng.md`, `/to-tickets` proposes vertical slices, agrees them with the developer, then creates them as issues in the kejar-lab GitLab project (design §5): labels `spec::NNN`, `repo::<repo>`, `afk`/`hitl`; a *Parent* link to `prd.md`; *Blocked by*; and one child task per repo when a slice crosses repos.

Based on Pocock's `to-tickets`. The skill writes the tickets as local drafts first (`.tickets/NNN/`, not committed) for review, and publishes them only when the developer says so.

## Acceptance criteria

- [x] Proposes the breakdown as a numbered list (title, blocked by, what it delivers) and waits for approval
- [x] Creates issues in dependency order through the GitLab API, so *Blocked by* can name real issue numbers
- [x] Cross-repo slices get one child task per repo; single-repo slices get none
- [x] Drafts are one Markdown file per ticket; a dry run (the default) prints the plan and calls no API
- [ ] Proven on GitLab: a test spec's tickets appear with the right labels and links

## Status

Built (2026-12-14): `.claude/skills/to-tickets/` (`SKILL.md`, `TICKET-TEMPLATE.md`); `ci/publish-tickets.ts` with `ci/lib/tickets.ts` (parse and check drafts, order, descriptions) and `ci/lib/publish-tickets.ts`; issue and task calls in `ci/lib/gitlab.ts`; `.tickets/` in `.gitignore`. 289 tests pass.

How it works: the skill agrees the slices, writes `.tickets/NNN/*.md`, runs `bun ci/publish-tickets.ts .tickets/NNN` (dry run), and only with the developer's yes adds `--publish`. Publishing is refused unless the spec is `approved` or later and has an `eng.md`. It creates issues in dependency order and writes each issue number back into its draft as it goes, so a run that fails halfway can be rerun and picks up where it stopped. Publishing needs the developer's own `GITLAB_TOKEN` (api scope) in their environment, never pasted into chat.

Change from the plan above: instead of a `--dry-run` flag that writes files, drafts always come first and the dry run is the default.

Child tasks: GitLab's REST API can't create a Task under an issue, so this uses GraphQL `workItemCreate`, which GitLab still marks as "Experiment". The fields used were checked against gitlab.com's live schema (2026-12-14); the parent is found through the REST issue's `id`, not the experimental work-item lookups. Tested end to end against a fake GitLab only. Still to do: the proof on the real project, once #01 gives access.

## Blocked by

- #12
- #01 (for the GitLab proof only)
