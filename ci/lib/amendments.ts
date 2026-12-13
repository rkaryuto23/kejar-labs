// Amendments (design §4.1, issue 08): an MR that changes what users see of a spec that is
// already approved or later, meaning its prd.md (other than the status line) or its prototype/.
// eng.md-only changes are normal tech changes, not amendments.
//
// Content is compared between where the branch started (merge base) and the branch, by spec
// number and path inside the spec folder. So a slug rename alone isn't an amendment, and a stale
// branch isn't blamed for changes main made after it started. Whether a spec is locked comes
// from main's tip and the merge base: approved on either counts.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { Status } from "./frontmatter";
import { git, mergeBase } from "./git";
import { readAtRef, specNumber } from "./specs";
import { isLocked, readStatus } from "./status";

const SPECS_DIR = "content/specs";

/** What users see of one spec: prd.md without its status line, and the prototype's files. */
export interface SpecContent {
  folder: string;
  prd: string | null; // with the frontmatter status line blanked
  prototype: Map<string, string>; // path inside prototype/ → content hash
}

export type Snapshot = Map<string, SpecContent>; // spec number → content

export interface Amendment {
  number: string;
  folder: string; // on the branch
  status: Status; // the locked status that makes this an amendment
  changes: string[]; // repo-relative paths on the branch (or main's path for a removed file)
}

/** Blanks the frontmatter `status:` line, so a release move alone doesn't look like a content change. */
export function withoutStatus(markdown: string): string {
  const text = markdown.replace(/\r\n/g, "\n");
  const match = text.match(/^(\uFEFF?---\n)([\s\S]*?\n?)(---(?:\n|$))/);
  if (!match) return text;
  return match[1] + match[2].replace(/^status:.*$/m, "status:") + match[3] + text.slice(match[0].length);
}

export function findAmendments(
  start: Snapshot,
  head: Snapshot,
  lockedOnMain: Map<string, Status>, // spec number → status, for specs at approved or later on main's tip or the merge base
): Amendment[] {
  const amendments: Amendment[] = [];

  for (const [number, status] of lockedOnMain) {
    const before = start.get(number);
    const after = head.get(number);
    if (!after) continue; // deleting a locked spec is frontmatter-check's to reject
    const changes: string[] = [];
    const base = `${SPECS_DIR}/${after.folder}`;

    if ((before?.prd ?? null) !== after.prd) changes.push(`${base}/prd.md`);

    const paths = new Set([...(before?.prototype.keys() ?? []), ...after.prototype.keys()]);
    for (const path of [...paths].sort()) {
      if (before?.prototype.get(path) !== after.prototype.get(path)) changes.push(`${base}/prototype/${path}`);
    }

    if (changes.length > 0) amendments.push({ number, folder: after.folder, status, changes });
  }

  return amendments.sort((a, b) => a.number.localeCompare(b.number));
}

// --- Reading snapshots ---------------------------------------------------------------------

function blank(folder: string): SpecContent {
  return { folder, prd: null, prototype: new Map() };
}

/** Spec contents at a git ref. */
export function snapshotAtRef(root: string, ref: string): Snapshot {
  const tree = git(root, ["ls-tree", "-r", ref, "--", `${SPECS_DIR}/`]);
  if (!tree.ok) throw new Error(`can't read ${SPECS_DIR} at ${ref}`);
  const snapshot: Snapshot = new Map();

  for (const line of tree.stdout.split("\n").filter(Boolean)) {
    const [meta, path] = line.split("\t");
    const hash = meta.split(" ")[2];
    const [, , folder, ...rest] = path.split("/");
    const number = folder ? specNumber(folder) : null;
    if (!number || rest.length === 0) continue;
    const spec = snapshot.get(number) ?? blank(folder);
    if (spec.folder !== folder) continue; // a duplicate number: spec-id-unique reports it
    snapshot.set(number, spec);

    const inner = rest.join("/");
    if (inner === "prd.md") {
      const show = git(root, ["show", `${ref}:${path}`]);
      if (show.ok) spec.prd = withoutStatus(show.stdout);
    } else if (rest[0] === "prototype" && rest.length > 1) {
      spec.prototype.set(rest.slice(1).join("/"), hash);
    }
  }
  return snapshot;
}

function listFiles(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

/** Spec contents in the working tree. Hashes match git's, so they compare with snapshotAtRef. */
export function snapshotWorkingTree(root: string): Snapshot {
  const snapshot: Snapshot = new Map();
  let folders: string[];
  try {
    folders = readdirSync(join(root, SPECS_DIR)).sort();
  } catch {
    return snapshot;
  }

  const prototypeFiles: { spec: SpecContent; inner: string; path: string }[] = [];
  for (const folder of folders) {
    const number = specNumber(folder);
    const dir = join(root, SPECS_DIR, folder);
    if (!number || snapshot.has(number) || !statSync(dir).isDirectory()) continue;
    const spec = blank(folder);
    snapshot.set(number, spec);
    try {
      spec.prd = withoutStatus(readFileSync(join(dir, "prd.md"), "utf8"));
    } catch {
      // no prd.md: the schema check reports it
    }
    for (const path of listFiles(join(dir, "prototype"))) {
      prototypeFiles.push({ spec, inner: relative(join(dir, "prototype"), path).split("\\").join("/"), path });
    }
  }

  if (prototypeFiles.length > 0) {
    // One git call for every file; hash-object applies .gitattributes, as a commit would.
    const result = Bun.spawnSync(["git", "hash-object", "--stdin-paths"], {
      cwd: root,
      stdin: new TextEncoder().encode(prototypeFiles.map((f) => f.path).join("\n") + "\n"),
      stdout: "pipe",
      stderr: "pipe",
    });
    if (result.exitCode !== 0) throw new Error("can't hash prototype files");
    const hashes = result.stdout.toString().trim().split("\n");
    prototypeFiles.forEach((file, i) => file.spec.prototype.set(file.inner, hashes[i]));
  }
  return snapshot;
}

/** Specs at approved or later in any of the given snapshots (e.g. main's tip and the merge base). */
export function lockedSpecs(...lists: { folder: string; markdown: string | null }[][]): Map<string, Status> {
  const locked = new Map<string, Status>();
  for (const list of lists) {
    for (const spec of list) {
      const number = specNumber(spec.folder);
      const status = spec.markdown === null ? null : readStatus(spec.markdown);
      if (number && status && isLocked(status) && !locked.has(number)) locked.set(number, status);
    }
  }
  return locked;
}

/** The amendments the branch in `root` makes, compared with `baseRef` (main's tip). */
export function detectAmendments(root: string, baseRef: string): Amendment[] {
  const start = mergeBase(root, baseRef);
  return findAmendments(
    snapshotAtRef(root, start),
    snapshotWorkingTree(root),
    lockedSpecs(readAtRef(root, baseRef), readAtRef(root, start)),
  );
}
