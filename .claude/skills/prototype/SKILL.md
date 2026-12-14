---
name: prototype
description: "Build a spec's UI prototype: content/specs/NNN-slug/prototype/index.html, one standalone page styled by Kejar Pixels, Indonesian copy, and a state switcher covering every situation the user stories name."
disable-model-invocation: true
---

# Prototype

A kejar-lab prototype is the **reviewed and approved record of the UI** for a spec: one HTML page that a reviewer opens by double-clicking, and that the team shows to Guru, Siswa and Wali live from the internal site. It is not throwaway: it stays in the spec folder, and its HTML at approval is the record of what was approved, which developers and the AI skills build from ([READING.md](./READING.md), ADR 0002). So the markup must say exactly what to build: real Pixels classes, the final Indonesian copy, every state.

The user is usually on the product team. Talk to them in their language (usually Indonesian), in plain words, and run every command yourself.

## Process

### 1. Find the spec

Use the spec number the user gives, or the one spec this branch adds. Read its `prd.md` and `content/CONTEXT.md`.

- If the spec is at `approved` or later, changing its prototype is an **amendment** (design §4.1): it needs the product lead's approval and an Affected issues list. Say so and ask before going on.
- If the prototype already exists, you're revising it: keep its states and copy unless the user asks otherwise.

### 2. List the states, then confirm

Go through the user stories and list every situation a reviewer must see: the normal screen, **empty**, **some**, **all** (e.g. every Siswa chosen), **disabled** or **no access** (for roles that can't act), **error**, **loading** where it lasts long enough to notice, **success**. One state per situation; name it with a short Indonesian id (`awal`, `kosong`, `semua-dipilih`, `tanpa-akses`, `gagal-simpan`).

Show the user a table: state, what the screen shows, which story numbers it covers. Every story should appear at least once. Ask them to confirm or adjust before you build.

### 3. Read Pixels for the parts you need

Pixels is Kejar's design system. Its rules decide how the screen looks; don't invent your own.

1. Read `https://pixels.kejar.id/kit/DESIGN.md` and `https://pixels.kejar.id/kit/AGENTS.md` once.
2. List the parts of the screen (page header, table, buttons, filter, empty page, …). Find each part's id with `bun ci/pixels-demo.ts --list` or in `https://pixels.kejar.id/docs/index.md`.
3. For each part, read its guide `https://pixels.kejar.id/docs/items/<id>.md`, and get its markup with `bun ci/pixels-demo.ts <id>`. Copy that markup.
   Some items, mostly whole workflows (`taking-attendance`, `app-shell`, `teacher-home`), only link to full example pages that are built by script, so there is no markup to copy. Open the example page to see the layout, read its guide, and build it from the components it uses (`table`, `button`, `status-label`, …). Never link the example's script.
4. Follow each guide's status. **Ready**: follow it. **In progress**, **Planned**, or text marked **Proposed**: use it, but list it for the user as "not final in Pixels yet".
5. Interface copy follows Pixels' writing guide: `https://pixels.kejar.id/docs/items/writing.md`.

Put the screen **inside a realistic Kejar page**: navigation, page header and real density (`sidebar`, `page-header`, `top-bar` demos). A screen on an empty canvas hides problems a full page shows.

### 4. Build it

1. Copy [TEMPLATE.html](./TEMPLATE.html) to `content/specs/NNN-slug/prototype/index.html`. Set the `<title>` and the spec number in the bar.
2. One `<button data-state>` in the bar and one `<section data-state>` in `<main>` per state, in the order of step 2. Keep the bar and its script as they are: prototype-check and the skills that read the prototype rely on them.
3. Build each state from the Pixels markup you copied. Style only with Pixels classes (`kp-…`) and tokens (`var(--…)`); put any layout CSS in the template's screen section. Don't use the Pixels docs site's own classes (`demo-stage`, `page-head`, `pb-…` and similar): they're for its website, not for products.
4. Make the main flow clickable: a button that saves can carry `data-go="tersimpan"` to jump to that state.
5. Copy is Indonesian, with `CONTEXT.md` terms exactly. Use realistic, made-up data: plausible Indonesian names, classes like "X RPL 1", real-looking counts. Never real people's data.
6. Nothing else from the network: no CDN scripts, no Google Fonts (Pixels serves Inter itself), no images from other sites. Pixels' own illustrations (`https://pixels.kejar.id/illustrations/…`) are fine.

### 5. Check

1. Run `bun run check` and fix what `prototype-check` reports.
2. Re-read each state against its guides: every Pixels part keeps its keyboard behaviour and visible focus, status isn't shown by colour alone, and long Indonesian labels still fit.
3. Ask the user to open the file in their browser (double-click it, or tell them the path) and click through every state, on a narrow window too and with **Tema gelap**. Apply their changes.

### 6. Save

1. Commit on the spec's branch: `git add content/` then `git commit -m "Spec NNN: prototype"`.
2. Ask before pushing. If the branch already has an MR, `git push` adds the prototype to it; otherwise push as `/to-spec` does, with `-o merge_request.create`. If the push is refused for login, handle it as `/to-spec` says.
3. Tell the user, in plain words: which states the prototype shows, anything that is "not final in Pixels yet", and that reviewers can link straight to a state with `#keadaan=<id>` at the end of the address.
