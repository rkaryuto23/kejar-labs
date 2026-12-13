// Compares each spec's status on the branch with its status on the base (main) — design §4.
// Specs are matched by number, so renaming a slug is not a delete + create.

import type { FileReport } from "./check-specs";
import { type SpecFile, specNumber } from "./specs";
import type { Status } from "./frontmatter";
import { deletionProblem, readStatus, transitionProblem } from "./status";

/** A spec whose stored status differs between main and the branch. */
export interface StatusMove {
  file: string; // the branch's prd.md
  from: Status | null; // null: new spec, or no readable status on main
  to: Status;
}

function byNumber(specs: SpecFile[]): Map<string, SpecFile> {
  const map = new Map<string, SpecFile>();
  for (const spec of specs) {
    const number = specNumber(spec.folder);
    // Duplicate numbers are spec-id-unique's job; keep the first here.
    if (number && !map.has(number)) map.set(number, spec);
  }
  return map;
}

export function checkTransitions(base: SpecFile[], head: SpecFile[]): FileReport[] {
  const before = byNumber(base);
  const after = byNumber(head);
  const reports: FileReport[] = [];

  for (const [number, spec] of after) {
    if (spec.markdown === null) continue;
    const newStatus = readStatus(spec.markdown);
    if (newStatus === null) continue; // the schema check already reports a missing or bad status
    const old = before.get(number)?.markdown;
    // A spec on main without a readable status is treated as new.
    const problem = transitionProblem(old ? readStatus(old) : null, newStatus);
    if (problem) reports.push({ file: spec.file, problems: [problem] });
  }

  for (const [number, spec] of before) {
    if (after.has(number) || spec.markdown === null) continue;
    const problem = deletionProblem(readStatus(spec.markdown));
    if (problem) reports.push({ file: spec.file, problems: [problem] });
  }

  return reports.sort((a, b) => a.file.localeCompare(b.file));
}

/** Every spec whose status the branch changes, matched by number. Deleted specs aren't moves. */
export function statusMoves(base: SpecFile[], head: SpecFile[]): StatusMove[] {
  const before = byNumber(base);
  const moves: StatusMove[] = [];
  for (const [number, spec] of byNumber(head)) {
    const to = spec.markdown === null ? null : readStatus(spec.markdown);
    if (to === null) continue;
    const old = before.get(number)?.markdown;
    const from = old ? readStatus(old) : null;
    if (from !== to) moves.push({ file: spec.file, from, to });
  }
  return moves.sort((a, b) => a.file.localeCompare(b.file));
}
