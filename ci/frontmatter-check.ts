// CI job `frontmatter-check`: validates every content/specs/*/prd.md (schema, design §3.2)
// and that each status change is a legal move compared with main (design §4).
//
// Usage: bun ci/frontmatter-check.ts [--base <git-ref>] [repo-root]

import { resolveBaseRef } from "./lib/base-ref";
import { formatReports, runFrontmatterCheck } from "./lib/check-specs";
import { refExists } from "./lib/specs";

const args = process.argv.slice(2);
const baseFlag = args.indexOf("--base");
const cliBase = baseFlag >= 0 ? args.splice(baseFlag, 2)[1] : undefined;
const root = args[0] ?? process.cwd();

const base = resolveBaseRef(process.env, cliBase);
let baseRef: string | null = null;

if (base.kind === "none") {
  console.log(`frontmatter-check: not checking status changes — ${base.reason}.`);
} else if (refExists(root, base.ref)) {
  baseRef = base.ref;
  console.log(`frontmatter-check: comparing status changes with ${base.ref} (${base.reason}).`);
} else if (base.required) {
  console.error(
    `frontmatter-check: can't find ${base.ref} (${base.reason}) to compare status changes with. ` +
      "In CI, make sure the job fetches it.",
  );
  process.exit(2);
} else {
  console.log(`frontmatter-check: ${base.ref} not found, so status changes are not checked (${base.reason}).`);
}

const reports = runFrontmatterCheck(root, baseRef);

if (reports.length === 0) {
  console.log("frontmatter-check: all spec frontmatter is valid.");
  process.exit(0);
}

const problemCount = reports.reduce((sum, report) => sum + report.problems.length, 0);
console.error(formatReports(reports));
console.error(
  `\nfrontmatter-check: ${problemCount} problem(s) in ${reports.length} file(s). ` +
    "See docs/design.md §3.2 (frontmatter) and §4 (status changes).",
);
process.exit(1);
