# Credits

These skills are adapted from Matt Pocock's skills, <https://github.com/mattpocock/skills> (commit `dc4eb4d`, 2026-12-13), under the MIT licence below.

| kejar-lab skill | Upstream | Changes |
|---|---|---|
| `grill-with-docs` | `engineering/grill-with-docs` | Description names kejar-lab's files |
| `grilling` | `productivity/grilling` | Hidden from the slash menu; asks in the user's language |
| `domain-modeling` | `engineering/domain-modeling` (+ `GLOSSARY-FORMAT.md`, `ADR-FORMAT.md`) | Glossary is `content/CONTEXT.md` with Indonesian terms and English glosses; ADRs are in `content/adr/`, carry a Status line, and are superseded instead of deleted |
| `to-spec` | `engineering/to-spec` | Product half only (Problem, Solution, User Stories, Out of Scope) in Indonesian; implementation sections move to `/to-eng`; writes a file in kejar-lab and opens a GitLab MR instead of publishing to an issue tracker; takes the number from `ci/next-spec-id.ts` |
| `prototype` | `engineering/prototype` (+ `UI.md`) | One design with a state switcher instead of competing variants; not throwaway (it is the approved record); a standalone Kejar Pixels page in the spec folder instead of a route in the app; keeps upstream's "put it inside a realistic page" advice |
| `to-eng` | `engineering/to-spec` | The implementation half only (Implementation Decisions, Testing Decisions, plus an API contract for cross-repo specs), in `eng.md`, from a code-repo session; refuses draft specs; reads kejar-lab's `CLAUDE.md` itself |
| `to-tickets` | `engineering/to-tickets` | Kept: vertical-slice rules, wide refactors, the quiz. Added: kejar-lab's cross-repo rules (one ticket, a child task per repo; API contract first), afk/hitl, and `ci/publish-tickets.ts`, which checks drafts and publishes them to GitLab in dependency order |
| `implement` | `engineering/implement` | Fetches the ticket, its spec and blockers through `ci/ticket-info.ts`; stops on open blockers, unapproved specs and hitl steps; commits with the reference that closes this repo's task (cross-repo) or the issue (single-repo), never a cross-repo slice issue |
| `implement-spec` | `engineering/implement-spec` | One integration branch per repo with the same name; one implementer per repo part of a ticket; front-end parts start against the API contract's mock; the frontier and each repo's closing lines come from `ci/spec-tickets.ts`; one MR per repo, `api` first |
| `tdd` | `engineering/tdd` (+ `tests.md`, `mocking.md` unchanged) | Glossary is kejar-lab's `CONTEXT.md`; the seams are the ones `eng.md` agreed; a Kejar API mock follows `eng.md`'s contract; no link to `codebase-design` |
