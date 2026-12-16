# kejar-lab

Kejar's internal home for specs: what we build and why. It replaces Notion. Product and tech write here, and approvals happen in merge requests. The full design is in [`docs/design.md`](docs/design.md).

## Layout

```
content/                 ← what the team writes; the site renders it
├── CONTEXT.md           ← shared glossary, grows as specs need it
├── adr/                 ← hard-to-reverse decisions
└── specs/
    └── NNN-slug/        ← one spec = one feature, e.g. 001-pemilihan-siswa-jadwal
        ├── prd.md       ← product, Indonesian; starts with the frontmatter below
        ├── eng.md       ← dev, English
        └── prototype/   ← standalone HTML prototype
app/                     ← the site: Next.js static export with Pixels (see app/README.md)
docs/                    ← about kejar-lab itself: design, ADRs, build issues
ci/                      ← CI scripts (TypeScript, run with Bun) and their unit tests
.claude/skills/          ← workflow skills shared by everyone (see CLAUDE.md)
.gitlab/approvers.yml    ← who is in each approver group
.gitlab-ci.yml           ← the pipeline; "Pipelines must succeed" blocks merges on failure
```

## Spec frontmatter

Every `content/specs/NNN-slug/prd.md` starts with:

```yaml
---
id: 001                       # 3 digits, same as the folder's number
title: Memilih siswa untuk jadwal
initiative: penjadwalan-siswa # kebab-case
status: draft                 # draft | in-review | approved | staging | internal | public
owner: gitlab-username
repos: [matrikulasi, api]     # at least one
---
```

These six fields are the only ones allowed. `in-development` is never written: it is worked out from the spec's GitLab issues. Approvers, dates and history come from GitLab and git.

## CI jobs

| Job | Checks |
|---|---|
| `unit-tests` | type-check and `bun test` over `ci/` and the site's data layer |
| `site-build` | the site (`app/`) type-checks and builds, on MRs that touch `app/`, `content/` or `ci/lib/`, and on `main`. Skipped until the project has a Pixels deploy token (`PIXELS_GIT_USER`, `PIXELS_GIT_TOKEN`), since Pixels is private |
| `frontmatter-check` | every spec's `prd.md` follows the contract above, and each `status` change is a legal move compared with `main` (see below) |
| `skills-check` | every folder in `.claude/skills/` is a loadable skill: `SKILL.md` with a matching name and a description, and no broken links |
| `prototype-check` | each spec's `prototype/index.html` links Pixels' stylesheet, loads nothing else from the network, has `lang="id"` and a state switcher, and uses only class names Pixels (or the page's own `<style>`) defines. An unknown class fails a prototype in progress and only warns once the spec is approved ([ADR 0002](docs/adr/0002-approved-prototype-is-its-html.md)) |
| `spec-id-unique` | no two spec folders share a number, and a branch can't take a number that `main` gave to another spec after the branch started (see below) |
| `amendment-check` | MR pipelines only: an MR that amends an approved spec gets the `amendment` label and must list its Affected issues (see below) |
| `amendment-notify` | on `main` after an amendment MR merges: comments on each of its Affected issues, once |
| `approval-gate` | MR pipelines only: the MR has approvals from every group its changes require (see below) |

### On GitHub, for now

Until the repo moves to GitLab, `.github/workflows/checks.yml` runs the same checks on every pull request ([issue 20](docs/issues/20-github-checks.md)). It is temporary: it runs the PR's own `ci/`, and `approval-gate` there only reports who would have to approve.

## Working on CI scripts

Needs [Bun](https://bun.sh) 1.4+.

```sh
bun install
bun test                 # unit tests
bun run typecheck
bun run check            # run the checks against this repo (approval-gate only lists what an MR would need)
```

## The site

`app/` is the read-only website over `content/` (design §9), its own package whose data step reads specs through `ci/lib`. It needs read access to the private Pixels repo; nothing else in kejar-lab does. `bun run site:install` once, then `bun run site` runs it with made-up specs from `app/fixtures/`; `bun run site:build` exports the real `content/` to `app/out/`. Setup and layout: [`app/README.md`](app/README.md).

## Status changes

`frontmatter-check` compares each spec with its version on `main`, matching specs by number, so renaming a slug is fine:

```
(new) → draft → in-review → approved → staging → internal → public
                    ↘ draft (returned for rework)
```

- A new spec starts at `draft` or `in-review`.
- Status moves one step at a time. Skipping stages fails, and so does moving backwards, except `in-review → draft`.
- A spec that is `approved` or later on `main` can't be deleted.

Run locally, the check compares with `origin/main`, or skips this part if there is none. Use `--base <ref>` to compare with another ref.

## Spec numbers

Take the next free number from `origin/main` when you start a spec. If someone else merges a spec with the same number first, `spec-id-unique` blocks your MR and names the next free number: rename your folder and change `id` to match. Renaming a slug while keeping the number is fine.

## Approvals

GitLab Free can't require approvals, so the `approval-gate` job does it ([ADR 0001](docs/adr/0001-path-based-approval-on-gitlab-free.md)). It fails an MR until each required group has approved it. An MR that matches several rows needs every group listed:

| MR changes | Needs approval from |
|---|---|
| any `content/specs/*/eng.md` | `tech` |
| a spec's `status` → `approved` | `product_lead` |
| a spec's `status` → `staging`, `internal` or `public` | `release` |
| `prd.md` (other than `status`) or `prototype/` of a spec that is `approved` or later (an amendment) | `product_lead` |
| `draft` ↔ `in-review` | nobody |
| `content/CONTEXT.md`, `content/adr/`, `.claude/skills/`, `CLAUDE.md`, `.gitlab/` (including `approvers.yml`), `.gitlab-ci.yml`, `ci/` | one `product` and one `tech`, two different people |

Group members are listed in [`.gitlab/approvers.yml`](.gitlab/approvers.yml), and the list on `main` is the one that counts, so an MR can't add its own approvers. The author's own approval never counts, and one person can't stand in for two groups. GitLab doesn't re-run pipelines when someone approves: after approving or revoking, re-run the pipeline ([how](CONTRIBUTING.md#after-approving-an-mr-re-run-the-approval-check)).

In an MR pipeline, `frontmatter-check`, `spec-id-unique` and `approval-gate` run the copy of `ci/` on the target branch, not the MR's, so an MR can't weaken the checks that judge it. A change to `ci/` takes effect once it is merged. Known gap: the pipeline file `.gitlab-ci.yml` itself still comes from the MR (see [issue 07](docs/issues/07-approval-gate-shared-files.md)).

## Amendments

Changing the `prd.md` text or `prototype/` of a spec that is already `approved` or later is an amendment ([design §4.1](docs/design.md)). A status change alone, a slug rename or an `eng.md` change is not. `amendment-check` labels the MR `amendment` and fails unless the MR description has an Affected issues section, which the default MR template includes:

```markdown
## Affected issues
- #12
- #15
```

or, when the spec has no issues yet, the line `Affected issues: none`. Listed issues must exist in kejar-lab. The product lead must approve the MR (see Approvals). Once it merges, `amendment-notify` comments on each listed issue with the amended spec and a link to the MR, so whoever works on it (or their agent) sees the change. If that job fails, retry it: it never comments twice.
