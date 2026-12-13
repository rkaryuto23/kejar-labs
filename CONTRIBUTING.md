# Contributing to kejar-lab

Every change reaches `main` through a merge request (MR), and the MR can only merge when its pipeline passes. What the checks do is in the [README](README.md#ci-jobs).

## After approving an MR, re-run the approval check

GitLab doesn't run the pipeline again when someone approves, so `approval-gate` stays red until it is re-run:

> **After approving or revoking, open the MR's Pipelines tab and click Run pipeline.**
> **Or open the failed `approval-gate` job in the latest pipeline and click Retry.**

The same applies after editing an MR's description to add its Affected issues section: re-run, and `amendment-check` reads the new description.

Two things to know:

- **Revoking an approval doesn't turn a green pipeline red by itself.** If you revoke, re-run the pipeline, so the MR can't merge on your old approval.
- **Pushing new commits starts a new pipeline,** which checks approvals again; nothing to do by hand.

This is the decision for the pilot ([issue 10](docs/issues/10-rerun-gate-on-approval.md), option A). If re-running by hand is a nuisance, the retro can switch to a webhook that re-runs the pipeline on every approval (option B).
