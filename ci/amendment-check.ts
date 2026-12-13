// CI job `amendment-check` (issue 08, design §4.1). When an MR changes the prd.md (other than
// its status) or prototype/ of a spec that is approved or later, it:
//   1. labels the MR `amendment` (and removes the label when the MR no longer amends anything);
//   2. fails unless the MR description has an Affected issues section listing kejar-lab
//      issues that exist, or says "Affected issues: none".
// The product lead's approval for amendments is approval-gate's job.
//
// Usage: bun ci/amendment-check.ts [--base <git-ref>] [repo-root]
// Outside an MR pipeline it lists the amendments the branch makes and doesn't call GitLab.

import { AFFECTED_ISSUES_EXAMPLE, parseAffectedIssues } from "./lib/affected-issues";
import { type Amendment, detectAmendments } from "./lib/amendments";
import { parseArgs } from "./lib/cli-base";
import { fetchMergeRequest, issueExists, mergeRequestFromEnv, updateLabels } from "./lib/gitlab";

const JOB = "amendment-check";
const LABEL = "amendment";
const TOKEN_VAR = "GITLAB_WRITE_TOKEN";

function fail(message: string, code = 1): never {
  console.error(`${JOB}: ${message}`);
  process.exit(code);
}

function describe(amendments: Amendment[]): string {
  return amendments
    .map((a) => `  - spec ${a.number} (${a.status}): ${a.changes.join(", ")}`)
    .join("\n");
}

const { root, baseRef } = parseArgs(JOB, "spec changes", process.argv.slice(2));
if (baseRef === null) process.exit(0);

const amendments = detectAmendments(root, baseRef);

if (!process.env.CI_MERGE_REQUEST_IID) {
  console.log(
    amendments.length === 0
      ? `${JOB}: this branch doesn't amend any approved spec.`
      : `${JOB}: not a merge request pipeline. An MR of this branch would be an amendment:\n${describe(amendments)}\n` +
          "It would need an Affected issues section in its description and the product lead's approval.",
  );
  process.exit(0);
}

const env = mergeRequestFromEnv(process.env, TOKEN_VAR);
if (!env.ok) fail(`can't read or label the MR: ${env.missing.join(", ")} not set. ${TOKEN_VAR} needs the api scope.`, 2);
const mr = env.mr;

try {
  const details = await fetchMergeRequest(mr);
  const labelled = details.labels.includes(LABEL);

  if (amendments.length === 0) {
    if (labelled) {
      await updateLabels(mr, { remove: [LABEL] });
      console.log(`${JOB}: removed the ${LABEL} label; this MR no longer amends an approved spec.`);
    } else {
      console.log(`${JOB}: this MR doesn't amend any approved spec.`);
    }
    process.exit(0);
  }

  console.log(`${JOB}: this MR amends approved specs:\n${describe(amendments)}`);
  if (!labelled) {
    await updateLabels(mr, { add: [LABEL] });
    console.log(`${JOB}: added the ${LABEL} label.`);
  }

  const projectPath = process.env.CI_PROJECT_PATH ?? "";
  const affected = parseAffectedIssues(details.description, projectPath);
  if (affected.kind === "problem") {
    fail(
      `${affected.problem}.\nAn amendment MR must say which issues the change affects, so their developers are told ` +
        `when it merges. Add this to the MR description, then click Retry on this job (or Run pipeline on the MR):\n\n${AFFECTED_ISSUES_EXAMPLE}`,
    );
  }
  if (affected.kind === "none") {
    console.log(`${JOB}: Affected issues: none.`);
    process.exit(0);
  }

  const found = await Promise.all(affected.iids.map((iid) => issueExists(mr, iid)));
  const unknown = affected.iids.filter((_, i) => !found[i]);
  if (unknown.length > 0) {
    fail(`these Affected issues don't exist in ${projectPath || "this project"}: ${unknown.map((n) => `#${n}`).join(", ")}`);
  }
  console.log(`${JOB}: Affected issues: ${affected.iids.map((n) => `#${n}`).join(", ")}.`);
} catch (error) {
  fail((error as Error).message, 2);
}
