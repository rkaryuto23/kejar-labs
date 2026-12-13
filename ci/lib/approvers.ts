// .gitlab/approvers.yml: who belongs to each approver group (ADR 0001, design §6).
// Pure: takes the file's text, returns the groups or the problems with it.

import { GITLAB_USERNAME } from "./frontmatter";

export const APPROVER_GROUPS = ["product_lead", "tech", "release", "product"] as const;
export type ApproverGroup = (typeof APPROVER_GROUPS)[number];
export type Approvers = Record<ApproverGroup, string[]>;

export const APPROVERS_FILE = ".gitlab/approvers.yml";

export type ApproversResult = { ok: true; approvers: Approvers } | { ok: false; problems: string[] };

export function parseApprovers(yaml: string): ApproversResult {
  let data: unknown;
  try {
    data = Bun.YAML.parse(yaml);
  } catch (error) {
    return { ok: false, problems: [`isn't valid YAML: ${(error as Error).message}`] };
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, problems: [`must map each group (${APPROVER_GROUPS.join(", ")}) to a list of GitLab usernames`] };
  }

  const record = data as Record<string, unknown>;
  const problems: string[] = [];

  for (const key of Object.keys(record)) {
    if (!(APPROVER_GROUPS as readonly string[]).includes(key)) {
      problems.push(`"${key}" isn't an approver group; the groups are ${APPROVER_GROUPS.join(", ")}`);
    }
  }

  const approvers = {} as Approvers;
  for (const group of APPROVER_GROUPS) {
    const value = record[group];
    if (value === undefined || value === null) {
      problems.push(`"${group}" is missing; list at least one GitLab username`);
      continue;
    }
    if (!Array.isArray(value)) {
      problems.push(`"${group}" must be a list, e.g. ${group}: [username]`);
      continue;
    }
    if (value.length === 0) {
      problems.push(`"${group}" is empty; list at least one GitLab username`);
      continue;
    }
    const bad = value.filter((name) => typeof name !== "string" || !GITLAB_USERNAME.test(name));
    if (bad.length > 0) {
      problems.push(`"${group}" has entries that aren't GitLab usernames: ${bad.map((b) => JSON.stringify(b)).join(", ")}`);
      continue;
    }
    // GitLab usernames are case-insensitive.
    approvers[group] = [...new Set((value as string[]).map((name) => name.toLowerCase()))];
  }

  return problems.length > 0 ? { ok: false, problems } : { ok: true, approvers };
}
