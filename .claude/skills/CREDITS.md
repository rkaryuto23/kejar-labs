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

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
