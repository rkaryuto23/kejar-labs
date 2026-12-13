// amendment-notify: the comment text, and end-to-end runs in a real git repo against a fake
// GitLab API that stores comments, so re-runs are tested for real.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hasNotice, noticeBody, noticeMarker } from "./lib/amendment-notice";

const SCRIPT = join(import.meta.dir, "amendment-notify.ts");
const PROJECT = "idsdeveloper/kejar/kejar-lab";
const prd = (status: string, body = "Masalah: …") =>
  `---\nid: 001\ntitle: Memilih siswa untuk jadwal\ninitiative: contoh\nstatus: ${status}\nowner: pm\nrepos: [api]\n---\n\n${body}\n`;

describe("noticeBody", () => {
  const mr = { iid: 42, title: "Ubah teks tombol", webUrl: "https://gitlab.example/mr/42" };

  test("names the spec, links the MR with its title, and carries the marker", () => {
    const body = noticeBody(mr, [
      { number: "001", title: "Memilih siswa untuk jadwal", changes: ["content/specs/001-a/prd.md"] },
    ]);
    expect(body).toContain("[!42 Ubah teks tombol](https://gitlab.example/mr/42)");
    expect(body).toContain("**001: Memilih siswa untuk jadwal**, changed: `content/specs/001-a/prd.md`");
    expect(body.endsWith(noticeMarker(42))).toBe(true);
  });

  test("hasNotice matches only this MR's marker", () => {
    const body = noticeBody(mr, []);
    expect(hasNotice(["unrelated", body], 42)).toBe(true);
    expect(hasNotice([body], 4)).toBe(false);
    expect(hasNotice([noticeMarker(420)], 42)).toBe(false);
  });
});

let root: string;
let before = "";
let mergeRequests: Record<string, unknown>[] = [];
let notes: Map<number, string[]>;
let posts: { iid: number; body: string }[] = [];
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      if (request.headers.get("PRIVATE-TOKEN") !== "write-token") return new Response("", { status: 401 });
      const url = new URL(request.url);
      const path = url.pathname.replace("/api/v4/projects/42", "");
      if (/^\/repository\/commits\/[0-9a-f]+\/merge_requests$/.test(path)) return Response.json(mergeRequests);
      const match = path.match(/^\/issues\/(\d+)\/notes$/);
      if (match) {
        const iid = Number(match[1]);
        const list = notes.get(iid);
        if (!list) return new Response("", { status: 404, statusText: "Not Found" });
        if (request.method === "POST") {
          const { body } = (await request.json()) as { body: string };
          list.push(body);
          posts.push({ iid, body });
          return Response.json({ id: list.length });
        }
        const page = Number(url.searchParams.get("page") ?? 1);
        const perPage = Number(url.searchParams.get("per_page") ?? 20);
        return Response.json(list.slice((page - 1) * perPage, page * perPage).map((body) => ({ body })));
      }
      return new Response("", { status: 404 });
    },
  });
});

afterAll(() => {
  server.stop(true);
});

const git = (...args: string[]) => {
  const result = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.toString().trim();
};
const write = (path: string, text: string) => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};
const commit = (message: string) => {
  git("add", "-A");
  git("commit", "-q", "-m", message);
};

const amendment = (description: string, labels = ["amendment"]) => ({
  iid: 42,
  state: "merged",
  title: "Ubah teks tombol",
  web_url: "https://gitlab.example/mr/42",
  description,
  labels,
  target_branch: "main",
});

async function run(env: Record<string, string> = {}) {
  const proc = Bun.spawn(["bun", SCRIPT, root], {
    env: {
      PATH: process.env.PATH ?? "",
      HOME: process.env.HOME ?? "",
      CI: "true",
      CI_COMMIT_BRANCH: "main",
      CI_COMMIT_BEFORE_SHA: before,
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
  root = mkdtempSync(join(tmpdir(), "kejar-lab-notify-"));
  notes = new Map([
    [12, ["Started on this."]],
    [15, []],
  ]);
  posts = [];
  mergeRequests = [];
  git("init", "-q", "-b", "main");
  git("config", "user.email", "ci@example.com");
  git("config", "user.name", "CI");
  write("content/specs/001-pemilihan-siswa/prd.md", prd("approved"));
  commit("base");
  before = git("rev-parse", "HEAD");
  // The merged amendment, as main now has it.
  write("content/specs/001-pemilihan-siswa/prd.md", prd("approved", "Masalah baru"));
  commit("Merge branch 'amend' into 'main'");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("amendment-notify job", () => {
  test("comments once on each listed issue, naming the spec and the MR", async () => {
    mergeRequests = [amendment("## Affected issues\n- #12\n- #15\n")];
    const { code, output } = await run();
    expect(output).toContain("commented on #12 about !42");
    expect(output).toContain("commented on #15 about !42");
    expect(posts.map((p) => p.iid)).toEqual([12, 15]);
    expect(posts[0].body).toContain("**001: Memilih siswa untuk jadwal**");
    expect(posts[0].body).toContain("content/specs/001-pemilihan-siswa/prd.md");
    expect(posts[0].body).toContain("[!42 Ubah teks tombol](https://gitlab.example/mr/42)");
    expect(code).toBe(0);
  });

  test("re-running posts nothing twice", async () => {
    mergeRequests = [amendment("Affected issues: #12, #15")];
    expect((await run()).code).toBe(0);
    const { code, output } = await run();
    expect(output).toContain("#12 already has the notice for !42; skipped.");
    expect(posts).toHaveLength(2);
    expect(code).toBe(0);
  });

  test("finds an earlier notice past the first page of comments", async () => {
    notes.set(12, [...Array.from({ length: 100 }, (_, i) => `comment ${i}`), noticeMarker(42)]);
    mergeRequests = [amendment("Affected issues: #12")];
    expect((await run()).code).toBe(0);
    expect(posts).toEqual([]);
  });

  test("Affected issues: none posts nothing", async () => {
    mergeRequests = [amendment("Affected issues: none")];
    const { code, output } = await run();
    expect(output).toContain("nothing to notify");
    expect(posts).toEqual([]);
    expect(code).toBe(0);
  });

  test("an MR without the amendment label, or not merged, posts nothing", async () => {
    mergeRequests = [amendment("Affected issues: #12", ["phase::1"]), { ...amendment("Affected issues: #12"), state: "opened" }];
    const { code, output } = await run();
    expect(output).toContain("doesn't come from a merged MR labelled amendment");
    expect(posts).toEqual([]);
    expect(code).toBe(0);
  });

  test("an issue it can't comment on fails the job after commenting on the rest", async () => {
    mergeRequests = [amendment("Affected issues: #12, #99, #15")];
    const { code, output } = await run();
    expect(output).toContain("couldn't comment on #99 about !42");
    expect(output).toContain("1 notice(s) not posted");
    expect(posts.map((p) => p.iid)).toEqual([12, 15]);
    expect(code).toBe(1);
  });

  test("a description edited after merging into an invalid one fails loudly", async () => {
    mergeRequests = [amendment("No section any more.")];
    const { code, output } = await run();
    expect(output).toContain("Notify its affected issues by hand");
    expect(code).toBe(1);
  });

  test("a missing token is a setup error", async () => {
    const { code, output } = await run({ GITLAB_WRITE_TOKEN: "" });
    expect(output).toContain("GITLAB_WRITE_TOKEN not set");
    expect(code).toBe(2);
  });
});
