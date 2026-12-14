# prd.md template

Write the whole file in Indonesian except the frontmatter keys. Domain terms exactly as `content/CONTEXT.md` writes them. Keep the five headings and their order: the site and the developers rely on them.

```md
---
id: NNN
title: <judul singkat, hasil yang didapat pengguna>
initiative: <kebab-case>
status: draft
owner: <gitlab username>
repos: [<repo>, <repo>]
---

## Masalah

<Masalah yang dihadapi pengguna, dari sudut pandang mereka. Siapa, dalam situasi apa, dan apa akibatnya sekarang.>

## Solusi

<Solusinya, dari sudut pandang pengguna: apa yang bisa mereka lakukan setelah fitur ini ada. Tanpa detail teknis.>

## Cerita pengguna

1. Sebagai <aktor>, saya ingin <kemampuan>, agar <manfaat>.
2. …

## Di luar cakupan

- <Hal yang sengaja tidak dikerjakan di spec ini, dan alasannya bila tidak jelas.>

## Catatan lanjutan

<Opsional. Tautan ke spec terkait, ADR, atau pertanyaan yang masih terbuka.>
```

## Rules

- **User stories are the heart of the spec.** A long, numbered list that covers every part of the feature, including empty states, errors and permissions ("Sebagai Guru, saya ingin melihat pesan jelas saat belum ada Siswa di kelas, agar saya tahu harus menambah Siswa dulu."). The prototype gets one state per situation the stories name, and developers slice their work from them.
- **The actor is a domain term**: **Guru**, **Siswa**, **Wali**, … never "pengguna" when a precise term exists.
- **Numbers are permanent.** Once the spec is approved, issues and amendments refer to "cerita 4". Add new stories at the end; don't renumber.
- **No implementation decisions, file paths or code.** No API shapes, tables or modules: those are `eng.md`.
- **One spec = one feature**: a user outcome that is prototyped, reviewed and approved together. If the stories split into two outcomes that could ship separately, suggest two specs.
- Leave out *Catatan lanjutan* when there's nothing to say.
