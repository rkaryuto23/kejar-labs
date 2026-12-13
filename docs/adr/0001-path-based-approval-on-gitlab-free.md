# 0001 — Path-based approval enforced by CI on GitLab Free

- Status: accepted (2026-12-12), revisit after the pilot retro
- Deciders: product lead, tech team

## Context

kejar-lab mixes product-owned files (`prd.md`, `prototype/`) and tech-owned files (`eng.md`) in one repo, and both teams must be able to merge. Product decisions need product-lead approval; technical decisions need tech approval; release-stage changes need the tech & product manager.

GitLab Premium solves this with `CODEOWNERS` + required approval rules. Kejar is on **GitLab Free**, where MR approvals exist but cannot be required, and `CODEOWNERS` is not enforced.

## Decision

- Protect `main` (no direct push), enable **"Pipelines must succeed"**, make both teams Maintainers.
- A CI job `approval-gate` maps the MR's changed paths (and status transitions in `prd.md` frontmatter) to required approver groups defined in `.gitlab/approvers.yml`, reads the MR's approvals from the GitLab API, and **fails** unless each required group has approved. The MR author's approval does not count.
- Dev-owned decisions live in a separate `eng.md` so that ownership is expressible by path.

## Alternatives considered

- **Restrict merging to the product team:** product would be merging technical decisions it cannot evaluate.
- **Convention only:** invisible failures; no enforcement.
- **Upgrade to Premium:** cost not justified for this alone.
- **Implementation decisions inside `prd.md` (Pocock default):** every dev edit after approval would count as a product amendment.

## Consequences

- The pipeline must re-run when approvals change (an approval does not trigger a pipeline by itself); reviewers re-run the `approval-gate` job or the MR is set to re-run on approval via a webhook.
- A group with a single member cannot push its own change through alone.
- `approval-gate` needs a project access token with `read_api`; `amendment-check` and the amendment notification need one with `api`. Both are CI/CD variables that are masked but not protected, so MR pipelines can use them (issue 01).
