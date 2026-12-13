# 11 — Phase 1 sign-off dry run

**Type:** HITL (needs product lead, a tech member and the tech & product manager) · **Labels:** `phase::1`, `hitl`

## What to build

A CONTRIBUTING guide for both teams, then a full walk-through of a throwaway spec through every gate on real MRs, done with the people who will approve in practice. This is Phase 1's "done when" (design §12).

## Acceptance criteria

- [ ] CONTRIBUTING (Indonesian for product steps, English for dev steps) covers: creating a spec branch and MR, what each CI job checks, who must approve what, how to re-run the gate (per #10)
- [ ] Throwaway spec `999-dry-run` walked through on real MRs:
  - [ ] invalid frontmatter blocked, then fixed
  - [ ] `draft → in-review → approved`, blocked until the product lead approves
  - [ ] `eng.md` added, blocked until tech approves
  - [ ] amendment to `prd.md`, labelled, blocked without Affected issues, notification posted after merge
  - [ ] `approved → staging`, blocked until the release approver approves
  - [ ] duplicate spec number blocked
- [ ] Everything that felt wrong to the participants is recorded as follow-up issues
- [ ] Throwaway spec removed afterwards (via an MR approved under the normal rules)

## Blocked by

- #04
- #06
- #07
- #09
- #10
