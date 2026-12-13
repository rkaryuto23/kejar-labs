// CI job `frontmatter-check`: validates every content/specs/*/prd.md (schema, design §3.2)
// and that each status change is a legal move compared with main (design §4).
//
// Usage: bun ci/frontmatter-check.ts [--base <git-ref>] [repo-root]

import { formatReports, runFrontmatterCheck } from "./lib/check-specs";
import { parseArgs } from "./lib/cli-base";

const { root, baseRef } = parseArgs("frontmatter-check", "status changes", process.argv.slice(2));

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
