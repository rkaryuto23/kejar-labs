---
name: to-tickets
description: "Break an approved kejar-lab spec (prd.md + eng.md) into tracer-bullet slices, agree them with the developer, then publish them as issues in the kejar-lab GitLab project with labels, blocking edges and one child task per repo. Usage: /to-tickets NNN"
disable-model-invocation: true
---

# To Tickets

Break a spec into **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it. The tickets are the plan (design §5): there is no separate plan document.

## 1. Find kejar-lab and read its rules

kejar-lab is the folder three levels above this skill's own folder (`<kejar-lab>/.claude/skills/to-tickets/`). Call it `KL`. Read `KL/CLAUDE.md` now: a code-repo session doesn't load it on its own.

## 2. Check the spec

Run `bun KL/ci/spec-info.ts NNN KL`.

- No `eng.md` (`hasEng` false): stop and suggest `/to-eng NNN` first. Slices are cut from its decisions.
- Not `approved` yet: you may draft and agree the tickets, but they can only be published once the product lead has approved the spec. Say so up front.

## 3. Gather context

Read `prd.md` (the numbered user stories), `eng.md` (decisions, test seams, API contract), the prototype's states (`<section data-state>` in `prototype/index.html`, read as `KL/.claude/skills/prototype/READING.md` says), `KL/content/CONTEXT.md` and the ADRs in the area. Explore the code repos in the spec's `repos` (ask the developer to `/add-dir` any that are missing).

Look for opportunities to prefactor: "make the change easy, then make the easy change". A prefactor is its own first ticket.

## 4. Draft vertical slices

<vertical-slice-rules>

- Each slice cuts a narrow but COMPLETE path through every layer (schema, API, UI, tests): vertical, NOT a horizontal slice of one layer
- A completed slice is demoable or verifiable on its own, against named user stories
- Each slice is sized to fit in a single fresh context window
- Any prefactoring should be done first

</vertical-slice-rules>

kejar-lab rules on top (design §5):

- **A slice that crosses repos is one ticket with one child task per repo**, not one ticket per repo. The slice is verified end to end; each repo's MR closes only its own task.
- **The API contract in `eng.md` comes first.** Front-end work can start against a mock of it, so a front-end task is not blocked by the API task of the same slice. API changes are additive only.
- **afk** means an agent can build and verify it alone. **hitl** means a person must decide, review or provide something along the way (a design call, credentials, a check with a Guru). When unsure, hitl.

Give each ticket its **blocking edges**: the other tickets that must complete before it can start. A ticket with no blockers can start immediately.

**Wide refactors are the exception to vertical slicing.** A **wide refactor** is one mechanical change (rename a column, retype a shared symbol) whose **blast radius** fans across the whole codebase, so no vertical slice can land green. Sequence it as **expand–contract**: first expand (add the new form beside the old so nothing breaks); then migrate the call sites in batches sized by blast radius, each its own ticket blocked by the expand; finally contract (delete the old form) in a ticket blocked by every batch.

## 5. Quiz the developer

Present the breakdown as a numbered list. For each ticket: **title**, **type** (afk/hitl), **repos**, **blocked by**, **what it delivers** (with story numbers). Ask:

- Does the granularity feel right? (too coarse / too fine)
- Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?
- Should any tickets be merged or split further?

Iterate until the developer approves the breakdown.

## 6. Write the drafts and check them

Write one file per ticket in `KL/.tickets/NNN/`, named `NN-slug.md` and numbered from `01` in dependency order, using [TICKET-TEMPLATE.md](./TICKET-TEMPLATE.md). The folder is git-ignored: drafts are a staging area, not content.

Run `bun KL/ci/publish-tickets.ts KL/.tickets/NNN KL`. This dry run checks every draft and the set (repos within the spec, known blockers, no circles) and prints what would be created. Fix what it reports.

## 7. Publish

1. Ask before publishing: it creates issues the whole team sees.
2. Publishing needs `GITLAB_TOKEN`: a personal access token with the `api` scope. If it isn't set, tell the developer how to create one (GitLab → avatar → Edit profile → Access tokens) and to start the session with it in the environment. Never ask them to paste it into the chat.
3. Run `bun KL/ci/publish-tickets.ts KL/.tickets/NNN KL --publish`. It creates the issues blockers first, so each *Blocked by* names a real issue number, adds child tasks under cross-repo issues, and records every number in its draft. If it stops halfway, run it again: it continues without duplicates.
4. Give the developer the issue links. Next step: `/implement <issue>` for one ticket, or `/implement-spec NNN` for all of them.

Do NOT close or edit existing issues. To change a published ticket, edit it in GitLab.
