---
name: implement
description: "Build one kejar-lab ticket in this code repo, test-first, and commit it with the reference that closes its task (cross-repo) or issue (single-repo). Run from a code-repo session with kejar-lab added (claude --add-dir ../kejar-lab). Usage: /implement <issue number or URL>"
disable-model-invocation: true
---

Build one **ticket** (a slice issue that `/to-tickets` published in the kejar-lab GitLab project) in the code repo this session runs in.

## 1. Find kejar-lab and read its rules

kejar-lab is the folder three levels above this skill's own folder (`<kejar-lab>/.claude/skills/implement/`). Call it `KL`. Read `KL/CLAUDE.md` now: a code-repo session doesn't load it on its own.

## 2. Fetch the ticket

1. Work out which repo this is: the code repo's folder name, or the last part of its `origin` remote (`matrikulasi`, `api`, …), as the spec's `repos` name it. If it isn't one of them, ask.
2. Run `bun KL/ci/ticket-info.ts <ticket> --repo <repo> KL`. It needs `GITLAB_TOKEN` (a personal access token; `read_api` is enough to read). If it isn't set, tell the developer how to create one (GitLab → avatar → Edit profile → Access tokens) and to start the session with it in the environment. Never ask them to paste it into the chat.
3. State the ticket's number and title. Then go through `warnings` with the developer before writing code:
   - **Open blockers:** the ticket isn't ready. Stop unless the developer says to go on (for example, a front-end task working against the API contract's mock).
   - **Already closed**, or this repo's task is closed: ask whether there is anything left to do.
   - **Spec not approved, or no `eng.md`:** stop. Tickets come from an approved spec.
   - **hitl:** find out now what a person must decide or provide, and stop at that point when you reach it.
   - **No closing reference** (`closes` is null): this repo isn't part of the ticket, or its task is missing. Stop and say so.

## 3. Read what the ticket points to

The ticket's description (`description`), its `prd.md` and `eng.md` in `KL/<spec.folder>/`, the prototype (`prototype/index.html`) if `spec.hasPrototype`, read as `KL/.claude/skills/prototype/READING.md` says (its HTML is the approved UI: same states, same copy, same Pixels components), `KL/content/CONTEXT.md`, and the ADRs in `KL/content/adr/` that touch this area. For a cross-repo ticket, this repo's part is its child task's text; the other repos' tasks are someone else's MR. Follow `eng.md`'s API contract exactly; if it is wrong or missing something, stop: a contract change is an `eng.md` change in kejar-lab, not a quiet fix here.

## 4. Build it

1. If the current branch is the repo's default branch, create one first: `<spec number>-<ticket number>-<slug>`, e.g. `007-11-guru-shows-qr`. Otherwise stay on the current branch.
2. Call the Skill tool with "tdd" to build the ticket at the seams `eng.md`'s *Testing decisions* agreed.
3. Run the type check and single test files often, and the full suite once at the end.
4. Check every acceptance criterion this repo can meet. Criteria that need the other repos are verified end to end later, not here.

## 5. Commit

Commit to the current branch. End the message with the `closes.ref` line from step 2, exactly as given (e.g. `Closes idsdeveloper/kejar/labs#13`):

- a **cross-repo** ticket: it closes this repo's **child task**, never the slice issue;
- a **single-repo** ticket: it closes the issue itself.

Never close a cross-repo slice issue yourself, by reference, by API or by suggestion. It closes only after its acceptance criteria are checked end to end (design §5, rule 3).

## 6. Review

Call the Skill tool with "code-review" if this session has it; otherwise review the diff yourself against the ticket's acceptance criteria and `eng.md`. Commit any fixes on top.

## 7. Hand over

Ask before pushing. When opening the merge request, put the same `Closes …` line in its description, and say what the ticket delivers and how it was tested. Remind the developer:

- In a cross-repo ticket, the `api` MR merges first, and API changes stay additive (design §5, rule 2).
- The reference closes the task or issue when the MR merges into the default branch.
