// CI job `skills-check`: every folder in .claude/skills/ is a loadable skill (issue 12).
//
// Usage: bun ci/skills-check.ts [repo-root]

import { readSkills, runSkillsCheck } from "./lib/read-skills";
import { formatSkillReports, SKILLS_DIR } from "./lib/skills";

const root = process.argv[2] ?? process.cwd();
const reports = runSkillsCheck(root);

if (reports.length === 0) {
  console.log(`skills-check: ${readSkills(root).length} skill(s) in ${SKILLS_DIR}/ are valid.`);
  process.exit(0);
}

console.error(formatSkillReports(reports));
console.error(`\nskills-check: ${reports.length} skill(s) with problems. See docs/issues/12-skills-foundation-grill-with-docs.md.`);
process.exit(1);
