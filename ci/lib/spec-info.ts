// One spec's facts, for skills that work on an existing spec (/to-eng, /to-tickets; issue 15).
// Read from the working tree, so a spec added on the current branch counts.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { STORED_STATUSES, type Status, validateSpec } from "./frontmatter";
import { readWorkingTree, specNumber } from "./specs";

export interface SpecInfo {
  number: string;
  folder: string; // repo-relative, e.g. content/specs/001-pemilihan-siswa-jadwal
  title: string | null;
  status: Status | null;
  owner: string | null;
  repos: string[];
  hasEng: boolean;
  hasPrototype: boolean;
  /** frontmatter-check's problems with prd.md, if any */
  problems: string[];
}

export type SpecLookup = { ok: true; spec: SpecInfo } | { ok: false; message: string };

/** Finds spec `number` ("7", "07" and "007" all work). */
export function specInfo(root: string, number: string): SpecLookup {
  if (!/^\d{1,3}$/.test(number)) return { ok: false, message: `"${number}" isn't a spec number; give it as e.g. 007.` };
  const wanted = number.padStart(3, "0");
  const specs = readWorkingTree(root);
  const matches = specs.filter((s) => specNumber(s.folder) === wanted);
  if (matches.length === 0) {
    const known = specs.map((s) => s.folder).join(", ") || "none";
    return { ok: false, message: `no spec ${wanted} in content/specs/ (specs here: ${known}). Is kejar-lab up to date?` };
  }
  if (matches.length > 1) {
    return { ok: false, message: `spec number ${wanted} is used by ${matches.map((m) => m.folder).join(" and ")}; spec-id-unique must be fixed first.` };
  }
  const [spec] = matches;
  const folder = `content/specs/${spec.folder}`;
  const base = { number: wanted, folder, hasEng: existsSync(join(root, folder, "eng.md")), hasPrototype: existsSync(join(root, folder, "prototype/index.html")) };
  if (spec.markdown === null) {
    return { ok: true, spec: { ...base, title: null, status: null, owner: null, repos: [], problems: ["has no prd.md"] } };
  }
  const result = validateSpec(spec.folder, spec.markdown);
  if (result.ok) {
    const { title, status, owner, repos } = result.frontmatter;
    return { ok: true, spec: { ...base, title, status, owner, repos, problems: [] } };
  }
  return { ok: true, spec: { ...base, title: null, status: null, owner: null, repos: [], problems: result.problems } };
}

/** True when `status` is `minimum` or further along the lifecycle. */
export function atLeast(status: Status | null, minimum: Status): boolean {
  return status !== null && STORED_STATUSES.indexOf(status) >= STORED_STATUSES.indexOf(minimum);
}
