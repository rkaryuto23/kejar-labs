// End to end: ticket-info and spec-tickets against a fake GitLab REST API, in a real git clone.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listIssues } from "./lib/gitlab";

const PATH = "idsdeveloper/kejar/labs";
interface Fake { iid: number; title: string; state: "opened" | "closed"; labels: string[]; description: string; issue_type: "issue" | "task" }
let issues: Fake[] = [];
let server: ReturnType<typeof Bun.serve>;

// Shaped as /to-tickets publishes them (see ticket-graph.test.ts for the round trip).
const blocked = (...n: number[]) => `## Blocked by\n\n${n.length ? n.map((i) => `- #${i}`).join("\n") : "None: can start immediately."}\n\n---\n_closing note_`;
const fixture = (): Fake[] => [
  { iid: 10, title: "API issues QR codes", state: "opened", labels: ["spec::007", "repo::api", "afk"], description: `## Parent\n\nspec\n\n## What to build\n\nCodes.\n\n${blocked()}`, issue_type: "issue" },
  { iid: 11, title: "Guru shows the QR code", state: "opened", labels: ["spec::007", "repo::api", "repo::matrikulasi", "hitl"], description: `## What to build\n\nScreen.\n\n${blocked(10)}`, issue_type: "issue" },
  { iid: 12, title: "Guru shows the QR code (api)", state: "opened", labels: ["spec::007", "repo::api", "hitl"], description: "List scans.\n\n---\n_Part of #11. The api MR closes this task._", issue_type: "task" },
  { iid: 13, title: "Guru shows the QR code (matrikulasi)", state: "opened", labels: ["spec::007", "repo::matrikulasi", "hitl"], description: "Show it.\n\n---\n_Part of #11. The matrikulasi MR closes this task._", issue_type: "task" },
  { iid: 14, title: "Siswa scans the code", state: "opened", labels: ["spec::007", "repo::matrikulasi", "afk"], description: `## What to build\n\nScan.\n\n${blocked(11)}`, issue_type: "issue" },
  { iid: 20, title: "Another spec's ticket", state: "opened", labels: ["spec::008", "repo::api", "afk"], description: blocked(), issue_type: "issue" },
];

beforeAll(() => {
  server = Bun.serve({
    port: 0,
    fetch(request) {
      if (request.headers.get("PRIVATE-TOKEN") !== "pat") return new Response("", { status: 401 });
      const url = new URL(request.url);
      const prefix = `/api/v4/projects/${encodeURIComponent(PATH)}`;
      if (!url.pathname.startsWith(prefix) || request.method !== "GET") return new Response("", { status: 404 });
      const path = url.pathname.slice(prefix.length);
      const out = (i: Fake) => ({ ...i, web_url: `https://gitlab.com/${PATH}/-/issues/${i.iid}` });
      if (path === "/issues") {
        const labels = (url.searchParams.get("labels") ?? "").split(",").filter(Boolean);
        const type = url.searchParams.get("issue_type");
        const page = Number(url.searchParams.get("page") ?? 1);
        const per = Number(url.searchParams.get("per_page") ?? 20);
        const all = issues.filter((i) => labels.every((l) => i.labels.includes(l)) && (!type || i.issue_type === type));
        return Response.json(all.slice((page - 1) * per, page * per).map(out));
      }
      const match = path.match(/^\/issues\/(\d+)$/);
      const issue = match && issues.find((i) => i.iid === Number(match[1]));
      return issue ? Response.json(out(issue)) : Response.json({ message: "404 Not found" }, { status: 404 });
    },
  });
});
afterAll(() => server.stop(true));

let root = "";
const write = (path: string, text: string) => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};
const run = async (script: string, ...args: string[]) => {
  const child = Bun.spawn(["bun", join(import.meta.dir, script), ...args], {
    cwd: root,
    env: { ...process.env, GITLAB_TOKEN: "pat", KEJAR_LAB_GITLAB_URL: `http://localhost:${server.port}` },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  return { code, out, err, json: code === 0 ? JSON.parse(out) : null };
};

beforeEach(() => {
  issues = fixture();
  root = mkdtempSync(join(tmpdir(), "ticket-scripts-"));
  Bun.spawnSync(["git", "init", "-q"], { cwd: root });
  Bun.spawnSync(["git", "remote", "add", "origin", `https://gitlab.com/${PATH}.git`], { cwd: root });
  write(
    "content/specs/007-absensi-kode-qr/prd.md",
    "---\nid: 007\ntitle: Absensi lewat kode QR\ninitiative: absensi-kelas\nstatus: approved\nowner: rani.product\nrepos: [matrikulasi, api]\n---\n",
  );
  write("content/specs/007-absensi-kode-qr/eng.md", "# eng\n");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("ticket-info", () => {
  test("a cross-repo ticket: its task is what this repo's MR closes", async () => {
    issues.find((i) => i.iid === 10)!.state = "closed";
    const r = await run("ticket-info.ts", "#11", "--repo", "matrikulasi");
    expect(r.err).toBe("");
    expect(r.json.ticket).toMatchObject({ iid: 11, spec: "007", repos: ["api", "matrikulasi"], type: "hitl", blockedBy: [10] });
    expect(r.json.ticket.tasks).toMatchObject({ api: { iid: 12 }, matrikulasi: { iid: 13 } });
    expect(r.json.blockers).toEqual([{ iid: 10, title: "API issues QR codes", open: false, url: `https://gitlab.com/${PATH}/-/issues/10` }]);
    expect(r.json.spec).toMatchObject({ number: "007", folder: "content/specs/007-absensi-kode-qr", status: "approved", hasEng: true });
    expect(r.json.closes).toEqual({ ref: `Closes ${PATH}#13`, target: "task", iid: 13 });
    expect(r.json.description).toContain("Screen.");
    expect(r.json.warnings).toEqual(["hitl: a person must decide, review or provide something along the way."]);
  });

  test("a task number leads to its ticket, for the task's repo", async () => {
    const r = await run("ticket-info.ts", `https://gitlab.com/${PATH}/-/work_items/12`);
    expect(r.json.ticket.iid).toBe(11);
    expect(r.json.repo).toBe("api");
    expect(r.json.closes).toEqual({ ref: `Closes ${PATH}#12`, target: "task", iid: 12 });
    expect(r.json.warnings).toContain("#12 is a child task; its ticket is #11.");
    expect(r.json.warnings).toContain("blocked by open ticket(s) #10.");
  });

  test("a single-repo ticket closes itself; a repo it doesn't touch gets no reference", async () => {
    expect((await run("ticket-info.ts", "10", "--repo", "api")).json.closes).toEqual({ ref: `Closes ${PATH}#10`, target: "issue", iid: 10 });
    const other = await run("ticket-info.ts", "10", "--repo", "matrikulasi");
    expect(other.json.closes).toBeNull();
    expect(other.json.warnings).toContain("#10 is for api, not matrikulasi");
  });

  test("a spec that isn't approved, or a missing issue, is reported", async () => {
    write("content/specs/007-absensi-kode-qr/prd.md", "---\nid: 007\ntitle: Absensi\ninitiative: a\nstatus: in-review\nowner: r\nrepos: [api]\n---\n");
    expect((await run("ticket-info.ts", "10")).json.warnings).toContain("spec 007 is in-review, not approved.");
    const missing = await run("ticket-info.ts", "99");
    expect(missing.code).toBe(1);
    expect(missing.err).toContain(`${PATH} has no issue #99.`);
  });

  test("without GITLAB_TOKEN it says what to create", async () => {
    const child = Bun.spawn(["bun", join(import.meta.dir, "ticket-info.ts"), "10"], { cwd: root, env: { ...process.env, GITLAB_TOKEN: "" }, stderr: "pipe" });
    const [err, code] = await Promise.all([new Response(child.stderr).text(), child.exited]);
    expect(code).toBe(1);
    expect(err).toContain("GITLAB_TOKEN is not set");
  });
});

describe("spec-tickets", () => {
  test("lists the spec's tickets with states and the frontier", async () => {
    const r = await run("spec-tickets.ts", "7");
    expect(r.err).toBe("");
    expect(r.json.tickets.map((t: { iid: number; state: string; waitingOn: number[] }) => [t.iid, t.state, t.waitingOn])).toEqual([
      [10, "ready", []],
      [11, "waiting", [10]],
      [14, "waiting", [11]],
    ]);
    expect(r.json.frontier).toEqual([10]);
    expect(r.json.remaining).toBe(3);
    expect(r.json.problems).toEqual([]);
  });

  test("tickets done on the integration branch move the frontier and give one repo's closing lines", async () => {
    const r = await run("spec-tickets.ts", "007", "--done", "10,11", "--repo", "api");
    expect(r.json.frontier).toEqual([14]);
    expect(r.json.closes).toEqual([`Closes ${PATH}#10`, `Closes ${PATH}#12`]);
    const fe = await run("spec-tickets.ts", "007", "--done", "10,11,14", "--repo", "matrikulasi");
    expect(fe.json.closes).toEqual([`Closes ${PATH}#13`, `Closes ${PATH}#14`]);
    expect(fe.json.remaining).toBe(0);
  });

  test("blockers from another spec are looked up and reported", async () => {
    issues.find((i) => i.iid === 10)!.description = blocked(20);
    const r = await run("spec-tickets.ts", "007");
    expect(r.json.frontier).toEqual([]);
    expect(r.json.problems).toEqual(["#20 blocks a ticket but belongs to another spec (open)"]);
    issues.find((i) => i.iid === 20)!.state = "closed";
    expect((await run("spec-tickets.ts", "007")).json.frontier).toEqual([10]);
  });

  test("a spec with no tickets says to run /to-tickets", async () => {
    issues = [];
    const r = await run("spec-tickets.ts", "007");
    expect(r.code).toBe(1);
    expect(r.err).toContain("run /to-tickets 007 first");
  });
});

test("listIssues reads every page", async () => {
  issues = Array.from({ length: 230 }, (_, i) => ({ iid: i + 1, title: `t${i}`, state: "opened" as const, labels: ["spec::009"], description: "", issue_type: "issue" as const }));
  const all = await listIssues({ apiUrl: `http://localhost:${server.port}/api/v4`, projectId: PATH, token: "pat" }, { labels: "spec::009" });
  expect(all.length).toBe(230);
  expect(all[229].iid).toBe(230);
});
