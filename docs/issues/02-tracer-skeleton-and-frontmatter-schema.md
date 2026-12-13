# 02 — Tracer: repo skeleton + frontmatter schema check

**Type:** AFK · **Labels:** `phase::1`, `afk`

## What to build

The first end-to-end path through the repo: the agreed content layout, a working CI pipeline, and a `frontmatter-check` job that **fails a merge request whose spec `prd.md` has missing or invalid frontmatter**. This slice also sets up the CI tooling every later gate reuses: TypeScript scripts run with Bun, with unit tests run in the same pipeline.

Frontmatter contract (from design §3.2):

```yaml
id: 001            # 3-digit, must match the folder's NNN prefix
title: <string>
initiative: <kebab-case>
status: draft      # draft | in-review | approved | staging | internal | public
owner: <gitlab username>
repos: [<repo>, ...]   # non-empty
```

`in-development` is never a valid stored value.

## Acceptance criteria

- [x] Repo contains the agreed layout: `content/CONTEXT.md` (empty glossary heading), `content/adr/`, `content/specs/`, `docs/` (design + ADR 0001 moved in), README explaining the layout
- [ ] Pipeline runs on every MR and on `main`
- [x] `frontmatter-check` validates every `content/specs/*/prd.md`: required fields present, types correct, `status` in the allowed set, `id` matches folder prefix, `in-development` rejected
- [x] Failure output names the file and each problem in plain language
- [x] Unit tests cover valid spec, each missing field, bad status, `in-development`, id/folder mismatch
- [ ] Proven on GitLab: an MR adding an invalid test spec is blocked by the pipeline; fixing it lets the pipeline pass

## Status

Built locally in `labs/` (2026-12-13): `ci/`, `.gitlab-ci.yml`, `content/`, README; 40 unit tests pass. The pipeline rules are written but untested, and the GitLab proof is still open, because #01 (the GitLab project) does not exist yet.

## Blocked by

- #01
