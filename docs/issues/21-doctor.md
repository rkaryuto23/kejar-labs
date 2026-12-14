# 21 — `bun run doctor`: check a computer's setup

**Type:** AFK · **Labels:** `afk`

## What to build

The riskiest part of the Phase 2 sign-off (#18) is setup, before any skill runs: a product person without git's name and email, a GitLab token, or project membership gets stuck at the last step, the push. `bun run doctor` checks each "Getting set up" step in `CONTRIBUTING.md` and says, in plain words, how to fix what isn't done.

## Acceptance criteria

- [x] Checks, in the setup guide's order: Bun ≥ 1.4; git ≥ 2.10 (push options); git name and email; a kejar-lab clone, in a folder named `kejar-lab`; `origin` is the GitLab project; push access; dependencies installed; Claude Code installed; the saved GitLab username
- [x] Push access is checked with a dry-run push that sends nothing and never waits for a password prompt; a refused login points to the token step; no network is a note, not a failure; `--offline` skips it
- [x] `--dev` adds what code-repo sessions need: kejar-lab's `CLAUDE.md` loading, and whether `GITLAB_TOKEN` is set (never printing it)
- [x] Each problem is ✗ (must fix) or ! (note), with its fix; exit 1 if anything is ✗
- [x] CONTRIBUTING, the sign-off runbook and `/to-spec`'s refused-push advice point to it

## Status

Built (2026-12-14): `ci/lib/doctor.ts` (the checks, over a `Probe` so tests can fake a computer), `ci/doctor.ts`, `"doctor"` in `package.json`; 9 tests. Not a CI job: it checks a person's computer.

Tried for real: in this repo it reports ready, with notes for the folder name and the GitHub remote. In a clone pointing at `https://gitlab.com/idsdeveloper/kejar/labs.git` with no login, it reports "origin refused your login" with the token fix, without hanging on a prompt.

## Blocked by

None.
