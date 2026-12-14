// Rules for .claude/skills/<name>/ (issue 12). Pure: the file system is passed in.
// The CLI lives in ../skills-check.ts.

import { posix } from "node:path";
import { extractFrontmatter } from "./frontmatter";

export const SKILLS_DIR = ".claude/skills";

const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface SkillFolder {
  /** Folder name under .claude/skills/, e.g. "grill-with-docs". */
  name: string;
  /** Markdown files in the folder, keyed by path relative to the repo root. */
  markdown: Map<string, string>;
}

export interface SkillReport {
  skill: string;
  problems: string[];
}

/**
 * Checks one skill folder.
 * @param exists tells whether a repo-relative path exists (file or folder)
 */
export function checkSkill(folder: SkillFolder, exists: (repoPath: string) => boolean): string[] {
  const problems: string[] = [];
  const skillPath = `${SKILLS_DIR}/${folder.name}/SKILL.md`;
  const skillMd = folder.markdown.get(skillPath);

  if (!SKILL_NAME.test(folder.name)) {
    problems.push(`folder name "${folder.name}" must be lowercase words joined by hyphens (it becomes the /command).`);
  }

  if (skillMd === undefined) {
    problems.push("has no SKILL.md.");
  } else {
    problems.push(...checkFrontmatter(folder.name, skillMd));
  }

  for (const [file, text] of folder.markdown) {
    for (const target of brokenLinks(file, text, exists)) {
      problems.push(`${posix.basename(file)} links to ${target}, which doesn't exist.`);
    }
  }
  return problems;
}

function checkFrontmatter(folderName: string, skillMd: string): string[] {
  const yaml = extractFrontmatter(skillMd);
  if (yaml === null) {
    return ["SKILL.md has no frontmatter: it must start with a --- block holding name and description."];
  }
  let data: unknown;
  try {
    data = Bun.YAML.parse(yaml);
  } catch (error) {
    return [`SKILL.md frontmatter is not valid YAML: ${(error as Error).message}`];
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return ["SKILL.md frontmatter must be a set of key: value lines."];
  }
  const fields = data as Record<string, unknown>;
  const problems: string[] = [];
  if (fields.name !== folderName) {
    problems.push(
      fields.name === undefined
        ? `SKILL.md has no name; it must be "${folderName}", the folder's name.`
        : `SKILL.md name is "${String(fields.name)}" but the folder is "${folderName}"; they must match.`,
    );
  }
  if (typeof fields.description !== "string" || fields.description.trim() === "") {
    problems.push("SKILL.md has no description; Claude uses it to decide when the skill applies.");
  }
  return problems;
}

/** Relative link targets in `text` (a file at repo path `file`) that don't exist. Code is skipped. */
export function brokenLinks(file: string, text: string, exists: (repoPath: string) => boolean): string[] {
  const prose = text.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
  const broken: string[] = [];
  for (const match of prose.matchAll(/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    const target = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#")) continue;
    const path = decodeURI(target.split("#")[0]);
    const resolved = path.startsWith("/") ? path.slice(1) : posix.normalize(posix.join(posix.dirname(file), path));
    if (resolved.startsWith("..") || !exists(resolved)) broken.push(target);
  }
  return broken;
}

export function formatSkillReports(reports: SkillReport[]): string {
  return reports
    .map((report) => [`${SKILLS_DIR}/${report.skill}/`, ...report.problems.map((p) => `  - ${p}`)].join("\n"))
    .join("\n\n");
}
