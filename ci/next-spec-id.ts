// Prints the number the next new spec should take, e.g. "006" (used by /to-spec).
// Notes go to stderr, so `$(bun ci/next-spec-id.ts)` captures the number alone.
//
// Usage: bun ci/next-spec-id.ts [--fetch] [--base <git-ref>] [repo-root]
//   --fetch   update the base ref from the remote first (default base: origin/main)

import { nextSpecId } from "./lib/next-spec-id";

const args = process.argv.slice(2);
const fetch = args.includes("--fetch");
const rest = args.filter((arg) => arg !== "--fetch");
const flag = rest.indexOf("--base");
const base = flag >= 0 ? rest.splice(flag, 2)[1] : undefined;
const root = rest[0] ?? process.cwd();

const { number, notes } = nextSpecId(root, { base, fetch });
for (const note of notes) console.error(`next-spec-id: ${note}`);
if (number.length > 3) {
  console.error("next-spec-id: every 3-digit spec number is used; the numbering scheme needs revisiting.");
  process.exit(2);
}
console.log(number);
