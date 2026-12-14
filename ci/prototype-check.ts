// CI job `prototype-check`: every spec's prototype/index.html links Pixels' stylesheet, loads
// nothing else from the network, is in Indonesian and has a state switcher (design §7, issue 14).
//
// Usage: bun ci/prototype-check.ts [repo-root]

import { formatReports } from "./lib/check-specs";
import { runPrototypeCheck } from "./lib/read-prototypes";

const root = process.argv[2] ?? process.cwd();
const { reports, checked } = await runPrototypeCheck(root);

if (reports.length === 0) {
  console.log(`prototype-check: ${checked} prototype(s) are valid.`);
  process.exit(0);
}

console.error(formatReports(reports));
console.error(`\nprototype-check: ${reports.length} prototype(s) with problems. See docs/design.md §7.`);
process.exit(1);
