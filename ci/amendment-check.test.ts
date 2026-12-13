// End to end: runs ci/amendment-check.ts in a real git repo against a fake GitLab API.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = join(import.meta.dir, "amendment-check.ts");
const PROJECT = "idsdeveloper/kejar/kejar-lab";
const prd = (status: string, body = "Masalah: …") =>
  `---\nid: 001\ntitle: Judul\ninitiative: contoh\nstatus: ${status}\nowner: pm\nrepos: [api]\n---\n\n${body}\n`;

let root: string;
let description = "";
let labels: string[] = [];
let labelCalls: Record<string, string>[] = [];
const issues = new Set([12, 15]);
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      if (request.headers.get("PRIVATE-TOKEN") !== "write-token") return new Response("", { status: 401 });
      const path = new URL(request.url).pathname.replace("/api/v4/projects/42", "");
      if (path === "/merge_requests/7" && request.method === "GET") {
        return Response.json({ author: { username: "pm" }, description, labels });
      }
      if (path === "/merge_requests/7" && request.method === "PUT") {
        const body = (await request.json()) as Record<string, string>;
        labelCalls.push(body);
        if (body.add_labels) labels = [...labels, ...body.add_labels.split(",")];
        if (body.remove_labels) labels = labels.filter((l) => !body.remove_labels.split(",").includes(l));
        return Response.json({ labels });
      }
      const issue = path.match(/^\/issues\/(\d+)$/);
      if (issue) return issues.has(Number(issue[1])) ? Response.json({ iid: Number(issue[1]) }) : new Response("", { status: 404 });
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
  const proc = Bun.spawn(["bun", SCRIPT, "--base", "main", root], {
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      CI: "true",
      CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "main",
      CI_MERGE_REQUEST_IID: "7",
      CI_PROJECT_ID: "42",
      CI_PROJECT_PATH: PROJECT,
      CI_API_V4_URL: `http://localhost:${server.port}/api/v4`,
      GITLAB_WRITE_TOKEN: "write-token",
      ...env,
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
  root = mkdtempSync(join(tmpdir(), "kejar-lab-amendment-check-"));
  description = "";
  labels = [];
  labelCalls = [];
  git("init", "-q", "-b", "main");
  git("config", "user.email", "ci@example.com");
  git("config", "user.name", "CI");
  write("content/specs/001-a/prd.md", prd("approved"));
  write("content/specs/001-a/prototype/index.html", "<h1>v1</h1>\n");
  commit("base");
  git("checkout", "-q", "-b", "feature");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("amendment-check job", () => {
  test("an MR that doesn't amend passes without labelling", async () => {
    write("content/specs/001-a/eng.md", "eng\n");
    commit("eng only");
    const { code, output } = await run();
    expect(output).toContain("doesn't amend any approved spec");
    expect(labelCalls).toEqual([]);
    expect(code).toBe(0);
  });

  test("an amendment is labelled, and fails with an example when Affected issues is missing", async () => {
    write("content/specs/001-a/prototype/index.html", "<h1>v2</h1>\n");
    commit("amend");
    description = "Ubah judul halaman.";

    const { code, output } = await run();
    expect(labelCalls).toEqual([{ add_labels: "amendment" }]);
    expect(output).toContain("spec 001 (approved): content/specs/001-a/prototype/index.html");
    expect(output).toContain("no Affected issues section");
    expect(output).toContain("## Affected issues\n- #12");
    expect(output).toContain("Affected issues: none");
    expect(output).toContain("click Retry on this job");
    expect(code).toBe(1);
  });

  test("passes with Affected issues: none, without labelling twice", async () => {
    write("content/specs/001-a/prd.md", prd("approved", "Masalah baru"));
    commit("amend");
    description = "Ubah teks.\n\nAffected issues: none";
    labels = ["amendment"];
    const { code } = await run();
    expect(labelCalls).toEqual([]);
    expect(code).toBe(0);
  });

  test("passes when every listed issue exists; fails naming the ones that don't", async () => {
    write("content/specs/001-a/prd.md", prd("approved", "Masalah baru"));
    commit("amend");

    description = "## Affected issues\n- #12\n- #15\n";
    let result = await run();
    expect(result.output).toContain("Affected issues: #12, #15.");
    expect(result.code).toBe(0);

    description = `## Affected issues\n- #12\n- ${PROJECT}#404\n`;
    result = await run();
    expect(result.output).toContain("don't exist in idsdeveloper/kejar/kejar-lab: #404");
    expect(result.code).toBe(1);
  });

  test("removes a stale label when the MR no longer amends anything", async () => {
    labels = ["amendment", "phase::1"];
    write("README.md", "x\n");
    commit("unrelated");
    const { code, output } = await run();
    expect(labelCalls).toEqual([{ remove_labels: "amendment" }]);
    expect(output).toContain("removed the amendment label");
    expect(code).toBe(0);
  });

  test("a status-only release move is not an amendment", async () => {
    write("content/specs/001-a/prd.md", prd("staging"));
    commit("release");
    expect((await run()).code).toBe(0);
    expect(labelCalls).toEqual([]);
  });

  test("a missing write token is a setup error", async () => {
    write("content/specs/001-a/prd.md", prd("approved", "Masalah baru"));
    commit("amend");
    const { code, output } = await run({ GITLAB_WRITE_TOKEN: "" });
    expect(output).toContain("GITLAB_WRITE_TOKEN not set");
    expect(code).toBe(2);
  });
});
