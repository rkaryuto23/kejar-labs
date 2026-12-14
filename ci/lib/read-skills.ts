// Reads .claude/skills/ from the working tree for skills-check.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { checkSkill, SKILLS_DIR, type SkillFolder, type SkillReport } from "./skills";

export function readSkills(root: string): SkillFolder[] {
  const dir = join(root, SKILLS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => ({ name, markdown: readMarkdown(root, join(dir, name)) }));
}

function readMarkdown(root: string, dir: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".md")) files.set(relative(root, path).split(sep).join("/"), readFileSync(path, "utf8"));
    }
  };
  walk(dir);
  return files;
}

export function runSkillsCheck(root: string): SkillReport[] {
  const exists = (repoPath: string) => {
    try {
      statSync(join(root, repoPath));
      return true;
    } catch {
      return false;
    }
  };
  return readSkills(root)
    .map((skill) => ({ skill: skill.name, problems: checkSkill(skill, exists) }))
    .filter((report) => report.problems.length > 0);
}
