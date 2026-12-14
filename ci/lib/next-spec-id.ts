// The number a new spec should take (issue 13): the lowest number above every number used on
// main and in this working tree. The same rule spec-id-unique uses, so /to-spec never guesses.

import { git, refExists } from "./git";
import { listAtRef, listWorkingTree } from "./specs";
import { nextFreeNumber } from "./spec-ids";

export interface NextSpecId {
  number: string;
  /** Plain-language notes for the person, e.g. that main couldn't be read. */
  notes: string[];
}

export function nextSpecId(root: string, options: { base?: string; fetch?: boolean } = {}): NextSpecId {
  const base = options.base ?? "origin/main";
  const notes: string[] = [];

  if (options.fetch) {
    const [remote, ...branch] = base.split("/");
    const fetched = branch.length > 0 && git(root, ["fetch", "--quiet", remote, branch.join("/")]).ok;
    if (!fetched) notes.push(`couldn't fetch ${base}, so the number is based on the last copy this computer has.`);
  }

  const local = listWorkingTree(root);
  if (!refExists(root, base)) {
    notes.push(
      `${base} not found, so only the specs in this folder were counted. ` +
        "Another spec may already have this number; CI (spec-id-unique) will say so.",
    );
    return { number: nextFreeNumber(local), notes };
  }
  return { number: nextFreeNumber(listAtRef(root, base), local), notes };
}
