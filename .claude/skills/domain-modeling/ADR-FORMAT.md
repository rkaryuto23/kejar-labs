# ADR Format

ADRs live in `content/adr/` and use sequential numbering: `0001-slug.md`, `0002-slug.md`, etc. Scan the folder for the highest number and add one.

Write them in English (like `eng.md`), with domain terms in Indonesian.

## Template

```md
# NNNN — {Short title of the decision}

- Status: proposed ({date})
- Deciders: {who}
- Specs: {spec numbers this decision affects, e.g. 002, 005; or none}

## Context

{1-3 sentences: what forced a decision.}

## Decision

{What we decided, and why.}
```

That's the minimum. The value is in recording *that* a decision was made and *why*, not in filling out sections.

`Status` is one of:

- `proposed (date)`: written, MR open
- `accepted (date)`: the MR that adds it merged
- `superseded by NNNN (date)`: a later ADR replaced it

The site's Keputusan page groups ADRs by this line, so keep it exact. Set `accepted` in the same MR, just before it merges, or in the next one.

## Optional sections

Only include these when they add genuine value. Most ADRs won't need them.

- **Alternatives considered**: only when the rejected alternatives are worth remembering
- **Consequences**: only when non-obvious downstream effects need to be called out

## When a decision changes

Write a new ADR for the new decision and list the old approach in its Alternatives considered ("we did this, and dropped it, because..."). Then set the old ADR's status to `superseded by NNNN`. Don't delete it: specs approved under it still point to it, and the site shows it as replaced.

## When to offer an ADR

All three of these must be true:

1. **Hard to reverse**: the cost of changing your mind later is meaningful
2. **Surprising without context**: a future reader will wonder "why on earth did they do it this way?"
3. **The result of a real trade-off**: there were genuine alternatives and you picked one for specific reasons

If a decision is easy to reverse, skip it: you'll just reverse it. If it's not surprising, nobody will wonder why. If there was no real alternative, there's nothing to record beyond "we did the obvious thing."

### What qualifies

- **Product rules with lock-in.** "A Jadwal belongs to one Semester." Changing it later means migrating data and retraining users.
- **Architectural shape.** "Rapor PDFs are generated on the server, not on the phone."
- **Integration patterns between repos.** "matrikulasi reads Siswa from api; it never stores its own copy."
- **Technology choices that carry lock-in.** Database, auth provider, deployment target. Not every library: just the ones that would take a quarter to swap out.
- **Boundary and scope decisions.** The explicit no-s are as valuable as the yes-s.
- **Deliberate deviations from the obvious path.** Anything where a reasonable reader would assume the opposite. These stop the next person from "fixing" something that was deliberate.
- **Constraints not visible in the code or the spec.** "Absensi must work on a 3G connection because many schools have nothing faster."
- **Rejected alternatives when the rejection is non-obvious.** Otherwise someone will suggest it again in six months.
