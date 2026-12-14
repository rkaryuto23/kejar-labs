# 15 — `/to-eng`: write `eng.md` from the code

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

A developer working in a code repo with `--add-dir ../kejar-lab` runs `/to-eng NNN` and gets `content/specs/NNN-slug/eng.md` in English: Implementation Decisions · Testing Decisions · API contract (design §3.1). The skill explores the real code repo(s) named in the spec's `repos:` and proposes test seams for the developer to confirm.

Based on Pocock's `to-spec` (the implementation half).

## Acceptance criteria

- [x] Refuses (with a plain message) when the spec's `prd.md` is not at least `in-review`
- [x] Reads `prd.md`, `CONTEXT.md` and the ADRs in the area; uses glossary terms; respects ADRs
- [x] Proposes test seams with a one-line note on what each catches, and waits for confirmation
- [x] Writes an API contract section whenever the spec's `repos` include `api` and another repo (design §5, cross-repo rule 1)
- [x] No file paths or code snippets, except decision-rich snippets from a prototype
- [x] Reminds the developer that `eng.md` needs tech approval (approval-gate)

## Status

Built (2026-12-14): `.claude/skills/to-eng/` (`SKILL.md`, `ENG-TEMPLATE.md`); `ci/spec-info.ts` (one spec's status, repos and files as JSON, for this and later skills); a "Developers" section in `CONTRIBUTING.md`. 271 tests pass.

Fixes a gap found while answering "should we add llms.txt": a session started with `--add-dir ../kejar-lab` loads kejar-lab's skills but not its `CLAUDE.md` (unless `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1`). `/to-eng` finds kejar-lab from its own folder and reads `CLAUDE.md` first; CONTRIBUTING tells developers to turn the setting on.

Trial, in a throwaway layout (`kejar-lab/` next to a made-up `matrikulasi/`): from the code repo, the skill's path rule found kejar-lab, `spec-info` reported the spec as `draft` (the skill stops there), and after moving it to `in-review` an `eng.md` with an API contract passed every check, with approval-gate asking for `tech`. Not tried yet: a developer running `/to-eng` against a real code repo.

## Blocked by

- #12
