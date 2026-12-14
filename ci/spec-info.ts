// Prints one spec's facts as JSON, for skills (/to-eng, /to-tickets).
//
// Usage: bun ci/spec-info.ts <number> [repo-root]
//   From a code repo: bun ../kejar-lab/ci/spec-info.ts 007 ../kejar-lab

import { specInfo } from "./lib/spec-info";

const [number, root = process.cwd()] = process.argv.slice(2);
if (!number) {
  console.error("Usage: bun ci/spec-info.ts <number> [repo-root]");
  process.exit(2);
}
const lookup = specInfo(root, number);
if (!lookup.ok) {
  console.error(`spec-info: ${lookup.message}`);
  process.exit(1);
}
console.log(JSON.stringify(lookup.spec, null, 2));
