// Loads a set of ticket drafts and publishes it to GitLab (issue 16). Files are read and written
// here; the rules live in ./tickets.ts.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createChildTask, createIssue, type ProjectRef } from "./gitlab";
import { checkSet, issueDescription, labelsFor, parseTicket, publishOrder, type SetReport, type SpecRef, taskDescription, type Ticket, withIssueNumbers } from "./tickets";

export interface Drafts {
  tickets: Ticket[]; // in publish order when there are no reports
  reports: SetReport[];
}

export function loadDrafts(dir: string, specRepos: string[]): Drafts {
  const files = readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
  if (files.length === 0) return { tickets: [], reports: [{ file: dir, problems: ["has no ticket drafts (NN-slug.md)"] }] };
  const tickets: Ticket[] = [];
  const reports: SetReport[] = [];
  for (const file of files) {
    const parsed = parseTicket(file, readFileSync(join(dir, file), "utf8"));
    if (parsed.ok) tickets.push(parsed.ticket);
    else reports.push({ file, problems: parsed.problems });
  }
  if (reports.length) return { tickets, reports };
  const setReports = checkSet(tickets, specRepos);
  return setReports.length ? { tickets, reports: setReports } : { tickets: publishOrder(tickets), reports: [] };
}

/** A plain-text plan of what --publish would create. */
export function describePlan(spec: SpecRef, tickets: Ticket[]): string {
  return tickets
    .map((t, i) => {
      const lines = [
        `${i + 1}. ${t.key} ${t.title}${t.issue ? `  (already #${t.issue})` : ""}`,
        `   labels: ${labelsFor(spec, t).join(", ")}`,
        `   blocked by: ${t.blockedBy.length ? t.blockedBy.join(", ") : "none"}`,
      ];
      for (const repo of Object.keys(t.tasks)) {
        lines.push(`   child task: ${t.title} (${repo})${t.taskIssues[repo] ? `  (already #${t.taskIssues[repo]})` : ""}`);
      }
      return lines.join("\n");
    })
    .join("\n");
}

/**
 * Creates what doesn't exist yet, in order, and records each number in its draft as soon as it
 * exists, so a run that stops halfway can simply be run again.
 */
export async function publishTickets(
  dir: string,
  spec: SpecRef,
  tickets: Ticket[],
  project: ProjectRef,
  log: (line: string) => void,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const issues = new Map<string, number>();
  for (const t of tickets) if (t.issue) issues.set(t.key, t.issue);
  const issueFor = (key: string) => {
    const n = issues.get(key);
    if (n === undefined) throw new Error(`ticket ${key} has no issue yet`);
    return n;
  };
  const record = (t: Ticket, issue: number, tasks: Record<string, number>) => {
    const path = join(dir, t.file);
    writeFileSync(path, withIssueNumbers(readFileSync(path, "utf8"), issue, tasks));
  };

  for (const t of tickets) {
    let issue = t.issue;
    if (!issue) {
      const created = await createIssue(project, { title: t.title, description: issueDescription(spec, t, issueFor), labels: labelsFor(spec, t) }, fetchFn);
      issue = created.iid;
      record(t, issue, t.taskIssues);
      log(`created #${issue} ${t.title} ${created.webUrl}`);
    } else {
      log(`exists  #${issue} ${t.title}`);
    }
    issues.set(t.key, issue);

    const taskIssues = { ...t.taskIssues };
    for (const repo of Object.keys(t.tasks)) {
      if (taskIssues[repo]) continue;
      const created = await createChildTask(
        project,
        issue,
        { title: `${t.title} (${repo})`, description: taskDescription(spec, t, repo, issue), labels: labelsFor(spec, t, [repo]) },
        fetchFn,
      );
      taskIssues[repo] = created.iid;
      record(t, issue, taskIssues);
      log(`  task  #${created.iid} ${repo} ${created.webUrl}`);
    }
  }
}
