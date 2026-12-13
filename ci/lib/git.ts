// Thin wrappers over the git CLI. Every function takes the repo root.

export function git(root: string, args: string[]): { ok: boolean; stdout: string } {
  const result = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe" });
  return { ok: result.exitCode === 0, stdout: result.stdout.toString() };
}

export function refExists(root: string, ref: string): boolean {
  return git(root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).ok;
}

/** The commit where `head` branched off `base`. Throws when there is none (unrelated or shallow history). */
export function mergeBase(root: string, base: string, head = "HEAD"): string {
  const result = git(root, ["merge-base", base, head]);
  if (!result.ok) throw new Error(`can't find where ${head} branched off ${base}; is the history shallow?`);
  return result.stdout.trim();
}

/**
 * Files the branch changed since it left `base`: added, modified or deleted, committed or not.
 * A rename lists both the old and the new path, so moving a gated file counts as changing it.
 */
export function changedFiles(root: string, base: string): string[] {
  const start = mergeBase(root, base);
  const committed = git(root, ["diff", "--name-only", "--no-renames", start]);
  const untracked = git(root, ["ls-files", "--others", "--exclude-standard"]);
  if (!committed.ok || !untracked.ok) throw new Error(`can't list the files changed since ${base}`);
  const paths = [...committed.stdout.split("\n"), ...untracked.stdout.split("\n")].filter(Boolean);
  return [...new Set(paths)].sort();
}
