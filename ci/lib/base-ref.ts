// Which git ref the branch's specs are compared against.

export type BaseRef =
  | { kind: "ref"; ref: string; reason: string; required: boolean }
  | { kind: "none"; reason: string };

const NO_COMMIT = /^0+$/;

/**
 * - `--base <ref>` on the command line wins.
 * - MR pipeline: the target branch tip (CI fetches it as origin/<target>).
 * - Push pipeline on main: the commit main pointed to before this push.
 * - Local run: origin/main, if it exists (the caller checks); skipping is fine locally.
 */
export function resolveBaseRef(env: Record<string, string | undefined>, cliBase?: string): BaseRef {
  if (cliBase) return { kind: "ref", ref: cliBase, reason: "--base", required: true };

  const target = env.CI_MERGE_REQUEST_TARGET_BRANCH_NAME;
  if (target) {
    return { kind: "ref", ref: `origin/${target}`, reason: `merge request into ${target}`, required: true };
  }

  if (env.CI) {
    const before = env.CI_COMMIT_BEFORE_SHA;
    if (before && !NO_COMMIT.test(before)) {
      return { kind: "ref", ref: before, reason: "previous commit on this branch", required: true };
    }
    return { kind: "none", reason: "no earlier commit to compare with (first push)" };
  }

  return { kind: "ref", ref: "origin/main", reason: "local run", required: false };
}
