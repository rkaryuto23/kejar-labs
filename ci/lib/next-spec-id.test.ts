import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nextSpecId } from "./next-spec-id";

let root = "";
let remote = "";

function run(cwd: string, ...args: string[]) {
  const result = Bun.spawnSync(["git", ...args], { cwd, stderr: "pipe" });
  if (result.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
}
const git = (...args: string[]) => run(root, ...args);

function addSpec(folder: string) {
  mkdirSync(join(root, "content/specs", folder), { recursive: true });
  writeFileSync(join(root, "content/specs", folder, "prd.md"), `---\nid: ${folder.slice(0, 3)}\n---\n`);
}

function commit(message: string) {
  git("add", "-A");
  git("commit", "-q", "-m", message);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "kejar-lab-next-"));
  git("init", "-q", "-b", "main");
  git("config", "user.email", "ci@example.com");
  git("config", "user.name", "CI");
  mkdirSync(join(root, "content/specs"), { recursive: true });
  writeFileSync(join(root, "content/specs/.gitkeep"), "");
  commit("skeleton");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  if (remote) rmSync(remote, { recursive: true, force: true });
  remote = "";
});

describe("nextSpecId", () => {
  test("no specs anywhere: 001", () => {
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    expect(nextSpecId(root)).toEqual({ number: "001", notes: [] });
  });

  test("counts specs on origin/main that this branch doesn't have yet", () => {
    addSpec("001-a");
    addSpec("002-b");
    commit("two specs on main");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    git("checkout", "-q", "-b", "mine", "HEAD~1");
    expect(nextSpecId(root).number).toBe("003");
  });

  test("counts specs in this working tree, committed or not", () => {
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    git("checkout", "-q", "-b", "mine");
    addSpec("004-draft-not-committed");
    expect(nextSpecId(root).number).toBe("005");
  });

  test("without origin/main: counts the working tree and says so", () => {
    addSpec("001-a");
    const result = nextSpecId(root);
    expect(result.number).toBe("002");
    expect(result.notes).toEqual([
      "origin/main not found, so only the specs in this folder were counted. Another spec may already have this number; CI (spec-id-unique) will say so.",
    ]);
  });

  test("--fetch picks up a spec merged on the remote since the last fetch", () => {
    remote = mkdtempSync(join(tmpdir(), "kejar-lab-remote-"));
    run(remote, "init", "-q", "--bare", "-b", "main");
    git("remote", "add", "origin", remote);
    git("push", "-q", "origin", "main");
    git("fetch", "-q", "origin");
    git("checkout", "-q", "-b", "mine");

    // Someone else merges 001 to main on the remote.
    git("checkout", "-q", "main");
    addSpec("001-someone-else");
    commit("their spec");
    git("push", "-q", "origin", "main");
    git("reset", "-q", "--hard", "HEAD~1");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    git("checkout", "-q", "mine");

    expect(nextSpecId(root).number).toBe("001");
    expect(nextSpecId(root, { fetch: true })).toEqual({ number: "002", notes: [] });
  });

  test("--fetch that fails still answers, and says the number may be stale", () => {
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    const result = nextSpecId(root, { fetch: true });
    expect(result.number).toBe("001");
    expect(result.notes).toEqual(["couldn't fetch origin/main, so the number is based on the last copy this computer has."]);
  });
});
