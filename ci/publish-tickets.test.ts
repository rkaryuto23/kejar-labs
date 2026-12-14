// End to end: the publish-tickets CLI against a fake GitLab (REST + GraphQL), in a real git clone.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { projectFromRemote } from "./lib/gitlab";

const PATH = "idsdeveloper/kejar/labs";
interface Created { iid: number; title: string; description: string; labels: string[]; parent?: number; type: "issue" | "task" }
let created: Created[] = [];
let failTaskOnce = false;
let server: ReturnType<typeof Bun.serve>;

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === "/api/graphql") {
        if (request.headers.get("Authorization") !== "Bearer pat") return new Response("", { status: 401 });
        const { query, variables } = (await request.json()) as { query: string; variables: Record<string, any> };
        if (query.includes("KejarTaskType")) {
          return Response.json({
            data: { project: variables.path === PATH ? { workItemTypes: { nodes: [{ id: "gid://gitlab/WorkItems::Type/5" }] } } : null },
          });
        }
        if (query.includes("mutation KejarTask")) {
          if (failTaskOnce) {
            failTaskOnce = false;
            return Response.json({ errors: [{ message: "Internal server error" }] });
          }
          const input = variables.input;
          if (input.workItemTypeId !== "gid://gitlab/WorkItems::Type/5" || input.namespacePath !== PATH) return Response.json({ errors: [{ message: "bad input" }] });
          const iid = created.length + 1;
          const parent = Number(String(input.hierarchyWidget.parentId).split("/").pop()) - 1000;
          created.push({ iid, title: input.title, description: input.descriptionWidget.description, labels: [], parent, type: "task" });
          return Response.json({ data: { workItemCreate: { workItem: { iid: String(iid), webUrl: `http://x/${iid}` }, errors: [] } } });
        }
        return Response.json({ errors: [{ message: "unknown query" }] });
      }
      if (request.headers.get("PRIVATE-TOKEN") !== "pat") return new Response("", { status: 401 });
      const prefix = `/api/v4/projects/${encodeURIComponent(PATH)}`;
      if (!url.pathname.startsWith(prefix)) return new Response("", { status: 404 });
      const path = url.pathname.slice(prefix.length);
      const body = (request.method === "GET" ? {} : await request.json()) as Record<string, string>;
      if (path === "/issues" && request.method === "POST") {
        const iid = created.length + 1;
        created.push({ iid, title: body.title, description: body.description, labels: body.labels.split(","), type: "issue" });
        return Response.json({ iid, web_url: `http://x/${iid}` });
      }
      const match = path.match(/^\/issues\/(\d+)$/);
      if (match && request.method === "GET") {
        // Global ids differ from iids, as on GitLab.
        const item = created.find((c) => c.iid === Number(match[1]));
        return item ? Response.json({ iid: item.iid, id: 1000 + item.iid }) : new Response("", { status: 404 });
      }
      if (match && request.method === "PUT") {
        const item = created.find((c) => c.iid === Number(match[1]))!;
        item.labels.push(...body.add_labels.split(","));
        return Response.json({ iid: item.iid });
      }
      return new Response("", { status: 404 });
    },
  });
});
afterAll(() => server.stop(true));

let root = "";
const write = (path: string, text: string) => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};
// Async: the fake GitLab runs in this process, so a sync spawn would block it.
const run = async (...args: string[]) => {
  const child = Bun.spawn(["bun", join(import.meta.dir, "publish-tickets.ts"), ...args], {
    cwd: root,
    env: { ...process.env, GITLAB_TOKEN: "pat", KEJAR_LAB_GITLAB_URL: `http://localhost:${server.port}` },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  return { code, out, err };
};
const prd = (status: string) =>
  `---\nid: 007\ntitle: Absensi lewat kode QR\ninitiative: absensi-kelas\nstatus: ${status}\nowner: rani.product\nrepos: [matrikulasi, api]\n---\n`;
const ticket = (key: string, extra: string, body: string) =>
  `---\nkey: "${key}"\n${extra}\n---\n\n## What to build\n\n${body}\n\n## Acceptance criteria\n\n- [ ] It works end to end\n`;

beforeEach(() => {
  created = [];
  root = mkdtempSync(join(tmpdir(), "tickets-"));
  Bun.spawnSync(["git", "init", "-q"], { cwd: root });
  Bun.spawnSync(["git", "remote", "add", "origin", `git@gitlab.com:${PATH}.git`], { cwd: root });
  write("content/specs/007-absensi-kode-qr/prd.md", prd("approved"));
  write("content/specs/007-absensi-kode-qr/eng.md", "# eng\n");
  write(
    ".tickets/007/01-api-kode-qr.md",
    ticket("01", "title: API issues rotating QR codes\ntype: afk\nrepos: [api]", "Codes valid 30 seconds."),
  );
  write(
    ".tickets/007/02-guru-tampilkan-qr.md",
    ticket("02", "title: Guru shows the QR code\ntype: afk\nrepos: [api, matrikulasi]\nblocked_by: [\"01\"]", "Guru screen.") +
      "\n## Task: api\n\nList scans.\n\n## Task: matrikulasi\n\nShow the code.\n",
  );
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("publish-tickets", () => {
  test("dry run prints the plan and calls nothing", async () => {
    const result = await run(".tickets/007");
    expect(result.code).toBe(0);
    expect(result.out).toContain("1. 01 API issues rotating QR codes\n   labels: spec::007, repo::api, afk\n   blocked by: none");
    expect(result.out).toContain("   child task: Guru shows the QR code (matrikulasi)");
    expect(result.out).toContain("Dry run: nothing was created. Run again with --publish to create these.");
    expect(created).toEqual([]);
  });

  test("publishes in order with real numbers, child tasks under their parent, and records numbers", async () => {
    const result = await run(".tickets/007", "--publish");
    expect(result.err).toBe("");
    expect(result.code).toBe(0);
    expect(created.map(({ iid, title, type, parent, labels }) => ({ iid, title, type, parent, labels }))).toEqual([
      { iid: 1, title: "API issues rotating QR codes", type: "issue", parent: undefined, labels: ["spec::007", "repo::api", "afk"] },
      { iid: 2, title: "Guru shows the QR code", type: "issue", parent: undefined, labels: ["spec::007", "repo::api", "repo::matrikulasi", "afk"] },
      { iid: 3, title: "Guru shows the QR code (api)", type: "task", parent: 2, labels: ["spec::007", "repo::api", "afk"] },
      { iid: 4, title: "Guru shows the QR code (matrikulasi)", type: "task", parent: 2, labels: ["spec::007", "repo::matrikulasi", "afk"] },
    ]);
    expect(created[1].description).toContain(`## Parent\n\n[Spec 007: Absensi lewat kode QR](https://gitlab.com/${PATH}/-/blob/main/content/specs/007-absensi-kode-qr/prd.md)`.replace("https://gitlab.com", `http://localhost:${server.port}`));
    expect(created[1].description).toContain("## Blocked by\n\n- #1");
    expect(created[3].description).toContain("Show the code.");
    expect(readFileSync(join(root, ".tickets/007/02-guru-tampilkan-qr.md"), "utf8")).toContain("issue: 2\ntasks: { api: 3, matrikulasi: 4 }\n---");
  });

  test("a run that fails halfway continues where it stopped, without duplicates", async () => {
    failTaskOnce = true;
    const first = await run(".tickets/007", "--publish");
    expect(first.code).toBe(1);
    expect(first.err).toContain("Internal server error");
    expect(first.err).toContain("run again to continue");
    expect(created.map((c) => c.title)).toEqual(["API issues rotating QR codes", "Guru shows the QR code"]);

    const second = await run(".tickets/007", "--publish");
    expect(second.code).toBe(0);
    expect(second.out).toContain("exists  #1 API issues rotating QR codes");
    expect(created.map((c) => c.title)).toEqual([
      "API issues rotating QR codes",
      "Guru shows the QR code",
      "Guru shows the QR code (api)",
      "Guru shows the QR code (matrikulasi)",
    ]);
  });

  test("refuses to publish before approval or without eng.md; the dry run says why", async () => {
    write("content/specs/007-absensi-kode-qr/prd.md", prd("in-review"));
    rmSync(join(root, "content/specs/007-absensi-kode-qr/eng.md"));
    expect((await run(".tickets/007")).out).toContain("Before publishing: the spec is in-review, not approved yet; the spec has no eng.md yet.");
    const result = await run(".tickets/007", "--publish");
    expect(result.code).toBe(1);
    expect(result.err).toContain("not publishing: the spec is in-review, not approved yet; the spec has no eng.md yet.");
    expect(created).toEqual([]);
  });

  test("bad drafts stop everything", async () => {
    write(".tickets/007/03-wali.md", ticket("03", "title: Wali\ntype: afk\nrepos: [rapor]\nblocked_by: [\"09\"]", "x"));
    const result = await run(".tickets/007", "--publish");
    expect(result.code).toBe(1);
    expect(result.err).toContain("repo rapor isn't in the spec's repos (matrikulasi, api)");
    expect(result.err).toContain("blocked_by 09, but no ticket has that key");
    expect(created).toEqual([]);
  });
});

describe("projectFromRemote", () => {
  test("https and ssh remotes", () => {
    const expected = { webUrl: "https://gitlab.com", apiUrl: "https://gitlab.com/api/v4", path: PATH };
    expect(projectFromRemote(`https://gitlab.com/${PATH}.git\n`)).toEqual(expected);
    expect(projectFromRemote(`https://oauth2:tok@gitlab.com/${PATH}`)).toEqual(expected);
    expect(projectFromRemote(`git@gitlab.com:${PATH}.git`)).toEqual(expected);
    expect(projectFromRemote(`ssh://git@gitlab.com/${PATH}.git`)).toEqual(expected);
    expect(projectFromRemote("not a url")).toBeNull();
  });
});
