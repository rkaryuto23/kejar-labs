# Contributing to kejar-lab

Every change reaches `main` through a merge request (MR), and the MR can only merge when its pipeline passes. What the checks do is in the [README](README.md#ci-jobs).

## Getting set up

Once per computer. You need [git](https://git-scm.com/downloads), [Claude Code](https://code.claude.com/docs/en/setup) and [Bun](https://bun.sh) (the checks run with it), and to be a member of the [kejar-lab GitLab project](https://gitlab.com/idsdeveloper/kejar/labs) (ask the tech lead to add you as Developer or above).

1. Install Bun. macOS or Linux: `curl -fsSL https://bun.sh/install | bash`. Windows (PowerShell): `powershell -c "irm bun.sh/install.ps1 | iex"`.
2. Tell git who you are, if you never have (your commits carry this):

   ```sh
   git config --global user.name "Your Name"
   git config --global user.email "you@kejar.id"
   ```

3. Create a GitLab token for git: GitLab → your avatar → **Edit profile** → **Access tokens** → **Add new token**, with the scopes `read_repository` and `write_repository`. Copy it somewhere safe. When git asks for a password (the first clone or push), paste this token, not your GitLab password; git remembers it after that. Never paste it into a Claude chat.
4. Get kejar-lab, into a folder named `kejar-lab` so code-repo sessions can find it at `../kejar-lab`:

   ```sh
   git clone https://gitlab.com/idsdeveloper/kejar/labs.git kejar-lab
   cd kejar-lab
   bun run pixels  # once: downloads and packs the site's design system (a minute the first time)
   bun install
   bun run doctor  # checks every step above; fix what it marks ✗
   ```

5. Start Claude Code there (`claude`). The skills in `.claude/skills/` load by themselves: type `/` to see them.

### Product: your first spec

All in one Claude Code session in the `kejar-lab` folder. Write to Claude in Indonesian or English, whichever you like; ask it to explain anything.

1. **`/grill-with-docs`**: describe the feature in a few sentences. Claude asks questions one at a time until the plan is clear, and adds new terms to the glossary as you agree them.
2. **`/to-spec`**: Claude writes `content/specs/NNN-slug/prd.md` from the conversation (the next free number, `status: draft`) and shows it to you. The first time, it asks for your GitLab username. Read it and ask for changes.
3. **`/prototype`**: Claude builds the screens as one HTML page in the spec folder, with buttons to switch between states (empty, full, error, …). Open the file in your browser (double-click it), click through every state, and tell Claude what to change.
4. **Open the merge request**: Claude asks before pushing; say yes. GitLab answers with the MR link. The `approval-gate` check stays red until the right people approve: that is expected (see "CI jobs" in the README for who).

If a push is refused with "Authentication failed" or "403", the token from step 3 of setup is missing, expired or lacks `write_repository`, or you aren't a project member yet. `bun run doctor` checks this without pushing anything.

### Developers

Keep kejar-lab next to your code repos (`../kejar-lab`), and start Claude Code in the code repo with kejar-lab added:

```sh
claude --add-dir ../kejar-lab            # plus --add-dir ../api etc. for cross-repo work
```

The kejar-lab skills (`/to-eng`, `/to-tickets`, …) load from the added folder. Its `CLAUDE.md` does **not** load by default, so turn that on once, in `~/.claude/settings.json`:

```json
{ "env": { "CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD": "1" } }
```

Run `bun run doctor --dev` in kejar-lab to check this and the token below. The kejar-lab skills read `CLAUDE.md` themselves anyway; the setting makes its rules apply to the rest of the session too.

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
