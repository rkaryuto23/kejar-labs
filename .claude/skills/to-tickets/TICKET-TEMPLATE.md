# Ticket draft template

One file per ticket in `.tickets/NNN/`, named `NN-slug.md` (`01-api-kode-qr.md`). English, with domain terms in Indonesian as `CONTEXT.md` writes them. No file paths or code snippets: they go stale. Exception: a decision-rich snippet from the prototype or the API contract, marked as such.

## Single-repo ticket

```md
---
key: "01"
title: <short, what works afterwards>
type: afk
repos: [api]
blocked_by: []
---

## What to build

<The end-to-end behaviour this ticket makes work, from the user's perspective: not a layer-by-layer list. Name the user stories it serves ("Stories 2 and 4").>

## Acceptance criteria

- [ ] <Observable, checkable behaviour>
- [ ] <…>
```

## Cross-repo ticket

Same, with every repo in `repos` and one `## Task: <repo>` section per repo after the acceptance criteria. Each section becomes a child task: what that repo does for this slice, and how it is verified on its own.

```md
---
key: "02"
title: Guru sees who has scanned the QR code
type: afk
repos: [api, matrikulasi]
blocked_by: ["01"]
---

## What to build

<…>

## Acceptance criteria

- [ ] <End-to-end criteria: checked once every task is merged>

## Task: api

<The endpoint or change, per the API contract in eng.md. Additive only.>

## Task: matrikulasi

<The screen or flow, built against a mock of the contract until the API is merged.>
```

`publish-tickets` adds the rest: the *Parent* link to `prd.md`, *Blocked by* with real issue numbers, the labels `spec::NNN`, `repo::<repo>` and the type, and `issue:` / `tasks:` numbers back in the draft. Don't write those yourself.
