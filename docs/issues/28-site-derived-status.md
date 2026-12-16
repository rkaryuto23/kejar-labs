# 28 — Derived `in-development` status

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

`in-development` is never written (design §3.2): a spec is in development when any of its `spec::NNN` issues is open and assigned, or has a linked MR. The site shows the further-along of the stored and the derived status (§4) everywhere status appears: list, board column, spec page header, filters. Where it differs from `prd.md`, a tooltip says why ("3 tiket sedang dikerjakan").

## Acceptance criteria

- [ ] Derivation lives in one function with the rule from design §3.2, unit-tested on its own
- [ ] Shown status is the further-along of stored and derived, in lifecycle order (`approved < in-development < staging`)
- [ ] The board gets an `in-development` column; filters treat it as a stage
- [ ] Without GitLab data, the stored status is shown and nothing claims to be derived
- [ ] Tests: open+assigned, open with MR, open unassigned (not derived), stored `staging` with open issues (stays `staging`)

## Blocked by

- #27
