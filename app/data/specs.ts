// Reads specs for the site through ci/lib, so the site and frontmatter-check agree on what a spec is
// (ADR 0003). Runs under Bun, in the data step; never imported by pages.

import { extractFrontmatter, validateSpec } from "../../ci/lib/frontmatter";
import { readWorkingTree, specNumber, type SpecFile } from "../../ci/lib/specs";
import { readStatus } from "../../ci/lib/status";
import type { SpecRow } from "./types";

/** One list row per spec folder. An invalid spec is still listed, with its problems and what could be read. */
export function toRow(spec: SpecFile): SpecRow {
  const number = specNumber(spec.folder);
  if (spec.markdown === null) {
    return blank(spec.folder, number, ["the folder has no prd.md"]);
  }
  const result = validateSpec(spec.folder, spec.markdown);
  if (result.ok) {
    const { title, status, owner, initiative, repos } = result.frontmatter;
    return { folder: spec.folder, number, title, status, owner, initiative, repos, problems: [] };
  }
  return { ...bestEffort(spec.folder, number, spec.markdown), problems: result.problems };
}

export function readSpecs(root: string): SpecRow[] {
  return readWorkingTree(root)
    .map(toRow)
    .sort((a, b) => (a.number ?? "999").localeCompare(b.number ?? "999") || a.folder.localeCompare(b.folder));
}

function blank(folder: string, number: string | null, problems: string[]): SpecRow {
  return { folder, number, title: folder, status: null, owner: null, initiative: null, repos: [], problems };
}

/** What can still be shown from a spec whose frontmatter is invalid. */
function bestEffort(folder: string, number: string | null, markdown: string): Omit<SpecRow, "problems"> {
  const row = blank(folder, number, []);
  const yaml = extractFrontmatter(markdown);
  if (yaml === null) return row;
  let data: Record<string, unknown> = {};
  try {
    const parsed = Bun.YAML.parse(yaml);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
  } catch {
    return row;
  }
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
  return {
    ...row,
    title: text(data.title) ?? folder,
    status: readStatus(markdown),
    owner: text(data.owner),
    initiative: text(data.initiative),
    repos: Array.isArray(data.repos) ? data.repos.filter((repo): repo is string => typeof repo === "string") : [],
  };
}
