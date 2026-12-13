// CI job `amendment-notify` (issue 09): after an MR labelled `amendment` merges into main,
// comments on every issue in its Affected issues section, naming the amended specs and
// linking the MR. Re-running it posts nothing twice.
//
// Usage: bun ci/amendment-notify.ts [--base <git-ref>] [repo-root]
// Runs in push pipelines on main; compares with the commit before the push.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAffectedIssues } from "./lib/affected-issues";
import { detectAmendments } from "./lib/amendments";
import { type AmendedSpec, hasNotice, noticeBody } from "./lib/amendment-notice";
import { parseArgs } from "./lib/cli-base";
import { extractFrontmatter } from "./lib/frontmatter";
import { git } from "./lib/git";
import { issueNoteBodies, mergedRequestsForCommit, postIssueNote, projectFromEnv } from "./lib/gitlab";

const JOB = "amendment-notify";
const LABEL = "amendment";
const TOKEN_VAR = "GITLAB_WRITE_TOKEN";

function fail(message: string, code = 1): never {
  console.error(`${JOB}: ${message}`);
  process.exit(code);
}

function specTitle(root: string, folder: string): string | null {
  try {
    const yaml = extractFrontmatter(readFileSync(join(root, "content/specs", folder, "prd.md"), "utf8"));
    const title = yaml === null ? null : (Bun.YAML.parse(yaml) as Record<string, unknown> | null)?.title;
    return typeof title === "string" ? title : null;
  } catch {
    return null;
  }
}

const { root, baseRef } = parseArgs(JOB, "the pushed changes", process.argv.slice(2));
if (baseRef === null) process.exit(0);

const env = projectFromEnv(process.env, TOKEN_VAR);
if (!env.ok) fail(`can't comment on issues: ${env.missing.join(", ")} not set. ${TOKEN_VAR} needs the api scope.`, 2);
const project = env.project;

const head = git(root, ["rev-parse", "HEAD"]).stdout.trim();
const projectPath = process.env.CI_PROJECT_PATH ?? "";
const branch = process.env.CI_COMMIT_BRANCH ?? "main";
let failures = 0;

try {
  const merged = (await mergedRequestsForCommit(project, head)).filter(
    (mr) => mr.labels.includes(LABEL) && mr.targetBranch === branch,
  );
  if (merged.length === 0) {
    console.log(`${JOB}: ${head.slice(0, 8)} doesn't come from a merged MR labelled ${LABEL}; nothing to notify.`);
    process.exit(0);
  }

  const specs: AmendedSpec[] = detectAmendments(root, baseRef).map((a) => ({
    number: a.number,
    title: specTitle(root, a.folder),
    changes: a.changes,
  }));

  for (const mr of merged) {
    const affected = parseAffectedIssues(mr.description, projectPath);
    if (affected.kind === "none") {
      console.log(`${JOB}: !${mr.iid} lists Affected issues: none; nothing to notify.`);
      continue;
    }
    if (affected.kind === "problem") {
      // amendment-check should have stopped this; the description may have been edited after merging.
      console.error(`${JOB}: !${mr.iid}: ${affected.problem}. Notify its affected issues by hand.`);
      failures++;
      continue;
    }

    const body = noticeBody(mr, specs);
    for (const iid of affected.iids) {
      try {
        if (hasNotice(await issueNoteBodies(project, iid), mr.iid)) {
          console.log(`${JOB}: #${iid} already has the notice for !${mr.iid}; skipped.`);
          continue;
        }
        await postIssueNote(project, iid, body);
        console.log(`${JOB}: commented on #${iid} about !${mr.iid}.`);
      } catch (error) {
        console.error(`${JOB}: couldn't comment on #${iid} about !${mr.iid}: ${(error as Error).message}`);
        failures++;
      }
    }
  }
} catch (error) {
  fail((error as Error).message, 2);
}

if (failures > 0) fail(`${failures} notice(s) not posted; re-run this job once fixed (it won't post twice).`);
