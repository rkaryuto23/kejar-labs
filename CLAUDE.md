# kejar-lab

Kejar's internal home for product specs. Product writes specs and prototypes here with Claude Code; developers read them from code-repo sessions (`claude --add-dir ../kejar-lab`). Full design: `docs/design.md`.

## Where things are

- `content/specs/NNN-slug/`: one spec per feature. `prd.md` (product, Indonesian), `eng.md` (dev, English), `prototype/index.html` (Pixels HTML).
- `content/CONTEXT.md`: the glossary. Read it before writing anything; use its terms.
- `content/adr/`: decisions that are hard to reverse.
- `docs/`: about kejar-lab itself (design, its own ADRs, build issues). Not product content.
- `ci/`: CI checks (TypeScript, Bun). `.claude/skills/`: the shared workflow skills.

## Rules

- **Language:** `prd.md`, prototype copy and site text are Indonesian. `eng.md`, ADRs, issues, MR descriptions and `SKILL.md` are English. Domain terms (Guru, Siswa, Wali, product names, UI labels) are always Indonesian, as `CONTEXT.md` defines them, even in English text.
- **`prd.md` frontmatter** has exactly six fields: `id`, `title`, `initiative`, `status`, `owner`, `repos` (README, "Spec frontmatter"). Never write `status: in-development`.
- **Everything goes through a merge request.** Never push to `main`. Who must approve depends on the files changed (README, "CI jobs"); tell the user who that is.
- **Approved specs:** changing a spec at `approved` or later is an amendment (design §4.1): its MR needs the product lead and an Affected issues list. Adding a user story is new scope: a new spec instead.
- **Before finishing**, run `bun run check` and fix what it reports.

## Skills

- `/grill-with-docs`: interview about a plan; writes `CONTEXT.md` terms and ADRs as they settle.
- `/to-spec`: turn the conversation into `prd.md` (next number, `status: draft`) and open its MR.
- `/prototype`: build the spec's Pixels HTML prototype with a state switcher.
- `/to-eng NNN` (from a code repo, with kejar-lab added): write the spec's `eng.md` from the code.
- `/to-tickets NNN`: agree vertical slices, then publish them as GitLab issues (drafts in `.tickets/NNN/`, not committed).
- `/implement <issue>` (from a code repo): build one ticket test-first (`tdd`) and commit it with its closing reference.
- `/implement-spec NNN` (from a code repo): build all of a spec's tickets on one integration branch per repo, working the frontier.
