---
name: to-eng
description: "Write a kejar-lab spec's eng.md from the real code: implementation decisions, testing decisions and the API contract, in English. Run from a code-repo session with kejar-lab added (claude --add-dir ../kejar-lab). Usage: /to-eng NNN"
disable-model-invocation: true
---

This skill writes `content/specs/NNN-slug/eng.md` in kejar-lab: how a spec will be built. It is the implementation half of the spec; `prd.md` (product, Indonesian) is the other half and is not yours to change.

Synthesize from the conversation (often a `/grill-with-docs` session) and from the code. Don't interview the developer, except to confirm the test seams in step 4 and to ask for anything step 3 can't find.

## 1. Find kejar-lab and read its rules

kejar-lab is the folder three levels above this skill's own folder (this skill lives in `<kejar-lab>/.claude/skills/to-eng/`). Call it `KL` below.

Read `KL/CLAUDE.md` now. A session started in a code repo doesn't load it on its own, and its rules (language, glossary, merge requests) apply to everything you write in kejar-lab.

## 2. Check the spec

Run `bun KL/ci/spec-info.ts NNN KL`. It prints the spec's folder, status, repos and whether `eng.md` exists.

- If it fails, or `problems` isn't empty, tell the developer what it says and stop.
- If `status` is `draft`, stop: "Spec NNN is still a draft, so product may still change it. `eng.md` starts once it is `in-review`." Don't offer to change the status.
- If `hasEng` is true, you're revising: keep what still holds, and say what you changed.

## 3. Read the spec and the code

1. Read `prd.md`, the prototype (`prototype/index.html`, read as `KL/.claude/skills/prototype/READING.md` says: each `<section data-state>` is a screen the stories need), `KL/content/CONTEXT.md` and the ADRs in `KL/content/adr/` that touch this area.
2. Explore every repo in the spec's `repos`. The current folder is one of them; the others must be added to the session. If one is missing, ask the developer to run `/add-dir ../<repo>` (or restart with `--add-dir`), rather than guessing how it works.
3. Use glossary terms everywhere, in Indonesian, even in English sentences (**Siswa**, not "student"). Respect the ADRs; if the design needs to break one, say so: that is a new ADR (call the Skill tool with "domain-modeling"), not a quiet exception.

## 4. Agree the test seams

Sketch the seams where this feature will be tested: the public boundaries where behaviour is observed without reaching inside. Prefer existing seams to new ones, and the highest seam possible; the ideal number is one per repo. Give each a one-line note on what it catches and what it misses.

Ask the developer to confirm or change them. Don't write `eng.md` until they have.

## 5. Write eng.md

Write `KL/content/specs/NNN-slug/eng.md` from [ENG-TEMPLATE.md](./ENG-TEMPLATE.md), in English.

- **API contract:** required whenever `repos` includes `api` and another repo (design §5, rule 1). Front-end work starts against it with a mock, so it must be complete: every endpoint the stories need, request and response fields, errors. API changes are additive only.
- No file paths or code snippets: they go stale. Exceptions: the API contract, and a decision-rich snippet from the prototype (a state list, a type shape), marked as such.
- Every user story in `prd.md` should be traceable to a decision. If a story can't be built as written, don't change `prd.md`: tell the developer to raise it with the spec's owner (`owner` from step 2).

## 6. Check, branch, MR

All in kejar-lab, never in the code repo:

1. `cd KL && bun run check`, and fix what it reports.
2. Branch from the latest `main`: `git -C KL fetch origin main`, then `git -C KL switch -c eng/NNN-slug origin/main` (or stay on the spec's branch if the developer is already on it).
3. `git -C KL add content/` and `git -C KL commit -m "Spec NNN: eng.md"`.
4. Ask before pushing. Then: `git -C KL push -u origin HEAD -o merge_request.create -o merge_request.target=main -o "merge_request.title=Spec NNN: eng.md"`.
5. Tell the developer: `eng.md` needs approval from someone in the `tech` group other than the author (approval-gate). An `eng.md`-only change is a normal tech change, even on an approved spec, not an amendment. A new ADR or `CONTEXT.md` term also needs a product approval. Next step: `/to-tickets NNN`.
