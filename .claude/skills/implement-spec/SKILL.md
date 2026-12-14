---
name: implement-spec
description: "Build all of a kejar-lab spec's tickets on one integration branch per repo, working the frontier of unblocked tickets with a fresh subagent per ticket. Run from a code-repo session with kejar-lab and the spec's other repos added. Usage: /implement-spec NNN"
disable-model-invocation: true
---

The goal: every ticket of spec NNN built on one **integration branch** in each repo the spec touches, each repo's merge request closing exactly that repo's work.

The tickets are not a list of steps. They are a **task graph** with blocking edges, so there is always a **frontier** of tickets ready to be grabbed.

## 1. Find kejar-lab and read its rules

kejar-lab is the folder three levels above this skill's own folder (`<kejar-lab>/.claude/skills/implement-spec/`). Call it `KL`. Read `KL/CLAUDE.md` now: a code-repo session doesn't load it on its own.

## 2. Read the graph

Run `bun KL/ci/spec-tickets.ts NNN KL`. It needs `GITLAB_TOKEN` (`read_api` is enough). If it isn't set, tell the developer how to create one (GitLab → avatar → Edit profile → Access tokens) and to start the session with it in the environment; never ask them to paste it into the chat.

It prints each ticket with its `state` (`closed`, `ready`, `waiting` on `waitingOn`), the `frontier`, and `problems`. Stop and tell the developer if:

- `problems` isn't empty, the spec isn't `approved` or later, or it has no `eng.md`;
- a repo in `spec.repos` isn't in this session (ask them to `/add-dir ../<repo>`).

List the hitl tickets and agree with the developer how each one's human step will happen. Read `prd.md`, `eng.md`, the prototype (as `KL/.claude/skills/prototype/READING.md` says), `KL/content/CONTEXT.md` and the ADRs in the area yourself, once, so you can brief.

## 3. (Optional) Explore

If the tickets need exploring (the code areas they touch, external docs), start one **exploration subagent** first. It saves its notes as Markdown in a folder outside the repos, which every later subagent can read.

## 4. Create the integration branches

In every repo of `spec.repos`, branch from the latest default branch: `spec/NNN-slug` (the spec's folder name). Same name everywhere.

## 5. Work the frontier

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window. Talk to them sparsely, through **context pointers**: the ticket number, `KL/<spec.folder>/`, the exploration notes, earlier commits. Don't paste what they can read.

For each ticket on the frontier, start one **implementer subagent per repo part** (one for a single-repo ticket, one per child task for a cross-repo one), in the background, each in its own worktree on its own branch off that repo's integration branch. Each implementer:

- confirms its worktree is based on the integration branch, and resets onto it if not;
- runs `bun KL/ci/ticket-info.ts <ticket> --repo <repo> KL` and reads what it points to;
- calls the Skill tool with "tdd" to build its part at the seams `eng.md` agreed;
- commits, ending the message with the `closes.ref` line ticket-info gives;
- merges the integration branch tip into its branch before reporting done.

A front-end part of a cross-repo ticket doesn't wait for the API part: it builds against a mock of `eng.md`'s API contract (design §5, rule 1).

When an implementer finishes, merge its branch into the integration branch with a **merger subagent**. A ticket is **done** once all its parts are merged. Then run `bun KL/ci/spec-tickets.ts NNN KL --done <done tickets, comma-separated>` and start implementers for any ticket that joined the frontier. Stop at hitl steps and bring the developer in.

## 6. Review

When `remaining` is 0, call the Skill tool with "code-review" on each integration branch if this session has it (otherwise review each diff against the tickets and `eng.md`). Fix everything it raises in one fresh implementer subagent per repo.

## 7. Hand over

1. For each repo, run `bun KL/ci/spec-tickets.ts NNN KL --done <all done tickets> --repo <repo>`. Its `closes` lines are what that repo's merge request closes: each cross-repo ticket's task for this repo, and each single-repo ticket itself.
2. Ask before pushing. Each repo gets one MR from its integration branch, with a description that says what the spec delivers, lists the tickets, and ends with the `closes` lines.
3. Remind the developer: the `api` MR merges first, and API changes stay additive (design §5, rule 2).
4. Never close a cross-repo slice issue: after every repo's MR is merged, someone checks its acceptance criteria end to end and closes it then (design §5, rule 3).
5. Clean up the implementer worktrees.
