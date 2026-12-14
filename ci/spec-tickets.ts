// All of a spec's tickets, as /implement-spec needs them (issue 17): each ticket's state
// (closed, done on the integration branch, ready, or waiting on a blocker), the frontier of
// tickets ready to start, and the closing references for one repo's MR. Prints JSON.
// Reads only; calls GitLab with GITLAB_TOKEN (read_api is enough).
//
// Usage: bun ci/spec-tickets.ts <NNN> [--done 12,14] [--repo <repo>] [kejar-lab-root]
//   --done   tickets finished on the integration branch but not yet closed in GitLab
//   --repo   list the "Closes …" lines this repo's MR needs, for the done tickets
//            (or, without --done, for every open ticket in that repo)

import { resolve } from "node:path";
import { getIssue, listIssues, type ProjectRef } from "./lib/gitlab";
import { kejarLabProject } from "./lib/kejar-lab-project";
import { specInfo } from "./lib/spec-info";
import { closingRef, ticketProblems, ticketStates, toTicket } from "./lib/ticket-graph";

const fail = (message: string): never => {
  console.error(`spec-tickets: ${message}`);
  process.exit(1);
};
const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(name);
  if (at === -1) return null;
  const value = args[at + 1] ?? fail(`${name} needs a value`);
  args.splice(at, 2);
  return value;
};
const doneArg = option("--done");
const repo = option("--repo");
const [numberArg, rootArg] = args;
if (!numberArg) {
  console.error("Usage: bun ci/spec-tickets.ts <NNN> [--done 12,14] [--repo <repo>] [kejar-lab-root]");
  process.exit(2);
}
const done = new Set(
  (doneArg ?? "").split(",").filter(Boolean).map((n) => {
    const iid = Number(n.replace(/^#/, ""));
    return Number.isInteger(iid) ? iid : fail(`--done: "${n}" isn't an issue number`);
  }),
);
const root = resolve(rootArg ?? process.cwd());
const lookup = specInfo(root, numberArg);
if (!lookup.ok) fail(lookup.message);
const info = lookup.ok ? lookup.spec : (null as never);

const where = kejarLabProject(root);
if (!where.ok) fail(where.message);
const { apiUrl, path } = where.ok ? where : (null as never);
const token = process.env.GITLAB_TOKEN || fail("GITLAB_TOKEN is not set: create a personal access token with the read_api (or api) scope.");
const project: ProjectRef = { apiUrl, projectId: path, token, tokenVar: "GITLAB_TOKEN" };

try {
  const label = `spec::${info.number}`;
  const [issues, tasks] = await Promise.all([
    listIssues(project, { labels: label, issue_type: "issue" }),
    listIssues(project, { labels: label, issue_type: "task" }),
  ]);
  if (issues.length === 0) fail(`no tickets labelled ${label} in ${path}; run /to-tickets ${info.number} first.`);
  const tickets = issues.map((i) => toTicket(i, tasks)).sort((a, b) => a.iid - b.iid);
  const problems = tickets.flatMap(ticketProblems);
  for (const iid of done) if (!tickets.some((t) => t.iid === iid)) problems.push(`--done #${iid} isn't one of this spec's tickets`);

  // Blockers from outside this spec: look up whether they are closed.
  const inSpec = new Set(tickets.map((t) => t.iid));
  const outside = new Map<number, boolean>();
  for (const iid of new Set(tickets.flatMap((t) => t.blockedBy).filter((b) => !inSpec.has(b)))) {
    const other = await getIssue(project, iid);
    outside.set(iid, other ? !other.open : false);
    problems.push(other ? `#${iid} blocks a ticket but belongs to another spec (${other.open ? "open" : "closed"})` : `blocker #${iid} doesn't exist`);
  }
  const states = ticketStates(tickets, done, (iid) => outside.get(iid) ?? false);

  let closes: string[] | null = null;
  if (repo) {
    closes = [];
    const wanted = tickets.filter((t) => t.repos.includes(repo) && (done.size ? done.has(t.iid) : t.open));
    for (const t of wanted) {
      const ref = closingRef(t, repo, path);
      if (ref.ok) closes.push(ref.ref);
      else problems.push(ref.message);
    }
  }

  console.log(
    JSON.stringify(
      {
        project: path,
        spec: { number: info.number, folder: info.folder, title: info.title, status: info.status, repos: info.repos, hasEng: info.hasEng },
        tickets: tickets.map(({ description: _, ...t }) => ({ ...t, ...states.get(t.iid)! })),
        frontier: tickets.filter((t) => states.get(t.iid)!.state === "ready").map((t) => t.iid),
        remaining: tickets.filter((t) => ["ready", "waiting"].includes(states.get(t.iid)!.state)).length,
        ...(repo ? { repo, closes } : {}),
        problems,
      },
      null,
      2,
    ),
  );
} catch (error) {
  fail((error as Error).message);
}
