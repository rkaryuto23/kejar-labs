// The site's data, as the data step writes it (app/scripts/build-data.ts) and the pages read it.
// Types only: pages import this under Next.js, where Bun's APIs (used by ci/lib) aren't available.

export const STAGES = ["draft", "in-review", "approved", "staging", "internal", "public"] as const;
export type Stage = (typeof STAGES)[number];

export interface SpecRow {
  folder: string; // e.g. "001-pemilihan-siswa-jadwal"
  number: string | null; // "001", or null when the folder isn't numbered
  title: string; // from frontmatter; the folder name when it can't be read
  status: Stage | null; // null when prd.md has no readable status
  owner: string | null;
  initiative: string | null;
  repos: string[];
  problems: string[]; // frontmatter-check's problems; empty when the spec is valid
}

export interface SiteData {
  source: "content" | "fixtures";
  builtAt: string; // ISO time the data step ran
  specs: SpecRow[];
}
