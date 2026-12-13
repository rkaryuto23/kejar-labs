# 08 — Amendment check

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

An `amendment-check` CI job, plus an `approval-gate` rule, for changes to a spec that is already `approved` or later (design §4.1). When an MR changes `prd.md` or anything in `prototype/` of such a spec:

1. The MR gets the `amendment` label automatically.
2. The pipeline fails unless the MR description contains an **Affected issues** section listing at least one kejar-lab issue reference, or the explicit line `Affected issues: none`.
3. `approval-gate` requires `product_lead` approval.

Changes only to `eng.md` are not amendments.

## Acceptance criteria

- [ ] Changing `prd.md` or `prototype/` of an `approved`+ spec adds the `amendment` label
- [ ] Missing Affected issues section fails with an example of the expected format
- [ ] Listed references are checked to exist in the kejar-lab project; unknown ones fail
- [ ] Product lead approval is required; author approval ignored
- [ ] Changes to a `draft` or `in-review` spec are not treated as amendments
- [ ] Unit tests cover detection, description parsing and the `eng.md`-only case
- [ ] Proven on GitLab with an amendment MR against an approved test spec

## Blocked by

- #06
