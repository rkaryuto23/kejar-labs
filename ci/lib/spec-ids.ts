// spec-id-unique (issue 04): each spec number is used by one folder only, and a branch can't
// take a number that main gave to another spec after the branch started.
//
// Why three snapshots: in an MR pipeline the branch doesn't contain the spec that another MR
// just merged. Comparing only main's tip with the branch, "005-a on main, 005-b on the branch"
// looks exactly like a slug rename. The merge base tells them apart: a rename keeps a number
// the branch already had when it started; a collision is a number that is new on the branch
// and also new on main.

import type { FileReport } from "./check-specs";
import { specNumber } from "./specs";

export interface SpecIdSnapshots {
  base: string[]; // spec folders on the target branch's tip (main)
  mergeBase: string[]; // spec folders where the branch started
  head: string[]; // spec folders on the branch
}

function groupByNumber(folders: string[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const folder of folders) {
    const number = specNumber(folder);
    if (number) groups.set(number, [...(groups.get(number) ?? []), folder]);
  }
  return groups;
}

/** The lowest number above every number used anywhere, 3 digits. */
export function nextFreeNumber(...folderLists: string[][]): string {
  const used = folderLists.flat().map(specNumber).filter((n): n is string => n !== null).map(Number);
  const next = used.length === 0 ? 1 : Math.max(...used) + 1;
  return String(next).padStart(3, "0");
}

const path = (folder: string) => `content/specs/${folder}/`;

export function checkSpecIds({ base, mergeBase, head }: SpecIdSnapshots): FileReport[] {
  const next = nextFreeNumber(base, mergeBase, head);
  if (next.length > 3) {
    // 999 is taken; the folder contract allows 3 digits only. Not reachable in practice.
    return [{ file: "content/specs/", problems: ["every 3-digit spec number is used; the numbering scheme needs revisiting"] }];
  }
  const onBase = groupByNumber(base);
  const atStart = groupByNumber(mergeBase);
  const reports: FileReport[] = [];

  for (const [number, folders] of groupByNumber(head)) {
    if (folders.length > 1) {
      for (const folder of folders) {
        const others = folders.filter((f) => f !== folder).join(", ");
        reports.push({
          file: path(folder),
          problems: [
            `spec number ${number} is also used by ${others}; give all but one of them a new number (next free: ${next})`,
          ],
        });
      }
      continue;
    }

    const [folder] = folders;
    const taken = onBase.get(number)?.filter((f) => f !== folder) ?? [];
    if (atStart.has(number) || taken.length === 0) continue; // the branch's own number, or nobody else's

    reports.push({
      file: path(folder),
      problems: [
        `spec number ${number} was taken on main by ${taken.join(", ")} after this branch started; ` +
          `renumber this spec to ${next} (folder and "id"), the next free number`,
      ],
    });
  }

  return reports.sort((a, b) => a.file.localeCompare(b.file));
}
