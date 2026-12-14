# kejar-lab — Design (v1)

> Status: agreed 2026-12-12 · Owner: product lead (content), tech team (repo, CI, skills, site)
> Reference: *Spec-driven development with AI Agent Engineering* deck (`../Spec-driven development with AI _ Kejar.pdf`)

## 1. Purpose

kejar-lab is the **internal** home of Kejar's product specs and the replacement for Notion in an **AI-first product cycle**. Product writes specs and prototypes with Claude Code; developers consume them with Claude Code; both work from the same files.

It is one GitLab repository containing:

```
kejar-lab/
├── content/     ← all specs, glossary, decisions (Markdown + prototype HTML)
├── app/         ← the website that renders content/ (read-only)
├── .claude/skills/   ← the workflow skills everyone shares
└── .gitlab/     ← CI gates and approver config
```

Git is the only store. The website is a read layer over `content/` plus the GitLab API.

## 2. Workflow

| Step | Who | Tool | Result |
|---|---|---|---|
| 1. Agree on behavior | Product | `/grill-with-docs` | Decisions and new `CONTEXT.md` terms |
| 2. Write the spec | Product | `/to-spec` | `specs/NNN-slug/prd.md`, `status: draft` |
| 3. Prototype + user review | Product | `/prototype` | `specs/NNN-slug/prototype/index.html`, shown to users live from the internal site |
| 4. Approve | Product lead | GitLab MR | Merged MR sets `status: approved`; the prototype's HTML at that commit is the approved UI |
| 5. Engineering decisions | Dev (in code repo, `--add-dir ../kejar-lab`) | `/grill-with-docs`, `/to-eng` | `eng.md` via MR, tech-approved |
| 6. Split into slices | Dev | `/to-tickets` | GitLab issues in kejar-lab |
| 7. Build | Dev | `/implement`, `/implement-spec` | Code MRs in the code repos, closing kejar-lab issues |
| 8. Release | Tech & product manager | MR | `status: staging → internal → public` |

## 3. Content model

Follows Matt Pocock's spec/plan split. **One spec = one feature** (a user outcome prototyped, reviewed and approved together). This replaces the team's previous habit of one spec per story.

```
Release            → content/releases/      (reserved, later)
Initiative         → frontmatter `initiative:` (site grouping only)
Spec = feature     → content/specs/NNN-slug/
  User stories     → numbered list inside prd.md
  Slices           → GitLab issues (plan), with acceptance criteria
    Repo tasks     → GitLab child tasks, one per code repo, when a slice crosses repos
```

### 3.1 Layout

```
content/
├── CONTEXT.md                 ← glossary shared by product + dev (starts empty, grows lazily)
├── adr/                       ← hard-to-reverse decisions
├── specs/
│   └── 001-pemilihan-siswa-jadwal/
│       ├── prd.md             ← product (Indonesian): Problem · Solution · User Stories · Out of Scope
│       ├── eng.md             ← dev (English): Implementation Decisions · Testing Decisions · API contract
│       └── prototype/
│           └── index.html     ← standalone HTML with a state switcher; at approval, the record of the UI
├── product/                   ← reserved (existing product), later
├── roadmap.md                 ← reserved, later
└── releases/                  ← reserved, later
```

### 3.2 Frontmatter (`prd.md`)

```yaml
---
id: 001
title: Memilih siswa untuk jadwal
initiative: penjadwalan-siswa
status: draft        # draft | in-review | approved | staging | internal | public
owner: <product username>
repos: [matrikulasi, api]
---
```

- `in-development` is **derived** (any `spec::NNN` issue open and assigned or with a linked MR), never written.
- Approver, approval date, tech owner, amendment history and timestamps are **not** stored; they come from MRs, issues and git.
- IDs are sequential, permanent, 3-digit. `/to-spec` takes the next number from `origin/main`; CI rejects duplicates.

### 3.3 Language

| Content | Language |
|---|---|
| `prd.md`, prototype UI copy, site interface | Indonesian |
| `eng.md`, issues, MR descriptions, `SKILL.md` | English |
| Domain terms (Guru, Siswa, Wali, product names, UI labels) | Always Indonesian, defined once in `CONTEXT.md` with an English gloss; never translated |

## 4. Lifecycle

```
draft → in-review → approved → [in-development] → staging → internal → public
```

| Transition | Who | How |
|---|---|---|
| draft → in-review | Product | MR proposing the spec |
| in-review → approved | Product lead | Approves the MR; the merged MR is the approval record |
| → in-development | — | Derived from issues |
| → staging / internal / public | Tech & product manager | One-line MR per stage |

The site shows the further-along of stored and derived status.

Transition rules enforced by CI (`frontmatter-check`):

- Stored status moves one step forward at a time; skipping stages fails.
- `in-review → draft` is allowed (a reviewer returns a spec for rework). Every other backward move fails.
- A spec at `approved` or later cannot be deleted directly.

### 4.1 Changing an approved spec

- **Amendment** (changes how existing stories behave): MR editing `prd.md` and/or `prototype/`; product lead approval; MR lists affected issues (or states `Affected issues: none` when no issues exist yet), and those issues are notified on merge. Status does not regress. Site shows "changed after approval".
- **New scope** (adds a user story, or a redesigned flow users would see differently): a new spec, linked from the old one's Further Notes.
- `eng.md`-only changes are normal tech changes, not amendments.

## 5. Plan: GitLab issues

Issues live in the **kejar-lab** GitLab project, not in code repos.

- Each slice is a **vertical slice** (tracer bullet) with end-to-end acceptance criteria, labels `spec::NNN`, `repo::<repo>`, an AFK/HITL tag, a *Parent* link to `prd.md`, and *Blocked by*.
- **Cross-repo slices:** one slice issue with one **child task per repo**. Rules:
  1. The API contract is written in `eng.md` before coding; front-end work can start against a mock.
  2. API changes merge first and are additive only.
  3. Each code MR closes its own task (`Closes idsdeveloper/kejar/labs#N`); the slice issue is closed only after end-to-end verification of its acceptance criteria.
- Single-repo slices have no child tasks; the code MR closes the issue directly.

## 6. Governance (GitLab Free)

- `main` is protected: no direct pushes; **"Pipelines must succeed"** is enabled.
- **Maintainers = product team + tech team.** Either can merge.
- Approval follows the file path, enforced by the CI job `approval-gate` reading `.gitlab/approvers.yml` and the MR's approvals via the GitLab API:

| MR touches | Required approval |
|---|---|
| `prd.md` / `prototype/` of a draft spec | — |
| `prd.md` → `status: approved` | Product lead |
| `prd.md` / `prototype/` of an approved-or-later spec (amendment) | Product lead + affected issues listed |
| `eng.md` | Tech team member |
| Release stage change | Tech & product manager |
| `CONTEXT.md`, `adr/`, `.claude/skills/`, `CLAUDE.md`, `.gitlab/` | One product + one tech |

- The MR author's own approval does not count.
- Other CI jobs: `frontmatter-check` (schema + allowed status transitions), `spec-id-unique`, `amendment-check` (label + affected-issues list), `prototype-check` (self-contained, Indonesian, state switcher, real Pixels class names).

See [ADR 0001](adr/0001-path-based-approval-on-gitlab-free.md).

## 7. Prototypes

- Standalone HTML in `prototype/`, one page with a **state switcher** (idle, some, all, empty, disabled, …).
- Styled by linking `https://pixels.kejar.id/styles.css` (public, `Access-Control-Allow-Origin: *`, latest version only).
- Because Pixels has no versioned paths, approved prototypes follow Pixels changes. The record of what was approved is the **prototype's HTML** at approval, read as markup by people and the AI skills; `prototype-check` keeps its class names real ([ADR 0002](adr/0002-approved-prototype-is-its-html.md)).
- Later: ask the Pixels team to publish `/v{N}/` paths so prototypes can pin a version.

## 8. Skills

Repo-local in `.claude/skills/`, named as in the deck. Loaded automatically in kejar-lab sessions and in code-repo sessions that `--add-dir` kejar-lab.

| Skill | User | Does | Based on |
|---|---|---|---|
| `/grill-with-docs` | Both | Grill against `CONTEXT.md` + `adr/`, update inline | Matt Pocock, unchanged |
| `/to-spec` | Product | Write `prd.md` with frontmatter, next ID, `status: draft` | Pocock `to-prd` (product half) |
| `/prototype` | Product | Pixels HTML prototype with state switcher | Pocock `prototype` + Pixels guidance |
| `/to-eng` | Dev | Write `eng.md` from the real code repo | Pocock `to-prd` (implementation half) |
| `/to-tickets` | Dev | GitLab slice issues + child tasks with our labels | Pocock `to-issues` |
| `/implement`, `/implement-spec` | Dev | Build a ticket / all of a spec's tickets on one branch, TDD where it fits | Pocock `tdd` + deck |

## 9. Website (`app/`)

- **Stack:** Next.js App Router, `output: 'export'`, `@kejar-pixels/react`.
- **Hosting:** GitLab Pages with access control (project members only). Rebuilt on every merge to `main` and on a 30-minute schedule; shows "last updated".
- **Data:** `content/` files at build time + GitLab API (issues, tasks, MRs) with a read-only token.
- **Pages (v1):**
  1. **Spec list:** table and stage board; filters by stage, initiative, owner, repo; issue counts; "changed after approval" flag.
  2. **Spec page:** tabs PRD · Prototype (iframe) · Eng · Tickets (slices, tasks, assignees, MRs) · History (approval, amendments, promotions).
  3. **Glossary:** `CONTEXT.md`, searchable, with term → spec links.
  4. **Decisions:** `adr/`.
  - Global search (Ctrl+K).
- **Out of v1:** editing, comments (use GitLab), roadmap/releases/product pages, MR branch previews (first v1.1 item), public prototype links.

## 10. Tooling constraints

- Product team uses **local Claude Code CLI**. Claude Code on web/mobile cannot clone or push to GitLab (as of 2026-12).
- Developers run sessions in the code repo: `claude --add-dir ../kejar-lab` (plus `--add-dir ../api` etc. for cross-repo slices).

## 11. Out of scope for v1

- `kejar-produk-docs` / `pemecahan-produk`: not touched, migrated or linked.
- Roadmap, releases, existing-product pages.
- Public or external access.
- Any in-site editing.

## 12. Rollout

| Phase | Owner | Delivers | Done when |
|---|---|---|---|
| 1. Repo skeleton + gates | Tech | Layout, `CONTEXT.md`, ADR 0001, approvers config, CI gates, protected branch, roles | A test spec MR is correctly blocked, then allowed |
| 2. Skills | Tech | The six skills | A product person runs `/to-spec` → `/prototype` unaided |
| 3. Pilot | Product lead | Spec 001 *Pemilihan siswa untuk jadwal* end-to-end | One cross-repo slice merged and verified; every gate fired for real |
| 4. Site | Tech | `app/`, Pages, schedule | Product lead tracks spec 001 on the site |
| 5. Retro | Both | Revise rules that contradict real practice | Spec 002 starts |

## 13. Follow-ups

- Update Pixels `site/docs/guides/how-we-work.md`: it names kejar-lab but describes PRD → features → stories with per-story acceptance criteria.
- Ask the Pixels team for versioned `/v{N}/` asset paths.
- Revisit `kejar-produk-docs` after v1.
