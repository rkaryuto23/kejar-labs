// Ticket drafts for /to-tickets (issue 16): one Markdown file per slice, checked and ordered
// here, then published to GitLab by ../publish-tickets.ts. Pure: files are passed in as text.
//
// A draft looks like:
//   ---
//   key: "02"                  # its number in this set; matches the file name 02-slug.md
//   title: Guru shows a rotating QR code
//   type: afk                  # afk | hitl
//   repos: [api, matrikulasi]  # one repo: a plain issue; several: one child task per repo
//   blocked_by: ["01"]         # keys in this set
//   issue: 42                  # written by publish-tickets once the issue exists
//   tasks: { api: 43 }         # likewise, for child tasks
//   ---
//   ## What to build
//   ## Acceptance criteria
//   - [ ] …
//   ## Task: api               # one per repo when there are several
//   ## Task: matrikulasi

import { extractFrontmatter } from "./frontmatter";

export const TICKET_TYPES = ["afk", "hitl"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export interface Ticket {
  file: string; // e.g. 02-guru-shows-qr.md
  key: string;
  title: string;
  type: TicketType;
  repos: string[];
  blockedBy: string[];
  /** The issue body: everything but the Task sections. */
  body: string;
  /** Task sections by repo, for cross-repo tickets. */
  tasks: Record<string, string>;
  issue: number | null;
  taskIssues: Record<string, number>;
}

export type ParseResult = { ok: true; ticket: Ticket } | { ok: false; problems: string[] };

const FILE = /^(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const TASK_HEADING = /^## Task: *([a-z0-9][a-z0-9-]*) *$/gm;

function asStringList(value: unknown): string[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  return value.map((v) => (typeof v === "number" ? String(v).padStart(2, "0") : String(v)));
}

export function parseTicket(file: string, markdown: string): ParseResult {
  const problems: string[] = [];
  const fileMatch = file.match(FILE);
  if (!fileMatch) problems.push(`file name must be NN-slug.md, e.g. 01-guru-shows-qr.md`);

  const yaml = extractFrontmatter(markdown);
  if (yaml === null) return { ok: false, problems: [...problems, "has no frontmatter (--- block at the top)"] };
  let data: Record<string, unknown>;
  try {
    data = (Bun.YAML.parse(yaml) ?? {}) as Record<string, unknown>;
  } catch (error) {
    return { ok: false, problems: [...problems, `frontmatter is not valid YAML: ${(error as Error).message}`] };
  }

  // `key: 01` reads as the number 1; take the raw text so the padding survives.
  const rawKey = yaml.match(/^key:[ \t]*['"]?(\d+)['"]?/m)?.[1] ?? null;
  const key = rawKey ?? "";
  if (!rawKey) problems.push("missing key (its number in this set, e.g. 01)");
  else if (fileMatch && fileMatch[1] !== key) problems.push(`key ${key} doesn't match the file name's number ${fileMatch[1]}`);

  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title) problems.push("missing title");

  const type = data.type as TicketType;
  if (!TICKET_TYPES.includes(type)) problems.push(`type must be afk or hitl, not ${JSON.stringify(data.type ?? null)}`);

  const repos = asStringList(data.repos);
  if (!repos || repos.length === 0) problems.push("repos must list at least one repo, e.g. [api]");

  const blockedBy = asStringList(data.blocked_by);
  if (!blockedBy) problems.push('blocked_by must be a list of keys, e.g. ["01"], or left out');

  const issue = data.issue === undefined ? null : Number(data.issue);
  if (issue !== null && !Number.isInteger(issue)) problems.push("issue must be a number (publish-tickets writes it)");

  const taskIssues: Record<string, number> = {};
  if (data.tasks !== undefined) {
    if (typeof data.tasks !== "object" || data.tasks === null || Array.isArray(data.tasks)) problems.push("tasks must map repo to issue number");
    else for (const [repo, n] of Object.entries(data.tasks)) taskIssues[repo] = Number(n);
  }

  const text = markdown.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n?/, "");
  const headings = [...text.matchAll(TASK_HEADING)];
  const body = (headings.length ? text.slice(0, headings[0].index) : text).trim();
  const tasks: Record<string, string> = {};
  headings.forEach((heading, i) => {
    const end = i + 1 < headings.length ? headings[i + 1].index : text.length;
    tasks[heading[1]] = text.slice(heading.index! + heading[0].length, end).trim();
  });

  if (!/^## What to build *$/m.test(body)) problems.push('the body needs a "## What to build" section');
  if (!/^## Acceptance criteria *$/m.test(body)) problems.push('the body needs a "## Acceptance criteria" section');
  else if (!/^- \[ \] \S/m.test(body)) problems.push("Acceptance criteria needs at least one checkbox line (- [ ] …)");

  if (repos && repos.length > 1) {
    for (const repo of repos) if (!(repo in tasks)) problems.push(`crosses repos, so it needs a "## Task: ${repo}" section`);
    for (const repo of Object.keys(tasks)) if (!repos.includes(repo)) problems.push(`has a Task section for ${repo}, which isn't in its repos`);
  } else if (Object.keys(tasks).length > 0) {
    problems.push("Task sections are only for tickets that cross repos; put the work in What to build");
  }

  if (problems.length) return { ok: false, problems };
  return { ok: true, ticket: { file, key, title, type, repos: repos!, blockedBy: blockedBy!, body, tasks, issue, taskIssues } };
}

export interface SetReport {
  file: string;
  problems: string[];
}

/** Problems across the set: repos outside the spec, unknown or circular blockers, duplicate keys. */
export function checkSet(tickets: Ticket[], specRepos: string[]): SetReport[] {
  const byKey = new Map<string, Ticket[]>();
  for (const t of tickets) byKey.set(t.key, [...(byKey.get(t.key) ?? []), t]);
  const reports = new Map<string, string[]>();
  const add = (file: string, problem: string) => reports.set(file, [...(reports.get(file) ?? []), problem]);

  for (const t of tickets) {
    if ((byKey.get(t.key)?.length ?? 0) > 1) add(t.file, `key ${t.key} is used by more than one ticket`);
    for (const repo of t.repos) {
      if (!specRepos.includes(repo)) add(t.file, `repo ${repo} isn't in the spec's repos (${specRepos.join(", ")})`);
    }
    for (const key of t.blockedBy) {
      if (key === t.key) add(t.file, "is blocked by itself");
      else if (!byKey.has(key)) add(t.file, `blocked_by ${key}, but no ticket has that key`);
    }
  }
  if (reports.size === 0) {
    const cycle = findCycle(tickets);
    if (cycle) add(tickets.find((t) => t.key === cycle[0])!.file, `blocked_by goes round in a circle: ${cycle.join(" → ")}`);
  }
  return [...reports].map(([file, problems]) => ({ file, problems })).sort((a, b) => a.file.localeCompare(b.file));
}

function findCycle(tickets: Ticket[]): string[] | null {
  const byKey = new Map(tickets.map((t) => [t.key, t]));
  const state = new Map<string, "visiting" | "done">();
  const path: string[] = [];
  const visit = (key: string): string[] | null => {
    if (state.get(key) === "done") return null;
    if (state.get(key) === "visiting") return [...path.slice(path.indexOf(key)), key];
    state.set(key, "visiting");
    path.push(key);
    for (const next of byKey.get(key)?.blockedBy ?? []) {
      const found = visit(next);
      if (found) return found;
    }
    path.pop();
    state.set(key, "done");
    return null;
  };
  for (const t of [...tickets].sort((a, b) => a.key.localeCompare(b.key))) {
    const found = visit(t.key);
    if (found) return found;
  }
  return null;
}

/** Blockers first; among tickets that are free at the same time, by key. Assumes checkSet passed. */
export function publishOrder(tickets: Ticket[]): Ticket[] {
  const done = new Set<string>();
  const left = [...tickets].sort((a, b) => a.key.localeCompare(b.key));
  const order: Ticket[] = [];
  while (left.length) {
    const i = left.findIndex((t) => t.blockedBy.every((k) => done.has(k)));
    const [next] = left.splice(i, 1);
    order.push(next);
    done.add(next.key);
  }
  return order;
}

export interface SpecRef {
  number: string;
  title: string;
  /** Web URL of the spec's prd.md on main. */
  prdUrl: string;
  /** e.g. idsdeveloper/kejar/labs, for closing references. */
  projectPath: string;
}

export function labelsFor(spec: SpecRef, ticket: Ticket, repos = ticket.repos): string[] {
  return [`spec::${spec.number}`, ...repos.map((r) => `repo::${r}`), ticket.type];
}

/** The issue description: Parent, the draft's body, then Blocked by with real issue numbers. */
export function issueDescription(spec: SpecRef, ticket: Ticket, issueFor: (key: string) => number): string {
  const blocked = ticket.blockedBy.length
    ? ticket.blockedBy.map((key) => `- #${issueFor(key)}`).join("\n")
    : "None: can start immediately.";
  const closing =
    ticket.repos.length > 1
      ? "Each repo's MR closes its own child task. Close this issue only after checking the acceptance criteria end to end (design §5)."
      : `The ${ticket.repos[0]} MR closes this issue: \`Closes ${spec.projectPath}#<this issue>\`.`;
  return [
    `## Parent\n\n[Spec ${spec.number}: ${spec.title}](${spec.prdUrl})`,
    ticket.body,
    `## Blocked by\n\n${blocked}`,
    `---\n_${closing}_`,
  ].join("\n\n");
}

export function taskDescription(spec: SpecRef, ticket: Ticket, repo: string, parentIssue: number): string {
  return [
    ticket.tasks[repo],
    `---\n_Part of #${parentIssue}. The ${repo} MR closes this task: \`Closes ${spec.projectPath}#<this task>\`._`,
  ].join("\n\n");
}

/** The draft's text with `issue` and `tasks` recorded in its frontmatter. */
export function withIssueNumbers(markdown: string, issue: number, tasks: Record<string, number>): string {
  const text = markdown.replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error("ticket has no frontmatter");
  const kept = match[1].split("\n").filter((line) => !/^(issue|tasks):/.test(line));
  kept.push(`issue: ${issue}`);
  const taskEntries = Object.entries(tasks);
  if (taskEntries.length) kept.push(`tasks: { ${taskEntries.map(([r, n]) => `${r}: ${n}`).join(", ")} }`);
  return `---\n${kept.join("\n")}\n---${text.slice(match[0].length)}`;
}
