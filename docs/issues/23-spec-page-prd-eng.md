# 23 — Spec page: PRD and Eng tabs

**Type:** AFK · **Labels:** `phase::4`, `afk`

## What to build

`/specs/NNN-slug/` shows a spec's PRD, and `/specs/NNN-slug/eng` its `eng.md`, with tabs as real paths. Markdown is rendered at build time with remark/rehype (GFM), mapped to Pixels components and typography. Design §9.

## Acceptance criteria

- [ ] One static page per spec and tab (`generateStaticParams`); tabs `PRD` · `Prototipe` · `Eng` · `Tiket` · `Riwayat` use Pixels `tabs`, each a link to its path; tabs without content yet say so
- [ ] Header shows title, ID, status, initiative, owner, repos from frontmatter
- [ ] Markdown → Pixels: tables → `table`, code → `code-block`, links → `link`, blockquotes → `info-box`; headings and text follow Pixels typography; no Markdown parsing in the browser
- [ ] A spec without `eng.md` shows an empty state on the Eng tab
- [ ] Spec list rows link to the spec page
- [ ] Tests cover the Markdown mapping on fixture content

## Blocked by

22
