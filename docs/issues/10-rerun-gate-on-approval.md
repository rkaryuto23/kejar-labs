# 10 — Re-run the gate when approvals change

**Type:** HITL (decision needed) · **Labels:** `phase::1`, `hitl`

## What to build

GitLab does not start a pipeline when someone approves an MR, so `approval-gate` stays failed until it is re-run. Decide and implement how the gate is re-evaluated after an approval or revoked approval.

Options:

- **A. Manual re-run, documented:** reviewers click "Run pipeline" or retry the job after approving. No extra infrastructure.
- **B. Webhook-triggered re-run:** a project webhook on approval events calls a small handler that triggers a pipeline for the MR. Smooth, but needs somewhere to host the handler and a trigger token.

Recommendation: start with **A** for the pilot and move to **B** if reviewers find it annoying at the retro.

## Acceptance criteria

- [ ] Decision recorded (comment on this issue, and in CONTRIBUTING)
- [ ] If A: CONTRIBUTING explains in two lines how to re-run the gate; the gate's failure message says the same
- [ ] If B: approving or revoking on a test MR re-runs `approval-gate` within a minute without manual action
- [ ] Proven on GitLab with a real approval

## Blocked by

- #05
