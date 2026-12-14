# eng.md template

English. Domain terms exactly as `content/CONTEXT.md` writes them, in Indonesian. No frontmatter: the spec's facts live in `prd.md`.

```md
# Spec NNN: <title from prd.md>, engineering

[prd.md](./prd.md) · [prototype](./prototype/index.html)

## Implementation decisions

- <A decision, and the reason when it isn't obvious. Group under the repo it concerns when the spec spans repos.>
- <Modules built or changed and their interfaces; schema changes; interactions between repos.>
- <Which user stories each part serves, by number, where it helps: "Stories 3–5: …">

## Testing decisions

- **Seams** (confirmed with <developer>): <seam>: catches <…>, misses <…>.
- **What a good test is here:** external behaviour through the seam, not implementation details.
- **Prior art:** <similar tests in the repo to copy the style of>.

## API contract

<Only when `repos` includes `api` and another repo. Additive only.>

### <METHOD> <path>

<What it's for, in one line; which stories need it.>

- Request: <fields, types, required or not>
- Response <status>: <fields, types>
- Errors: <status>: <when>
```

## Rules

- **Decisions, not a diary.** Write what was decided and why, not how you explored.
- **No file paths or code**, except the API contract and decision-rich snippets from the prototype (mark them "from the prototype").
- **Out of scope is product's call.** If a decision drops part of a story, it isn't a decision: it's a question for the spec's owner.
- Leave out *API contract* when the spec touches a single repo, and the prototype link when the spec has no prototype (`hasPrototype` from `spec-info`).
