// End to end: runs ci/approval-gate.ts in a real git repo against a fake GitLab API.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = join(import.meta.dir, "approval-gate.ts");
const prd = (status: string) =>
  `---\nid: 001\ntitle: Judul\ninitiative: contoh\nstatus: ${status}\nowner: pm\nrepos: [api]\n---\n`;
const APPROVERS = "product_lead: [lead]\ntech: [dev.a, dev.b]\nrelease: [manager]\nproduct: [pm]\n";

let root: string;
let author = "pm";
let approvedBy: string[] = [];
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    fetch(request) {
      if (request.headers.get("PRIVATE-TOKEN") !== "test-token") return new Response("", { status: 401 });
      const path = new URL(request.url).pathname;
      if (path === "/api/v4/projects/42/merge_requests/7") return Response.json({ author: { username: author } });
      if (path === "/api/v4/projects/42/merge_requests/7/approvals") {
        return Response.json({ approved_by: approvedBy.map((username) => ({ user: { username } })) });
      }
      return new Response("", { status: 404 });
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

async function run(env: Record<string, string> = {}) {
  const ci = {
    CI: "true",
    CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "main",
    CI_MERGE_REQUEST_IID: "7",
    CI_PROJECT_ID: "42",
    CI_API_V4_URL: `http://localhost:${server.port}/api/v4`,
    GITLAB_API_TOKEN: "test-token",
  };
  const proc = Bun.spawn(["bun", SCRIPT, "--base", "main", root], {
    env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", ...ci, ...env },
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
  root = mkdtempSync(join(tmpdir(), "kejar-lab-gate-"));
  author = "pm";
  approvedBy = [];
  git("init", "-q", "-b", "main");
  git("config", "user.email", "ci@example.com");
  git("config", "user.name", "CI");
  write(".gitlab/approvers.yml", APPROVERS);
  write("content/specs/001-a/prd.md", prd("in-review"));
  commit("base");
  git("checkout", "-q", "-b", "feature");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("approval-gate job", () => {
  test("an MR touching only non-gated files passes without approvals or API calls", async () => {
    write("content/specs/001-a/prd.md", `${prd("in-review")}\nMasalah: …\n`);
    commit("prd");
    const { code, output } = await run({ GITLAB_API_TOKEN: "wrong" });
    expect(output).toContain("nothing gated changed");
    expect(code).toBe(0);
  });

  test("an MR touching eng.md is blocked, then passes once tech approves, then fails when revoked", async () => {
    write("content/specs/001-a/eng.md", "eng\n");
    commit("eng");

    let result = await run();
    expect(result.code).toBe(1);
    expect(result.output).toContain("✗ tech: needs an approval from @dev.a, @dev.b");
    expect(result.output).toContain("missing approval from: tech");
    expect(result.output).toContain("click Run pipeline");
    expect(result.output).toContain("See CONTRIBUTING.md");

    approvedBy = ["dev.b"];
    result = await run();
    expect(result.output).toContain("✓ tech: approved by @dev.b");
    expect(result.code).toBe(0);

    approvedBy = [];
    expect((await run()).code).toBe(1);
  });

  test("the author's own approval doesn't count", async () => {
    author = "dev.a";
    approvedBy = ["dev.a"];
    write("content/specs/001-a/eng.md", "eng\n");
    commit("eng");
    const { code, output } = await run();
    expect(output).toContain("the author's own approval doesn't count");
    expect(code).toBe(1);
  });

  test("groups come from main, so an MR can't add its own approver", async () => {
    write(".gitlab/approvers.yml", APPROVERS.replace("tech: [dev.a, dev.b]", "tech: [dev.a, dev.b, friend]"));
    write("content/specs/001-a/eng.md", "eng\n");
    commit("eng + friend");
    approvedBy = ["friend"];
    expect((await run()).code).toBe(1);
  });

  test("an invalid approvers.yml on the branch fails", async () => {
    write(".gitlab/approvers.yml", `${APPROVERS}designers: [ana]\n`);
    commit("bad approvers");
    const { code, output } = await run();
    expect(output).toContain('"designers" isn\'t an approver group');
    expect(code).toBe(1);
  });

  test("a bad token is a setup error, not a silent pass", async () => {
    write("content/specs/001-a/eng.md", "eng\n");
    commit("eng");
    const { code, output } = await run({ GITLAB_API_TOKEN: "wrong" });
    expect(output).toContain("401");
    expect(code).toBe(2);
  });

  test("outside an MR pipeline it lists what an MR would need and passes", async () => {
    write("content/specs/001-a/eng.md", "eng\n");
    const { code, output } = await run({ CI_MERGE_REQUEST_IID: "", CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "", CI: "" });
    expect(output).toContain("tech: changes engineering decisions (eng.md) (content/specs/001-a/eng.md)");
    expect(code).toBe(0);
  });

  test("an approval MR is blocked until the product lead approves", async () => {
    write("content/specs/001-a/prd.md", prd("approved"));
    commit("approve 001");

    let result = await run();
    expect(result.output).toContain("✗ product_lead: needs an approval from @lead");
    expect(result.output).toContain("content/specs/001-a/prd.md (in-review → approved)");
    expect(result.code).toBe(1);

    approvedBy = ["dev.a", "manager"];
    expect((await run()).code).toBe(1);

    approvedBy = ["lead"];
    expect((await run()).code).toBe(0);
  });

  test("a release-stage MR is blocked until a release member approves", async () => {
    write("content/specs/001-a/prd.md", prd("staging"));
    commit("main: 001 is in staging");
    git("checkout", "-q", "main");
    git("merge", "-q", "--ff-only", "feature");
    git("checkout", "-q", "-b", "release");
    write("content/specs/001-a/prd.md", prd("internal"));
    commit("001 → internal");

    let result = await run();
    expect(result.output).toContain("✗ release: needs an approval from @manager");
    expect(result.code).toBe(1);

    approvedBy = ["manager"];
    expect((await run()).code).toBe(0);
  });

  test("draft ↔ in-review needs no approval", async () => {
    write("content/specs/001-a/prd.md", prd("draft"));
    commit("back to draft");
    expect((await run({ GITLAB_API_TOKEN: "wrong" })).code).toBe(0);
  });

  test("a CONTEXT.md change needs one product and one tech approval from two people", async () => {
    author = "dev.a";
    write("content/CONTEXT.md", "# Glosarium\n\n**Siswa**: student\n");
    commit("glossary");

    let result = await run();
    expect(result.output).toContain("✗ product: needs an approval from @pm");
    expect(result.output).toContain("✗ tech: needs an approval from @dev.b");
    expect(result.code).toBe(1);

    approvedBy = ["dev.b"];
    expect((await run()).code).toBe(1);

    approvedBy = ["dev.b", "pm"];
    expect((await run()).code).toBe(0);
  });

  test("changing approvers.yml itself needs product and tech", async () => {
    write(".gitlab/approvers.yml", APPROVERS.replace("product: [pm]", "product: [pm, pm2]"));
    commit("add pm2");
    const { code, output } = await run();
    expect(output).toContain("✗ product:");
    expect(output).toContain("✗ tech:");
    expect(code).toBe(1);
  });

  test("an amendment to an approved spec needs the product lead", async () => {
    write("content/specs/001-a/prd.md", prd("approved"));
    commit("approve");
    git("checkout", "-q", "main");
    git("merge", "-q", "--ff-only", "feature");
    git("checkout", "-q", "-b", "amend");
    write("content/specs/001-a/prd.md", `${prd("approved")}\nCerita baru.\n`);
    commit("amend");

    let result = await run();
    expect(result.output).toContain("✗ product_lead: needs an approval from @lead");
    expect(result.output).toContain("amends a spec that is already approved: content/specs/001-a/prd.md");
    expect(result.code).toBe(1);

    approvedBy = ["lead"];
    expect((await run()).code).toBe(0);
  });
});
