// CI job `approval-gate` (ADR 0001): fails an MR until every group its changes require has
// approved it, not counting the author's own approval. Rules: ci/lib/approval-gate.ts.
//
// Usage: bun ci/approval-gate.ts [--base <git-ref>] [repo-root]
// Outside an MR pipeline it lists the approvals the branch would need and doesn't call GitLab.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { detectAmendments } from "./lib/amendments";
import { evaluateGate, formatGate, requiredApprovals } from "./lib/approval-gate";
import { APPROVERS_FILE, type Approvers, parseApprovers } from "./lib/approvers";
import { statusMoves } from "./lib/check-transitions";
import { parseArgs } from "./lib/cli-base";
import { changedFiles, git } from "./lib/git";
import { fetchApprovals, mergeRequestFromEnv } from "./lib/gitlab";
import { readAtRef, readWorkingTree } from "./lib/specs";

const JOB = "approval-gate";
// Keep in step with CONTRIBUTING.md ("After approving an MR, re-run the approval check").
const RERUN = [
  "GitLab doesn't re-run this check when someone approves.",
  "After approving or revoking, open the MR's Pipelines tab and click Run pipeline,",
  "or open this job in the latest pipeline and click Retry. See CONTRIBUTING.md.",
].join("\n");

function fail(message: string, code = 1): never {
  console.error(`${JOB}: ${message}`);
  process.exit(code);
}

function loadApprovers(text: string, where: string): Approvers {
  const result = parseApprovers(text);
  if (!result.ok) fail(`${APPROVERS_FILE} ${where} is invalid:\n${result.problems.map((p) => `    - ${p}`).join("\n")}`);
  return result.approvers;
}

const { root, baseRef } = parseArgs(JOB, "changed files", process.argv.slice(2));

// The branch's own approvers.yml must be valid…
const localPath = join(root, APPROVERS_FILE);
if (!existsSync(localPath)) fail(`${APPROVERS_FILE} is missing; it lists the members of each approver group`);
let approvers = loadApprovers(readFileSync(localPath, "utf8"), "on this branch");

if (baseRef === null) {
  console.log(`${JOB}: ${APPROVERS_FILE} is valid; nothing to compare with, so no approvals are checked.`);
  process.exit(0);
}

// …but the groups that count are main's, so an MR can't add its own approvers.
const onBase = git(root, ["show", `${baseRef}:${APPROVERS_FILE}`]);
if (onBase.ok) approvers = loadApprovers(onBase.stdout, `on ${baseRef}`);
else console.log(`${JOB}: ${APPROVERS_FILE} isn't on ${baseRef} yet, so this branch's groups are used.`);

// Status moves compare main's tip with the branch, like frontmatter-check: that is what merging changes.
const required = requiredApprovals({
  files: changedFiles(root, baseRef),
  statusMoves: statusMoves(readAtRef(root, baseRef), readWorkingTree(root)),
  amendments: detectAmendments(root, baseRef),
});
if (required.length === 0) {
  console.log(`${JOB}: nothing gated changed; no approvals needed.`);
  process.exit(0);
}

const env = mergeRequestFromEnv(process.env);
if (!env.ok) {
  if (!process.env.CI_MERGE_REQUEST_IID) {
    // Local run or a non-MR pipeline: say what would be needed.
    console.log(`${JOB}: not a merge request pipeline, so approvals aren't checked. An MR of this branch would need:`);
    for (const req of required) {
      console.log(`  - ${req.group}: ${req.reasons.map((r) => `${r.why} (${r.triggers.join(", ")})`).join("; ")}`);
    }
    process.exit(0);
  }
  fail(`can't read the MR's approvals: ${env.missing.join(", ")} not set. GITLAB_API_TOKEN is a project access token with read_api.`, 2);
}

let mr;
try {
  mr = await fetchApprovals(env.mr);
} catch (error) {
  fail((error as Error).message, 2);
}

const result = evaluateGate({ required, approvers, approvedBy: mr.approvedBy, author: mr.author });
const report = formatGate(result, approvers, mr.author);

if (result.ok) {
  console.log(`${JOB}: every required group has approved.\n${report}`);
  process.exit(0);
}

console.error(report);
fail(`missing approval from: ${result.missing.map((m) => m.group).join(", ")}.\n${RERUN}`);
