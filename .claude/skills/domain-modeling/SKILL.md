---
name: domain-modeling
description: Build and sharpen kejar-lab's domain model. Use when discussing Kejar terminology, writing or editing content/CONTEXT.md, or recording or editing a decision in content/adr/. Called by /grill-with-docs.
user-invocable: false
---

# Domain Modeling

Actively build and sharpen the domain model as you design. This is the *active* discipline: challenging terms, inventing edge-case scenarios, and writing the glossary and decisions down the moment they crystallise. (Merely *reading* `CONTEXT.md` for vocabulary is not this skill: that's a one-line habit any skill can do. This skill is for when you're changing the model, not just consuming it.)

## Where things live

kejar-lab has one context, shared by product and dev:

```
content/
├── CONTEXT.md     ← the glossary
└── adr/           ← decisions: 0001-slug.md, 0002-slug.md, …
```

In a code-repo session that added kejar-lab with `--add-dir`, these are inside that folder (for example `../kejar-lab/content/CONTEXT.md`). Write them there, never into the code repo.

`content/CONTEXT.md` already exists; add to it. Create `content/adr/NNNN-slug.md` only when the first decision needs recording.

## During the session

### Challenge against the glossary

When the user uses a term that conflicts with `CONTEXT.md`, call it out immediately. "`CONTEXT.md` defines **Wali** as X, but you seem to mean Y. Which is it?"

### Sharpen fuzzy language

When the user uses vague or overloaded terms, propose a precise canonical term. "You're saying 'pengguna': do you mean the **Guru** or the **Siswa**? Those are different people."

### Keep domain terms Indonesian

Domain terms (Guru, Siswa, Wali, product names, UI labels) are always Indonesian, defined once in `CONTEXT.md` with an English gloss, and never translated, even in English documents (design §3.3). If a developer writes "teacher", point them to **Guru**.

### Discuss concrete scenarios

When domain relationships are being discussed, stress-test them with specific scenarios. Invent scenarios that probe edge cases and force the user to be precise about the boundaries between concepts.

### Cross-reference with specs and code

When the user states how something works, check whether the approved specs in `content/specs/` (and, in a code-repo session, the code) agree. If you find a contradiction, surface it: "Spec 002 says Rapor is created per semester, but you just said per term. Which is right?" A change to an approved spec is an amendment (design §4.1): say so, don't quietly edit it.

### Update CONTEXT.md inline

When a term is resolved, update `CONTEXT.md` right there. Don't batch these up: capture them as they happen. Use the format in [CONTEXT-FORMAT.md](./CONTEXT-FORMAT.md).

`CONTEXT.md` should be totally devoid of implementation details. Do not treat it as a spec, a scratch pad, or a repository for implementation decisions. It is a glossary and nothing else.

### Offer ADRs sparingly

Only offer to create an ADR when all three are true:

1. **Hard to reverse**: the cost of changing your mind later is meaningful
2. **Surprising without context**: a future reader will wonder "why did they do it this way?"
3. **The result of a real trade-off**: there were genuine alternatives and you picked one for specific reasons

If any of the three is missing, skip the ADR. Use the format in [ADR-FORMAT.md](./ADR-FORMAT.md).

## Approval

`CONTEXT.md` and `content/adr/` are shared files: an MR that changes them needs one product and one tech approval (approval-gate). Tell the user this when you change them, so they aren't surprised at review.
