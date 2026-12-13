// Frontmatter contract for content/specs/NNN-slug/prd.md (design §3.2).
// Pure functions only: no file system, no process exit. The CLI lives in ../frontmatter-check.ts.

export const STORED_STATUSES = [
  "draft",
  "in-review",
  "approved",
  "staging",
  "internal",
  "public",
] as const;

export type Status = (typeof STORED_STATUSES)[number];

export const REQUIRED_FIELDS = ["id", "title", "initiative", "status", "owner", "repos"] as const;

export interface Frontmatter {
  id: string; // always the raw 3-digit text, e.g. "001"
  title: string;
  initiative: string;
  status: Status;
  owner: string;
  repos: string[];
}

export type ValidationResult =
  | { ok: true; frontmatter: Frontmatter }
  | { ok: false; problems: string[] };

const SPEC_FOLDER = /^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const GITLAB_USERNAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;

/** Splits `---\n<yaml>\n---` off the top of a markdown file. Returns null when there is no frontmatter block. */
export function extractFrontmatter(markdown: string): string | null {
  const text = markdown.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n?---(?:\n|$)/);
  return match ? match[1] : null;
}

/**
 * YAML reads `id: 001` as the number 1, losing the padding we need to check.
 * Read the scalar straight from the source text instead.
 */
function rawId(yaml: string): string | null {
  const line = yaml.match(/^id:[ \t]*(.*)$/m);
  if (!line) return null;
  const value = line[1].replace(/\s+#.*$/, "").trim();
  const quoted = value.match(/^(['"])(.*)\1$/);
  return quoted ? quoted[2] : value;
}

/**
 * Validates one spec's prd.md.
 * @param folderName the spec folder's name, e.g. "001-pemilihan-siswa-jadwal"
 * @param markdown the full contents of prd.md
 */
export function validateSpec(folderName: string, markdown: string): ValidationResult {
  const problems: string[] = [];

  const folder = folderName.match(SPEC_FOLDER);
  if (!folder) {
    problems.push(
      `folder name "${folderName}" must be a 3-digit number, a dash, then a kebab-case slug (e.g. "001-pemilihan-siswa")`,
    );
  }

  const yaml = extractFrontmatter(markdown);
  if (yaml === null) {
    problems.push("prd.md must start with a frontmatter block between two `---` lines");
    return { ok: false, problems };
  }

  let data: unknown;
  try {
    data = Bun.YAML.parse(yaml);
  } catch (error) {
    problems.push(`frontmatter is not valid YAML: ${(error as Error).message}`);
    return { ok: false, problems };
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    problems.push("frontmatter must be a set of `key: value` fields");
    return { ok: false, problems };
  }
  const fields = data as Record<string, unknown>;

  for (const name of REQUIRED_FIELDS) {
    if (!(name in fields) || fields[name] === null || fields[name] === undefined) {
      problems.push(`missing required field "${name}"`);
    }
  }

  for (const name of Object.keys(fields)) {
    if (!(REQUIRED_FIELDS as readonly string[]).includes(name)) {
      problems.push(
        `unknown field "${name}" — only ${REQUIRED_FIELDS.join(", ")} are stored; approvals, dates and history come from GitLab and git`,
      );
    }
  }

  // id
  let id: string | null = null;
  if ("id" in fields && fields.id !== null) {
    id = rawId(yaml);
    if (id === null || !/^\d{3}$/.test(id)) {
      problems.push(`"id" must be exactly 3 digits, like 001 (got ${JSON.stringify(id ?? fields.id)})`);
      id = null;
    } else if (folder && id !== folder[1]) {
      problems.push(`"id" is ${id} but the folder is numbered ${folder[1]}; they must match`);
    }
  }

  // title
  if ("title" in fields && fields.title !== null) {
    if (typeof fields.title !== "string" || fields.title.trim() === "") {
      problems.push(`"title" must be non-empty text`);
    }
  }

  // initiative
  if ("initiative" in fields && fields.initiative !== null) {
    if (typeof fields.initiative !== "string" || !KEBAB.test(fields.initiative)) {
      problems.push(
        `"initiative" must be kebab-case, lowercase words joined by dashes like "penjadwalan-siswa" (got ${JSON.stringify(fields.initiative)})`,
      );
    }
  }

  // status
  if ("status" in fields && fields.status !== null) {
    if (fields.status === "in-development") {
      problems.push(
        `"status" cannot be in-development — that stage is worked out from the spec's GitLab issues and is never written in the file`,
      );
    } else if (typeof fields.status !== "string" || !(STORED_STATUSES as readonly string[]).includes(fields.status)) {
      problems.push(
        `"status" must be one of ${STORED_STATUSES.join(", ")} (got ${JSON.stringify(fields.status)})`,
      );
    }
  }

  // owner
  if ("owner" in fields && fields.owner !== null) {
    if (typeof fields.owner !== "string" || !GITLAB_USERNAME.test(fields.owner)) {
      problems.push(`"owner" must be a GitLab username, without the @ (got ${JSON.stringify(fields.owner)})`);
    }
  }

  // repos
  if ("repos" in fields && fields.repos !== null) {
    const repos = fields.repos;
    if (!Array.isArray(repos)) {
      problems.push(`"repos" must be a list, like [matrikulasi, api]`);
    } else if (repos.length === 0) {
      problems.push(`"repos" must name at least one code repo`);
    } else {
      repos.forEach((repo, index) => {
        if (typeof repo !== "string" || !KEBAB.test(repo)) {
          problems.push(`"repos" entry ${index + 1} must be a repo name like "api" (got ${JSON.stringify(repo)})`);
        }
      });
    }
  }

  if (problems.length > 0) return { ok: false, problems };
  return {
    ok: true,
    frontmatter: {
      id: id as string,
      title: fields.title as string,
      initiative: fields.initiative as string,
      status: fields.status as Status,
      owner: fields.owner as string,
      repos: fields.repos as string[],
    },
  };
}
