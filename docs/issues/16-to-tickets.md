# 16 — `/to-tickets`: slices as GitLab issues

**Type:** AFK · **Labels:** `phase::2`, `afk`

## What to build

From an approved spec and its `eng.md`, `/to-tickets` proposes vertical slices, agrees them with the developer, then creates them as issues in the kejar-lab GitLab project (design §5): labels `spec::NNN`, `repo::<repo>`, `afk`/`hitl`; a *Parent* link to `prd.md`; *Blocked by*; and one child task per repo when a slice crosses repos.

Based on Pocock's `to-tickets`. Until the GitLab project is set up (#01), the skill can write the same tickets as local files for review (`--dry-run`).

## Acceptance criteria

- [ ] Proposes the breakdown as a numbered list (title, blocked by, what it delivers) and waits for approval
- [ ] Creates issues in dependency order through the GitLab API, so *Blocked by* can name real issue numbers
- [ ] Cross-repo slices get one child task per repo; single-repo slices get none
- [ ] `--dry-run` writes one Markdown file per ticket and calls no API
- [ ] Proven on GitLab: a test spec's tickets appear with the right labels and links

## Blocked by

- #12
- #01 (for the GitLab proof only)
