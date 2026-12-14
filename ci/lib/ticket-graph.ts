// A spec's tickets as /to-tickets published them, read back from GitLab issues (issue 17):
// who blocks whom, each cross-repo ticket's child task per repo, what can start now,
// and which reference a code MR uses to close its work.
// Everything here is pure; the scripts fetch the issues and pass them in.

import type { IssueRecord } from "./gitlab";

export interface TaskRef {
  iid: number;
  open: boolean;
  url: string;
}

export interface TicketNode {
  iid: number;
  title: string;
  open: boolean;
  url: string;
  spec: string | null; // "007", from the spec:: label
  repos: string[]; // from repo:: labels
  type: "afk" | "hitl" | null;
  blockedBy: number[];
  tasks: Record<string, TaskRef>; // one per repo, only for cross-repo tickets
  description: string;
}

const scoped = (labels: string[], prefix: string) =>
  labels.filter((l) => l.startsWith(`${prefix}::`)).map((l) => l.slice(prefix.length + 2));

/** Issue numbers listed under the description's "## Blocked by" heading (the last one, as /to-tickets puts it after the body). */
export function blockedByIn(description: string): number[] {
  const text = description.replace(/\r\n/g, "\n");
  const start = text.lastIndexOf("\n## Blocked by");
  if (start === -1 && !text.startsWith("## Blocked by")) return [];
  const section = text.slice(start + 1).split("\n").slice(1);
  const end = section.findIndex((line) => /^(## |---\s*$)/.test(line));
  const lines = end === -1 ? section : section.slice(0, end);
  const numbers = lines.flatMap((line) => [...line.matchAll(/(?:^|[\s(])#(\d+)\b/g)].map((m) => Number(m[1])));
  return [...new Set(numbers)];
}

/** The parent issue a task names with "Part of #N", as /to-tickets writes it. */
export function parentIn(description: string): number | null {
  const match = description.match(/Part of #(\d+)\b/);
  return match ? Number(match[1]) : null;
}

/** A slice issue as a ticket, with its child tasks picked out of `tasks` (any of the spec's tasks). */
export function toTicket(issue: IssueRecord, tasks: IssueRecord[]): TicketNode {
  const type = issue.labels.includes("hitl") ? "hitl" : issue.labels.includes("afk") ? "afk" : null;
  const children: Record<string, TaskRef> = {};
  for (const task of tasks) {
    if (parentIn(task.description) !== issue.iid) continue;
    for (const repo of scoped(task.labels, "repo")) children[repo] = { iid: task.iid, open: task.open, url: task.webUrl };
  }
  return {
    iid: issue.iid,
    title: issue.title,
    open: issue.open,
    url: issue.webUrl,
    spec: scoped(issue.labels, "spec")[0] ?? null,
    repos: scoped(issue.labels, "repo"),
    type,
    blockedBy: blockedByIn(issue.description),
    tasks: children,
    description: issue.description,
  };
}

/** What is wrong with a ticket for the implement skills to work from it. */
export function ticketProblems(ticket: TicketNode): string[] {
  const problems: string[] = [];
  if (!ticket.spec) problems.push(`#${ticket.iid} has no spec:: label`);
  if (ticket.repos.length === 0) problems.push(`#${ticket.iid} has no repo:: label`);
  if (ticket.repos.length > 1) {
    for (const repo of ticket.repos) if (!ticket.tasks[repo]) problems.push(`#${ticket.iid} crosses repos but has no child task for ${repo}`);
  }
  return problems;
}

export type ClosingRef =
  | { ok: true; ref: string; closes: "task" | "issue"; iid: number }
  | { ok: false; message: string };

/**
 * What a code MR in `repo` writes to close its part of the ticket (design §5): the repo's
 * child task for a cross-repo ticket, the issue itself for a single-repo one. Never the
 * slice issue of a cross-repo ticket: that closes after end-to-end verification.
 */
export function closingRef(ticket: TicketNode, repo: string, projectPath: string): ClosingRef {
  if (!ticket.repos.includes(repo)) {
    return { ok: false, message: `#${ticket.iid} is for ${ticket.repos.join(", ") || "no repo"}, not ${repo}` };
  }
  if (ticket.repos.length === 1) return { ok: true, ref: `Closes ${projectPath}#${ticket.iid}`, closes: "issue", iid: ticket.iid };
  const task = ticket.tasks[repo];
  if (!task) return { ok: false, message: `#${ticket.iid} crosses repos but has no child task for ${repo}` };
  return { ok: true, ref: `Closes ${projectPath}#${task.iid}`, closes: "task", iid: task.iid };
}

/** Whether a ticket's work in `repo` is finished: its task (cross-repo) or the issue (single-repo) is closed. */
export function repoPartClosed(ticket: TicketNode, repo: string): boolean {
  if (!ticket.open) return true;
  if (ticket.repos.length > 1) return ticket.tasks[repo] ? !ticket.tasks[repo].open : false;
  return false;
}

export type TicketState = "closed" | "done" | "ready" | "waiting";

/**
 * Where each ticket stands. `done` holds tickets finished on the integration branch in this
 * run but not yet closed in GitLab; `finished(iid)` answers for blockers outside the list.
 * A blocker counts as finished once it is closed or done.
 */
export function ticketStates(
  tickets: TicketNode[],
  done: Set<number>,
  finished: (iid: number) => boolean = () => false,
): Map<number, { state: TicketState; waitingOn: number[] }> {
  const byIid = new Map(tickets.map((t) => [t.iid, t]));
  const isFinished = (iid: number) => done.has(iid) || (byIid.has(iid) ? !byIid.get(iid)!.open : finished(iid));
  const states = new Map<number, { state: TicketState; waitingOn: number[] }>();
  for (const t of tickets) {
    if (!t.open) states.set(t.iid, { state: "closed", waitingOn: [] });
    else if (done.has(t.iid)) states.set(t.iid, { state: "done", waitingOn: [] });
    else {
      const waitingOn = t.blockedBy.filter((b) => !isFinished(b));
      states.set(t.iid, { state: waitingOn.length ? "waiting" : "ready", waitingOn });
    }
  }
  return states;
}

/** A ticket reference as a developer might type it: 15, #15, group/project#15, or an issue or work item URL. */
export function parseTicketRef(ref: string): number | null {
  const trimmed = ref.trim();
  const match =
    trimmed.match(/^#?(\d+)$/) ??
    trimmed.match(/^[\w.\-/]+#(\d+)$/) ??
    trimmed.match(/\/-\/(?:issues|work_items)\/(\d+)(?:[/?#].*)?$/);
  return match ? Number(match[1]) : null;
}
