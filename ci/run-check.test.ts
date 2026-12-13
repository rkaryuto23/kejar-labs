// Runs the `.run-check` step from .gitlab-ci.yml in a real git repo: an MR that rewrites a
// check to always pass must still be judged by the target branch's copy.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO = join(import.meta.dir, "..");
const ci = Bun.YAML.parse(await Bun.file(join(REPO, ".gitlab-ci.yml")).text()) as Record<string, unknown>;
const RUN_CHECK = (ci[".run-check"] as string[])[0];

let root: string;
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  // Nobody has approved; the author is pm.
  server = Bun.serve({
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      if (path.endsWith("/approvals")) return Response.json({ approved_by: [] });
      return Response.json({ author: { username: "pm" } });
    },
  });
});

afterAll(() => {
  server.stop(true);
});

const git = (...args: string[]) => {
  const result = Bun.spawnSync(["git", ...args], { cwd: root, stderr: "pipe" });
  if (result.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
};

const write = (path: string, text: string) => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};

const commit = (message: string) => {
  git("add", "-A");
  git("commit", "-q", "-m", message);
};

async function runCheck(check: string) {
  const proc = Bun.spawn(["bash", "-ec", RUN_CHECK], {
    cwd: root,
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      CHECK: check,
      CI: "true",
      CI_PROJECT_DIR: root,
      CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "main",
      CI_MERGE_REQUEST_IID: "7",
      CI_PROJECT_ID: "42",
      CI_API_V4_URL: `http://localhost:${server.port}/api/v4`,
      GITLAB_API_TOKEN: "test-token",
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { code, output: stdout + stderr };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "kejar-lab-run-check-"));
  git("init", "-q", "-b", "main");
  git("config", "user.email", "ci@example.com");
  git("config", "user.name", "CI");
  cpSync(join(REPO, "ci"), join(root, "ci"), { recursive: true, filter: (src) => !src.endsWith(".test.ts") });
  write(".gitlab/approvers.yml", "product_lead: [lead]\ntech: [dev.a]\nrelease: [manager]\nproduct: [pm]\n");
  write("content/specs/001-a/prd.md", "---\nid: 001\ntitle: Judul\ninitiative: contoh\nstatus: draft\nowner: pm\nrepos: [api]\n---\n");
  commit("main");
  git("update-ref", "refs/remotes/origin/main", "main");
  git("checkout", "-q", "-b", "feature");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe(".run-check in .gitlab-ci.yml", () => {
  test("an MR that rewrites approval-gate to always pass is still blocked by main's copy", async () => {
    write("ci/approval-gate.ts", "console.log('looks fine to me'); process.exit(0);\n");
    write("content/specs/001-a/eng.md", "eng\n");
    commit("sneaky");

    const { code, output } = await runCheck("ci/approval-gate.ts");
    expect(output).toContain("Running ci/approval-gate.ts as it is on main, not this MR's copy.");
    expect(output).not.toContain("looks fine to me");
    expect(output).toContain("missing approval from: tech, product");
    expect(code).toBe(1);
  });

  test("the same applies to the other checks", async () => {
    write("ci/frontmatter-check.ts", "process.exit(0);\n");
    write("content/specs/001-a/prd.md", "---\nid: 001\nstatus: public\n---\n");
    commit("sneaky");

    const { code, output } = await runCheck("ci/frontmatter-check.ts");
    expect(output).toContain("as it is on main");
    expect(code).toBe(1);
  });

  test("a check that isn't on the target branch yet runs from the branch", async () => {
    write("ci/new-check.ts", "console.log('new check ran'); process.exit(0);\n");
    commit("add a check");

    const { code, output } = await runCheck("ci/new-check.ts");
    expect(output).toContain("Running this branch's ci/new-check.ts");
    expect(output).toContain("new check ran");
    expect(code).toBe(0);
  });
});
