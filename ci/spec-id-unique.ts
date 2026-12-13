// CI job `spec-id-unique` (issue 04): no two spec folders share a number, and a branch can't
// take a number that main gave to another spec after the branch started (design §3.2).
//
// Usage: bun ci/spec-id-unique.ts [--base <git-ref>] [repo-root]

import { formatReports } from "./lib/check-specs";
import { parseArgs } from "./lib/cli-base";
import { checkSpecIds } from "./lib/spec-ids";
import { mergeBase } from "./lib/git";
import { listAtRef, listWorkingTree } from "./lib/specs";

const { root, baseRef } = parseArgs("spec-id-unique", "spec numbers", process.argv.slice(2));

const head = listWorkingTree(root);
// Without a base, only duplicates within the branch are checked.
const base = baseRef === null ? [] : listAtRef(root, baseRef);
const start = baseRef === null ? [] : listAtRef(root, mergeBase(root, baseRef));

const reports = checkSpecIds({ base, mergeBase: start, head });

if (reports.length === 0) {
  console.log("spec-id-unique: every spec number is unique.");
  process.exit(0);
}

console.error(formatReports(reports));
console.error(`\nspec-id-unique: ${reports.length} spec folder(s) need a new number. See docs/design.md §3.2.`);
process.exit(1);
