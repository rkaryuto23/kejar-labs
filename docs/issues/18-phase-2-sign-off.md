# 18 — Phase 2 sign-off: a product person runs the skills unaided

**Type:** HITL (needs a product team member) · **Labels:** `phase::2`, `hitl`

## What to build

The Phase 2 "done when" from design §12: a product person, on their own machine with Claude Code, runs `/grill-with-docs` → `/to-spec` → `/prototype` for a small real feature, without help, and opens the MR.

## Acceptance criteria

- [ ] Session notes: where they got stuck, what they asked Claude to explain
- [ ] The resulting MR passes `frontmatter-check`, `spec-id-unique`, `skills-check` and `prototype-check`
- [ ] Each confusing step is fixed in the skill text or in CONTRIBUTING

## Status

Prepared (2026-12-14), waiting on a product person and on the GitLab project (#01):

- `docs/signoff/phase-2.md`: the runbook (before, during, after) and the notes sheet the first criterion asks for.
- Gaps fixed before anyone hits them, from reading the path as a newcomer: `CONTRIBUTING.md` now covers project membership, git's name and email, and a GitLab token for git (an HTTPS push to the private project wants a token, not the GitLab password), and walks through a first spec step by step. `/to-spec` and `/prototype` now say what to do when a push is refused for login, rather than trying other ways to sign in.

The session itself can't be done by an agent: that is the point of the test.

## Blocked by

- #13
- #14
- #01 (the MR and its CI jobs need the GitLab project)
