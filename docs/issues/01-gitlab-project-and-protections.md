# 01 — GitLab project and protections

**Type:** HITL (needs GitLab group Owner) · **Labels:** `phase::1`, `hitl`

## What to build

Create the kejar-lab project in `gitlab.com/idsdeveloper/kejar` and configure it so that nothing can reach `main` without a merge request and a passing pipeline. Give both teams the role they need, and provide CI with a token that can read merge request approvals.

## Acceptance criteria

- [ ] Project `idsdeveloper/kejar/kejar-lab` exists, private
- [ ] Product team and tech team members are **Maintainers**; anyone else is Developer or lower
- [ ] `main` is protected: direct push not allowed for anyone; merge allowed for Maintainers
- [ ] "Pipelines must succeed" is enabled for merge requests
- [ ] A project access token with `read_api` scope is stored as a **masked, protected** CI/CD variable (name agreed with tech, e.g. `GITLAB_API_TOKEN`)
- [ ] Labels `phase::1`, `afk`, `hitl`, `amendment` exist
- [ ] Usernames for the approver groups are collected for `.gitlab/approvers.yml`: product lead, tech team, release (tech & product manager)

## Blocked by

None — can start immediately.
