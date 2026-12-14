// One kejar-lab ticket, as /implement needs it (issue 17): the slice issue, its spec, its
// blockers and their state, its child tasks, and the closing reference for this repo's MR.
// Prints JSON. Reads only; calls GitLab with GITLAB_TOKEN (read_api is enough).
//
// Usage: bun ci/ticket-info.ts <ticket> [--repo <repo>] [kejar-lab-root]
//   <ticket> is 15, #15, group/project#15 or an issue URL. A child task's number gives its
//   parent ticket, with --repo defaulting to the task's repo.

import { resolve } from "node:path";
import { getIssue, listIssues, type ProjectRef } from "./lib/gitlab";
import { kejarLabProject } from "./lib/kejar-lab-project";
import { atLeast, specInfo } from "./lib/spec-info";
import { closingRef, parentIn, parseTicketRef, ticketProblems, toTicket } from "./lib/ticket-graph";

const fail = (message: string): never => {
  console.error(`ticket-info: ${message}`);
  process.exit(1);
};
const args = process.argv.slice(2);
const repoAt = args.indexOf("--repo");
let repo = repoAt === -1 ? null : (args[repoAt + 1] ?? fail("--repo needs a repo name"));
const [refArg, rootArg] = args.filter((_, i) => repoAt === -1 || (i !== repoAt && i !== repoAt + 1));
if (!refArg) {
  console.error("Usage: bun ci/ticket-info.ts <ticket> [--repo <repo>] [kejar-lab-root]");
  process.exit(2);
}
const asked = parseTicketRef(refArg) ?? fail(`"${refArg}" isn't a ticket reference; give its number, e.g. 15.`);
const root = resolve(rootArg ?? process.cwd());

const where = kejarLabProject(root);
if (!where.ok) fail(where.message);
const { apiUrl, path } = where.ok ? where : (null as never);
const token = process.env.GITLAB_TOKEN || fail("GITLAB_TOKEN is not set: create a personal access token with the read_api (or api) scope.");
const project: ProjectRef = { apiUrl, projectId: path, token, tokenVar: "GITLAB_TOKEN" };

try {
  let issue = (await getIssue(project, asked)) ?? fail(`${path} has no issue #${asked}.`);
  const warnings: string[] = [];
  if (issue.type === "task") {
    const parent = parentIn(issue.description) ?? fail(`#${asked} is a task with no "Part of #N" line, so its ticket is unknown.`);
    const taskRepo = issue.labels.find((l) => l.startsWith("repo::"))?.slice(6);
    if (!repo && taskRepo) repo = taskRepo;
    warnings.push(`#${asked} is a child task; its ticket is #${parent}.`);
    issue = (await getIssue(project, parent)) ?? fail(`${path} has no issue #${parent}, the parent of task #${asked}.`);
  }

  const specLabel = issue.labels.find((l) => l.startsWith("spec::"))?.slice(6);
  const tasks = specLabel ? await listIssues(project, { labels: `spec::${specLabel}`, issue_type: "task" }) : [];
  const ticket = toTicket(issue, tasks);
  warnings.push(...ticketProblems(ticket));

  const blockers = [];
  for (const iid of ticket.blockedBy) {
    const blocker = await getIssue(project, iid);
    blockers.push(blocker ? { iid, title: blocker.title, open: blocker.open, url: blocker.webUrl } : { iid, title: null, open: true, url: null });
    if (!blocker) warnings.push(`blocker #${iid} doesn't exist in ${path}.`);
  }
  const openBlockers = blockers.filter((b) => b.open).map((b) => `#${b.iid}`);
  if (openBlockers.length) warnings.push(`blocked by open ticket(s) ${openBlockers.join(", ")}.`);
  if (!ticket.open) warnings.push(`#${ticket.iid} is already closed.`);
  if (repo && ticket.repos.length > 1 && ticket.tasks[repo] && !ticket.tasks[repo].open) warnings.push(`the ${repo} task #${ticket.tasks[repo].iid} is already closed.`);
  if (ticket.type === "hitl") warnings.push("hitl: a person must decide, review or provide something along the way.");

  let spec = null;
  if (ticket.spec) {
    const lookup = specInfo(root, ticket.spec);
    if (lookup.ok) {
      const s = lookup.spec;
      spec = { number: s.number, folder: s.folder, title: s.title, status: s.status, repos: s.repos, hasEng: s.hasEng, hasPrototype: s.hasPrototype };
      if (!atLeast(s.status, "approved")) warnings.push(`spec ${s.number} is ${s.status ?? "invalid"}, not approved.`);
      if (!s.hasEng) warnings.push(`spec ${s.number} has no eng.md.`);
    } else warnings.push(`spec ${ticket.spec}: ${lookup.message}`);
  }

  const closes = repo ? closingRef(ticket, repo, path) : null;
  if (closes && !closes.ok) warnings.push(closes.message);
  const { description, ...rest } = ticket;
  console.log(
    JSON.stringify(
      { project: path, repo, ticket: rest, description, blockers, spec, closes: closes?.ok ? { ref: closes.ref, target: closes.closes, iid: closes.iid } : null, warnings },
      null,
      2,
    ),
  );
} catch (error) {
  fail((error as Error).message);
}
