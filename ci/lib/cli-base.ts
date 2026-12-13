// The base ref a CI job compares with, as chosen by resolveBaseRef, checked against the repo.
// Logs its choice; exits with code 2 when CI needs a ref that isn't there.

import { type BaseRef, resolveBaseRef } from "./base-ref";
import { refExists } from "./specs";

/**
 * Parses `[--base <git-ref>] [repo-root]` and returns the repo root and the ref to compare with
 * (null: skip the comparison).
 */
export function parseArgs(job: string, what: string, argv: string[]): { root: string; baseRef: string | null } {
  const args = [...argv];
  const flag = args.indexOf("--base");
  const cliBase = flag >= 0 ? args.splice(flag, 2)[1] : undefined;
  const root = args[0] ?? process.cwd();
  return { root, baseRef: pickBaseRef(job, what, root, resolveBaseRef(process.env, cliBase)) };
}

function pickBaseRef(job: string, what: string, root: string, base: BaseRef): string | null {
  if (base.kind === "none") {
    console.log(`${job}: not checking ${what} — ${base.reason}.`);
    return null;
  }
  if (refExists(root, base.ref)) {
    console.log(`${job}: comparing ${what} with ${base.ref} (${base.reason}).`);
    return base.ref;
  }
  if (base.required) {
    console.error(`${job}: can't find ${base.ref} (${base.reason}) to compare ${what} with. In CI, make sure the job fetches it.`);
    process.exit(2);
  }
  console.log(`${job}: ${base.ref} not found, so ${what} is not checked (${base.reason}).`);
  return null;
}
