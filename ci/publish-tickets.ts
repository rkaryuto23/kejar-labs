// Checks a spec's ticket drafts and, with --publish, creates them in the kejar-lab GitLab project
// (issue 16). Used by /to-tickets. Without --publish it calls no API.
//
// Usage: bun ci/publish-tickets.ts <drafts-dir> [--publish] [kejar-lab-root]
//   <drafts-dir> is .tickets/NNN/ in kejar-lab: its name gives the spec number.
// Publishing needs GITLAB_TOKEN (a personal access token with the api scope). The project comes
// from the clone's origin remote; KEJAR_LAB_PROJECT and KEJAR_LAB_GITLAB_URL override it.

import { basename, resolve } from "node:path";
import { formatReports } from "./lib/check-specs";
import { git } from "./lib/git";
import { projectFromRemote } from "./lib/gitlab";
import { describePlan, loadDrafts, publishTickets } from "./lib/publish-tickets";
import { atLeast, specInfo } from "./lib/spec-info";

const args = process.argv.slice(2);
const publish = args.includes("--publish");
const [dirArg, rootArg] = args.filter((a) => a !== "--publish");
if (!dirArg) {
  console.error("Usage: bun ci/publish-tickets.ts <drafts-dir> [--publish] [kejar-lab-root]");
  process.exit(2);
}
const dir = resolve(dirArg);
const root = resolve(rootArg ?? process.cwd());
const fail = (message: string): never => {
  console.error(`publish-tickets: ${message}`);
  process.exit(1);
};

const number = basename(dir).match(/^(\d{1,3})/)?.[1] ?? fail(`can't tell the spec number from the folder name "${basename(dir)}"; use .tickets/NNN/.`);
const lookup = specInfo(root, number);
if (!lookup.ok) fail(lookup.message);
const info = lookup.ok ? lookup.spec : (null as never);

const remote = git(root, ["remote", "get-url", "origin"]);
const fromRemote = remote.ok ? projectFromRemote(remote.stdout) : null;
const webUrl = (process.env.KEJAR_LAB_GITLAB_URL ?? fromRemote?.webUrl ?? "https://gitlab.com").replace(/\/$/, "");
const path = process.env.KEJAR_LAB_PROJECT ?? fromRemote?.path ?? fail("can't tell the GitLab project: kejar-lab has no origin remote. Set KEJAR_LAB_PROJECT.");
const spec = {
  number: info.number,
  title: info.title ?? "",
  prdUrl: `${webUrl}/${path}/-/blob/main/${info.folder}/prd.md`,
  projectPath: path,
};

const { tickets, reports } = loadDrafts(dir, info.repos);
if (reports.length) {
  console.error(formatReports(reports));
  fail(`${reports.length} draft(s) with problems; nothing was published.`);
}

console.log(`Spec ${spec.number}: ${spec.title} → ${webUrl}/${path}\n`);
console.log(describePlan(spec, tickets));

const notReady = [
  ...(atLeast(info.status, "approved") ? [] : [`the spec is ${info.status ?? "invalid"}, not approved yet`]),
  ...(info.hasEng ? [] : ["the spec has no eng.md yet"]),
];
if (!publish) {
  console.log(`\nDry run: nothing was created.${notReady.length ? ` Before publishing: ${notReady.join("; ")}.` : " Run again with --publish to create these."}`);
  process.exit(0);
}
if (notReady.length) fail(`not publishing: ${notReady.join("; ")}.`);
const token = process.env.GITLAB_TOKEN ?? fail("GITLAB_TOKEN is not set: create a personal access token with the api scope.");

console.log("");
try {
  await publishTickets(dir, spec, tickets, { apiUrl: `${webUrl}/api/v4`, projectId: path, token, tokenVar: "GITLAB_TOKEN" }, (line) => console.log(line));
} catch (error) {
  fail(`${(error as Error).message}\nWhat was created so far is recorded in the drafts; run again to continue.`);
}
console.log("\nDone.");
