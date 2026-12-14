# Contributing to kejar-lab

Every change reaches `main` through a merge request (MR), and the MR can only merge when its pipeline passes. What the checks do is in the [README](README.md#ci-jobs).

## Getting set up

Once per computer. You need [git](https://git-scm.com/downloads), [Claude Code](https://code.claude.com/docs/en/setup) and [Bun](https://bun.sh) (the checks run with it).

1. Install Bun. macOS or Linux: `curl -fsSL https://bun.sh/install | bash`. Windows (PowerShell): `powershell -c "irm bun.sh/install.ps1 | iex"`.
2. Get kejar-lab, into a folder named `kejar-lab` so code-repo sessions can find it at `../kejar-lab`:

   ```sh
   git clone https://gitlab.com/idsdeveloper/kejar/labs.git kejar-lab
   cd kejar-lab
   bun run check   # should end without errors
   ```

3. Start Claude Code there (`claude`). The skills in `.claude/skills/` load by themselves: type `/` to see them.

Writing a spec: talk the feature through with `/grill-with-docs`, then run `/to-spec`. Claude writes the file, checks it, and opens the MR for you.

### Developers

Keep kejar-lab next to your code repos (`../kejar-lab`), and start Claude Code in the code repo with kejar-lab added:

```sh
claude --add-dir ../kejar-lab            # plus --add-dir ../api etc. for cross-repo work
```

The kejar-lab skills (`/to-eng`, `/to-tickets`, …) load from the added folder. Its `CLAUDE.md` does **not** load by default, so turn that on once, in `~/.claude/settings.json`:

```json
{ "env": { "CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD": "1" } }
```

The kejar-lab skills read `CLAUDE.md` themselves anyway; the setting makes its rules apply to the rest of the session too.

`/to-tickets`, `/implement` and `/implement-spec` talk to the kejar-lab GitLab project with your own personal access token, in `GITLAB_TOKEN` (GitLab → avatar → Edit profile → Access tokens). `read_api` is enough to implement; publishing tickets needs `api`. Export it in the shell you start Claude Code from; never paste it into the chat.

## After approving an MR, re-run the approval check

GitLab doesn't run the pipeline again when someone approves, so `approval-gate` stays red until it is re-run:

> **After approving or revoking, open the MR's Pipelines tab and click Run pipeline.**
> **Or open the failed `approval-gate` job in the latest pipeline and click Retry.**

The same applies after editing an MR's description to add its Affected issues section: re-run, and `amendment-check` reads the new description.

Two things to know:

- **Revoking an approval doesn't turn a green pipeline red by itself.** If you revoke, re-run the pipeline, so the MR can't merge on your old approval.
- **Pushing new commits starts a new pipeline,** which checks approvals again; nothing to do by hand.

This is the decision for the pilot ([issue 10](docs/issues/10-rerun-gate-on-approval.md), option A). If re-running by hand is a nuisance, the retro can switch to a webhook that re-runs the pipeline on every approval (option B).
