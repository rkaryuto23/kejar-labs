# 33 — `approval-gate`: `app/` needs one tech approval

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

Changes under `app/` need one tech team member's approval, like `eng.md` (design §6). Today `approval-gate` asks for no approval on them.

## Acceptance criteria

- [ ] An MR touching `app/**` requires one approval from the `tech` group; the author's own approval does not count
- [ ] Combined with other rules as today (e.g. `app/` + `CONTEXT.md` still needs one product + one tech)
- [ ] Tests in `ci/approval-gate.test.ts`
- [ ] README "CI jobs" table updated

## Blocked by

None.
