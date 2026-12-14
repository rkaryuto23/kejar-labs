---
name: to-spec
description: "Turn the current conversation into a kejar-lab spec: content/specs/NNN-slug/prd.md in Indonesian, with frontmatter, the next spec number and status draft. No interview, just synthesis of what you've already discussed."
disable-model-invocation: true
---

This skill takes the current conversation (often a `/grill-with-docs` session) and writes it down as a spec: `content/specs/NNN-slug/prd.md`. Do NOT interview the user; synthesize what you already know. Ask only for the few facts listed in step 2 that the conversation doesn't hold.

The user is usually on the product team and may not know git. Talk to them in their language (usually Indonesian), in plain words. Run the commands yourself; explain what happened, not how git works.

`prd.md` is the **product half** only: what users need and why. How it will be built (modules, APIs, tests) goes in `eng.md`, which a developer writes later with `/to-eng`. If the conversation settled technical details, leave them out and tell the user they'll be useful for `/to-eng`.

## Process

### 1. Read what exists

- `content/CONTEXT.md`: use its terms everywhere. Never translate a domain term.
- `content/adr/`: respect any decision in the area.
- `content/specs/*/prd.md`: look for a spec that already covers this feature. If one exists at `approved` or later, stop and tell the user: changing how its stories behave is an **amendment** to that spec, and adding a story is **new scope**, which is a new spec that links to it under *Catatan lanjutan* (design §4.1). Ask which they want before going on.

### 2. Gather the frontmatter

| Field | Where it comes from |
|---|---|
| `id` | Step 3. Never guess it. |
| `title` | A short Indonesian name for the user outcome, e.g. "Memilih siswa untuk jadwal" |
| `initiative` | Reuse one from the existing specs' frontmatter if it fits; otherwise propose a new kebab-case name and say it's new |
| `status` | Always `draft` |
| `owner` | The user's GitLab username: run `git config kejar-lab.gitlab-username`. If it's empty, ask once, then save it with `git config kejar-lab.gitlab-username <name>` so you won't ask again |
| `repos` | The code repos the feature touches, from the conversation. Reuse names from existing specs (e.g. `matrikulasi`, `api`). If unsure, ask |

### 3. Branch and number

1. If you are on `main`, you'll create a branch in step 4; if you're already on a branch for this work, stay on it.
2. Run `bun ci/next-spec-id.ts --fetch`. It prints the number (e.g. `006`) and, on stderr, any note about why it may be stale. If it printed a note, pass it on to the user in plain words.
3. Make the slug from the title: lowercase, words joined by hyphens, no stop words, at most five words (e.g. `006-pemilihan-siswa-jadwal`).

### 4. Write the spec

1. If on `main`: `git switch -c spec/NNN-slug`.
2. Write `content/specs/NNN-slug/prd.md` from [PRD-TEMPLATE.md](./PRD-TEMPLATE.md).
3. If the spec uses a domain term that `CONTEXT.md` doesn't define, call the Skill tool with "domain-modeling" and add it there in the same branch. Tell the user that a `CONTEXT.md` change needs one product and one tech approval.

### 5. Check

Run `bun run check` and fix everything it reports in the spec. If `bun` isn't installed, tell the user to follow "Getting set up" in `CONTRIBUTING.md` once, then run the check again.

### 6. Show the user

Summarize in a few lines: the spec number and title, how many user stories, what's out of scope, and any term added to `CONTEXT.md`. Ask them to read the user stories, since those are what the prototype and the developers will work from. Apply their changes, then run step 5 again.

### 7. Save and open the merge request

1. Commit: `git add content/` then `git commit -m "Spec NNN: <title>"`.
2. Ask the user before pushing: pushing makes the spec visible to the team.
3. Push and open the MR in one step: `git push -u origin HEAD -o merge_request.create -o merge_request.target=main -o "merge_request.title=Spec NNN: <title>"`. GitLab replies with the MR link; give it to the user.
   If the push is refused for login ("Authentication failed", "403", "could not read Username"), don't try other ways to sign in: ask the user to run `bun run doctor`, which says what is missing, and point them to "Getting set up" in `CONTRIBUTING.md` (a GitLab token with `write_repository`, and project membership). Never ask for the token in the chat. The commit is safe locally; push again once they are set up.
4. Tell them, in plain words:
   - the spec is a **draft**: it can be merged as it is, so work isn't lost, and nobody has to approve a draft unless it changed `CONTEXT.md`;
   - the next step is usually `/prototype`, on the same branch;
   - when it's ready for the product lead, `status` moves to `in-review`, and the product lead's approval moves it to `approved`.
