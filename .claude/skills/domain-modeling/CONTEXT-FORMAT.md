# CONTEXT.md Format

## Structure

```md
# CONTEXT — Glossary

Shared vocabulary for product and tech. Domain terms stay in Indonesian with an English gloss. Grows as specs need it.

## Sekolah

**Guru** (teacher):
A person who teaches one or more **Kelas** and takes their **Absensi**.
_Avoid_: pengajar, teacher

**Siswa** (student):
A person enrolled in one **Kelas** for a **Semester**.
_Avoid_: murid, student, pelajar

**Wali** (parent or guardian):
The adult who receives a **Siswa**'s **Rapor**.
_Avoid_: orang tua, parent
```

## Rules

- **Term in Indonesian, gloss in English.** Write the term as it appears in the product, then its English meaning in brackets. The definition itself is in English, so both teams read it the same way.
- **Be opinionated.** When multiple words exist for the same concept, pick the best one and list the others under `_Avoid_`, English words included.
- **Keep definitions tight.** One or two sentences max. Define what it IS, not what it does.
- **Bold other glossary terms inside a definition.** When a definition mentions another term, write it as `**Kelas**`, and let the sentence around it say how the two relate.
- **Only include terms specific to Kejar.** General product or programming words (login, timeout, dashboard) don't belong, even if the product uses them a lot.
- **Group terms under subheadings** when natural clusters emerge (for example Sekolah, Penilaian, Jadwal). A flat list is fine while there are few terms.
- **The site links terms to specs.** Keep each term's bold name exactly as specs write it, so the glossary page can find it.
