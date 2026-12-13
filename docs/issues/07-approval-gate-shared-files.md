# 07 — Approval gate: shared files

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

Add a rule to `approval-gate` for files both teams depend on: changes to `content/CONTEXT.md`, `content/adr/`, `.claude/skills/` or `.gitlab/` need **one approval from the `product` group and one from the `tech` group** (neither the author).

## Acceptance criteria

- [ ] An MR touching any shared path fails until it has one `product` and one `tech` approval from people other than the author
- [ ] One person who is in both groups cannot satisfy both requirements alone
- [ ] Changing `.gitlab/approvers.yml` itself is covered by this rule
- [ ] Unit tests cover each shared path and the both-groups edge case
- [ ] Proven on GitLab with a `CONTEXT.md` change

## Blocked by

- #05
