// Reads spec prd.md files, either from the working tree or from a git ref (e.g. origin/main).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface SpecFile {
  folder: string; // e.g. "001-pemilihan-siswa-jadwal"
  file: string; // repo-relative path to prd.md, forward slashes
  markdown: string | null; // null when the folder has no prd.md
}

const SPECS_DIR = "content/specs";

/** The spec number a folder starts with, or null when it isn't numbered. */
export function specNumber(folder: string): string | null {
  return folder.match(/^(\d{3})-/)?.[1] ?? null;
}

export function readWorkingTree(root: string): SpecFile[] {
  const specsDir = join(root, SPECS_DIR);
  if (!existsSync(specsDir)) return [];
  return readdirSync(specsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((folder) => {
      const path = join(specsDir, folder, "prd.md");
      return {
        folder,
        file: `${SPECS_DIR}/${folder}/prd.md`,
        markdown: existsSync(path) ? readFileSync(path, "utf8") : null,
      };
    });
}

function git(root: string, args: string[]): { ok: boolean; stdout: string } {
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

function pathsAtRef(root: string, ref: string): string[] {
  const tree = git(root, ["ls-tree", "-r", "--name-only", ref, "--", `${SPECS_DIR}/`]);
  if (!tree.ok) throw new Error(`can't read ${SPECS_DIR} at ${ref}`);
  return tree.stdout.split("\n").filter(Boolean);
}

function foldersIn(paths: string[]): string[] {
  // Only folders: a file directly in content/specs (e.g. .gitkeep) has no third segment after the name.
  return [...new Set(paths.filter((path) => path.split("/").length > 3).map((path) => path.split("/")[2]))].sort();
}

/** The spec folder names in the working tree. */
export function listWorkingTree(root: string): string[] {
  return readWorkingTree(root).map((spec) => spec.folder);
}

/** The spec folder names at `ref`. Throws when the ref can't be read. */
export function listAtRef(root: string, ref: string): string[] {
  return foldersIn(pathsAtRef(root, ref));
}

/** Reads the specs as they are at `ref`. Throws when the ref can't be read. */
export function readAtRef(root: string, ref: string): SpecFile[] {
  const paths = pathsAtRef(root, ref);
  const folders = foldersIn(paths);
  return folders.map((folder) => {
    const file = `${SPECS_DIR}/${folder}/prd.md`;
    const show = paths.includes(file) ? git(root, ["show", `${ref}:${file}`]) : null;
    return { folder, file, markdown: show?.ok ? show.stdout : null };
  });
}
