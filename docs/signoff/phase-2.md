# Phase 2 sign-off session (issue 18)

Phase 2 is done when a product person, on their own machine with Claude Code, runs `/grill-with-docs` → `/to-spec` → `/prototype` for a small real feature without help, and opens the MR (design §12). This page is the runbook for that session and the sheet for its notes.

## Before (the facilitator, a day ahead)

- [ ] The GitLab project is set up (#01) and the CI jobs run on MRs.
- [ ] The product person is a project member (Developer or above). On GitLab.com Free, a private top-level group can have at most 5 members.
- [ ] They have done "Getting set up" in `CONTRIBUTING.md` on their own, and `bun run doctor` ends with "Ready": git name and email, a GitLab token for git, the clone, dependencies, Claude Code. Note anything they had to ask about: that counts as a finding too.
- [ ] A **small real feature** is chosen: one screen or flow, a few user stories, one or two repos. Not a toy, not a whole initiative.
- [ ] An observer is booked: someone who watches and writes notes, and doesn't help.

## During

The product person drives. The observer only writes. If they are truly stuck for more than 10 minutes, the observer may unblock them; write down exactly what was said, since that is a fix to make.

1. `claude` in the `kejar-lab` folder.
2. `/grill-with-docs`, about the feature.
3. `/to-spec`.
4. `/prototype`, and click through every state in the browser, narrow and with **Tema gelap**.
5. Let Claude push and open the MR.

## Notes

Fill one row per step. "Asked Claude to explain" counts questions to Claude, which are fine; "Needed a person" counts the times someone had to help, which are what we fix.

| Step | Minutes | Got stuck on | Asked Claude to explain | Needed a person |
|---|---|---|---|---|
| Setup (before the session) | | | | |
| `/grill-with-docs` | | | | |
| `/to-spec` | | | | |
| `/prototype` | | | | |
| Push and MR | | | | |

Who: … · Date: … · Feature: … · MR: …

## After

- [ ] The MR's `frontmatter-check`, `spec-id-unique`, `skills-check` and `prototype-check` jobs pass. (`approval-gate` stays red until approvals: expected.)
- [ ] Each row with something in "Got stuck on" or "Needed a person" becomes a fix: in the skill's `SKILL.md`, or in `CONTRIBUTING.md`. One MR for all of them is fine; it needs one product and one tech approval.
- [ ] The filled-in notes are added below, and issue 18 is closed.

## Sessions

None yet.
