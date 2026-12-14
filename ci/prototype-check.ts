// CI job `prototype-check`: every spec's prototype/index.html links Pixels' stylesheet, loads
// nothing else from the network, is in Indonesian and has a state switcher (design §7, issue 14),
// and uses only class names Pixels or the page itself defines (issue 19).
//
// Usage: bun ci/prototype-check.ts [repo-root]
// Reads Pixels' stylesheet and demo page (or the files in PIXELS_CSS and PIXELS_HTML). If it can't,
// class names aren't checked (a Pixels outage mustn't block MRs) and the job says so.

import { formatReports } from "./lib/check-specs";
import { loadPixelsClasses } from "./lib/pixels-classes";
import { runPrototypeCheck } from "./lib/read-prototypes";

const root = process.argv[2] ?? process.cwd();
const pixels = await loadPixelsClasses();
const { reports, warnings, checked } = await runPrototypeCheck(root, pixels);
if (!pixels.ok && checked > 0) console.log(`prototype-check: class names not checked (${pixels.message}).`);
if (warnings.length) {
  console.log(formatReports(warnings));
  console.log(`\nprototype-check: ${warnings.length} approved prototype(s) name classes Pixels no longer defines (warning only).\n`);
}

if (reports.length === 0) {
  console.log(`prototype-check: ${checked} prototype(s) are valid.`);
  process.exit(0);
}

console.error(formatReports(reports));
console.error(`\nprototype-check: ${reports.length} prototype(s) with problems. See docs/design.md §7.`);
process.exit(1);
