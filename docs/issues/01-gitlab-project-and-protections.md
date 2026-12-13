# 01 — GitLab project and protections

**Type:** HITL (needs GitLab group Owner) · **Labels:** `phase::1`, `hitl`

## What to build

Create the kejar-lab project in `gitlab.com/idsdeveloper/kejar` and configure it so that nothing can reach `main` without a merge request and a passing pipeline. Give both teams the role they need, and provide CI with tokens to read merge request approvals and to label MRs and comment on issues.

## Acceptance criteria

- [ ] Project `idsdeveloper/kejar/kejar-lab` exists, private
- [ ] Product team and tech team members are **Maintainers**; anyone else is Developer or lower
- [ ] `main` is protected: direct push not allowed for anyone; merge allowed for Maintainers
- [ ] "Pipelines must succeed" is enabled for merge requests
- [ ] Two project access tokens stored as **masked, not protected** CI/CD variables:
  - `GITLAB_API_TOKEN`, scope `read_api`, role Reporter: `approval-gate` reads MR approvals
  - `GITLAB_WRITE_TOKEN`, scope `api`, role Reporter: `amendment-check` sets the `amendment` label (#08) and #09 comments on issues

  Not protected because GitLab passes protected variables only to pipelines on protected branches, and MR pipelines run on the unprotected source branch; the jobs would never see them. The cost: any project member who can push a branch can read these tokens by editing `.gitlab-ci.yml` (see the open risk in #07). Keep the role at Reporter and set an expiry.
- [ ] Labels `phase::1`, `afk`, `hitl`, `amendment` exist
- [ ] Usernames for the approver groups are collected for `.gitlab/approvers.yml`: product lead, tech team, release (tech & product manager)

## Blocked by

None — can start immediately.
