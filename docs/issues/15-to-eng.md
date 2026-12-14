# 15 — `/to-eng`: write `eng.md` from the code

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

A developer working in a code repo with `--add-dir ../kejar-lab` runs `/to-eng NNN` and gets `content/specs/NNN-slug/eng.md` in English: Implementation Decisions · Testing Decisions · API contract (design §3.1). The skill explores the real code repo(s) named in the spec's `repos:` and proposes test seams for the developer to confirm.

Based on Pocock's `to-spec` (the implementation half).

## Acceptance criteria

- [ ] Refuses (with a plain message) when the spec's `prd.md` is not at least `in-review`
- [ ] Reads `prd.md`, `CONTEXT.md` and the ADRs in the area; uses glossary terms; respects ADRs
- [ ] Proposes test seams with a one-line note on what each catches, and waits for confirmation
- [ ] Writes an API contract section whenever the spec's `repos` include `api` and another repo (design §5, cross-repo rule 1)
- [ ] No file paths or code snippets, except decision-rich snippets from a prototype
- [ ] Reminds the developer that `eng.md` needs tech approval (approval-gate)

## Blocked by

- #12
