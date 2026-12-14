# kejar-lab build issues

## Phase 1: repo skeleton + CI gates

Source: [`../design.md`](../design.md) §6 and §12, [`../adr/0001-path-based-approval-on-gitlab-free.md`](../adr/0001-path-based-approval-on-gitlab-free.md).

Written for **GitLab**. Hosting is still under decision (see the team decision doc *Kejar-lab hosting: GitLab or GitHub*); if GitHub is chosen, issues 01 and 05–10 must be re-planned.

Import into the kejar-lab GitLab project once issue 01 is done, in numeric order (blockers first), then replace the `#NN` references with real issue numbers.

| # | Title | Type | Blocked by |
|---|---|---|---|
| [01](01-gitlab-project-and-protections.md) | GitLab project and protections | HITL | — |
| [02](02-tracer-skeleton-and-frontmatter-schema.md) | Tracer: repo skeleton + frontmatter schema check | AFK | 01 |
| [03](03-status-transition-rules.md) | Status transition rules | AFK | 02 |
| [04](04-spec-id-unique.md) | Spec ID uniqueness check | AFK | 02 |
| [05](05-approval-gate-eng-md.md) | Approval gate tracer: eng.md needs tech approval | AFK | 02 |
| [06](06-approval-gate-status-changes.md) | Approval gate: status changes | AFK | 03, 05 |
| [07](07-approval-gate-shared-files.md) | Approval gate: shared files | AFK | 05 |
| [08](08-amendment-check.md) | Amendment check | AFK | 06 |
| [09](09-amendment-notification.md) | Amendment notification | AFK | 08 |
| [10](10-rerun-gate-on-approval.md) | Re-run the gate when approvals change | HITL | 05 |
| [11](11-phase-1-dry-run.md) | Phase 1 sign-off dry run | HITL | 04, 06, 07, 09, 10 |

Labels to create in GitLab: `phase::1`, `afk`, `hitl`.

Out of Phase 1: skills (Phase 2), the site (Phase 4, below). Prototype screenshots were dropped (ADR 0002).

## Phase 2: skills

Source: design §8 and §12. Labels to create in GitLab: `phase::2`. Built on GitHub while the GitLab project is being set up; only #16's GitLab proof needs it.

| # | Title | Type | Blocked by |
|---|---|---|---|
| [12](12-skills-foundation-grill-with-docs.md) | Skills foundation + `/grill-with-docs` | AFK | — |
| [13](13-to-spec.md) | `/to-spec`: write `prd.md` | AFK | 12 |
| [14](14-prototype.md) | `/prototype`: Pixels HTML prototype with a state switcher | AFK | 12 |
| [15](15-to-eng.md) | `/to-eng`: write `eng.md` from the code | AFK | 12 |
| [16](16-to-tickets.md) | `/to-tickets`: slices as GitLab issues | AFK | 12 (01 for the proof) |
| [17](17-implement.md) | `/implement`, `/implement-spec` and `tdd` | AFK | 16 |
| [18](18-phase-2-sign-off.md) | Phase 2 sign-off: a product person runs the skills unaided | HITL | 13, 14, 01 |

## After Phase 2

Changes to the design that came up after Phase 2 was built.

| # | Title | Type | Blocked by |
|---|---|---|---|
| [19](19-approved-prototype-is-its-html.md) | The approved prototype is its HTML: drop screenshots, check class names | AFK | 14 |
| [20](20-github-checks.md) | Temporary: run the checks on GitHub | AFK | — |
| [21](21-doctor.md) | `bun run doctor`: check a computer's setup | AFK | — |

## Phase 4: the site

Source: design §9 and §12, [ADR 0003](../adr/0003-site-uses-pixels-react-from-a-pinned-checkout.md). Planned 2026-12-14. Labels to create in GitLab: `phase::4`. Everything that reads only `content/` can be built now; GitLab data and hosting wait for #01. Before #22: a tech team member agrees a Pixels pin and a read-only deploy token with the Pixels team.

| # | Title | Type | Blocked by |
|---|---|---|---|
| [22](22-site-tracer.md) | Site tracer: `app/` with pinned Pixels, spec list from fixtures | HITL | — (Pixels access) |
| [23](23-spec-page-prd-eng.md) | Spec page: PRD and Eng tabs | AFK | 22 |
| [24](24-prototype-tab.md) | Prototype tab: iframe, theme and state | AFK | 23 |
| [25](25-history-from-git.md) | History tab and "changed after approval", from git | AFK | 23 |
| [26](26-glossary-and-decisions.md) | Glossary and Decisions | AFK | 22 |
| [27](27-search.md) | Search (Ctrl+K) | AFK | 23, 26 |
| [28](28-approval-gate-app.md) | `approval-gate`: `app/` needs one tech approval | AFK | — |
| [29](29-app-build-ci.md) | `app-build` CI job and smoke test | HITL | 22 (deploy token) |
| [30](30-gitlab-data.md) | GitLab data: Tiket tab, derived status, issue counts | AFK | 01, 23 |
| [31](31-pages-deploy.md) | Pages deploy, schedule and access control | HITL | 01, 29 |
| [32](32-phase-4-sign-off.md) | Phase 4 sign-off: the product lead tracks spec 001 | HITL | Phase 3, 30, 31 |
