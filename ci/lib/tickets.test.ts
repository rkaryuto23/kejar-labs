import { describe, expect, test } from "bun:test";
import { checkSet, issueDescription, labelsFor, parseTicket, publishOrder, type Ticket, taskDescription, withIssueNumbers } from "./tickets";

const BODY = "## What to build\n\nGuru shows a QR code.\n\n## Acceptance criteria\n\n- [ ] The code changes every 30 seconds\n";

function draft(front: Record<string, string>, body = BODY) {
  const lines = Object.entries(front).map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join("\n")}\n---\n\n${body}`;
}
const BASE = { key: '"01"', title: "Guru shows a rotating QR code", type: "afk", repos: "[api]" };

function ok(file: string, text: string): Ticket {
  const result = parseTicket(file, text);
  if (!result.ok) throw new Error(result.problems.join("; "));
  return result.ticket;
}
const problems = (file: string, text: string) => {
  const result = parseTicket(file, text);
  return result.ok ? [] : result.problems;
};

describe("parseTicket", () => {
  test("a single-repo ticket", () => {
    expect(ok("01-qr.md", draft(BASE))).toEqual({
      file: "01-qr.md",
      key: "01",
      title: "Guru shows a rotating QR code",
      type: "afk",
      repos: ["api"],
      blockedBy: [],
      body: BODY.trim(),
      tasks: {},
      issue: null,
      taskIssues: {},
    });
  });

  test("an unquoted key keeps its padding; numeric blockers are padded", () => {
    const t = ok("02-scan.md", draft({ ...BASE, key: "02", blocked_by: "[1]" }));
    expect([t.key, t.blockedBy]).toEqual(["02", ["01"]]);
  });

  test("a cross-repo ticket splits its Task sections off the body", () => {
    const body = `${BODY}\n## Task: api\n\nEndpoint.\n\n## Task: matrikulasi\n\nScreen.\n`;
    const t = ok("01-qr.md", draft({ ...BASE, repos: "[api, matrikulasi]", issue: "42", tasks: "{ api: 43 }" }, body));
    expect(t.body).toBe(BODY.trim());
    expect(t.tasks).toEqual({ api: "Endpoint.", matrikulasi: "Screen." });
    expect([t.issue, t.taskIssues]).toEqual([42, { api: 43 }]);
  });

  test("each missing or wrong field is named", () => {
    expect(problems("1-qr.md", "no frontmatter")).toEqual(["file name must be NN-slug.md, e.g. 01-guru-shows-qr.md", "has no frontmatter (--- block at the top)"]);
    expect(problems("01-qr.md", draft({ key: '"02"', type: "maybe", repos: "[]", blocked_by: "01" }, "Text only."))).toEqual([
      "key 02 doesn't match the file name's number 01",
      "missing title",
      'type must be afk or hitl, not "maybe"',
      "repos must list at least one repo, e.g. [api]",
      'blocked_by must be a list of keys, e.g. ["01"], or left out',
      'the body needs a "## What to build" section',
      'the body needs a "## Acceptance criteria" section',
    ]);
    expect(problems("01-qr.md", draft(BASE, "## What to build\n\nX\n\n## Acceptance criteria\n\nnone\n"))).toEqual([
      "Acceptance criteria needs at least one checkbox line (- [ ] …)",
    ]);
  });

  test("Task sections must match repos exactly", () => {
    expect(problems("01-qr.md", draft({ ...BASE, repos: "[api, matrikulasi]" }, `${BODY}\n## Task: api\n\nX\n\n## Task: rapor\n\nY\n`))).toEqual([
      'crosses repos, so it needs a "## Task: matrikulasi" section',
      "has a Task section for rapor, which isn't in its repos",
    ]);
    expect(problems("01-qr.md", draft(BASE, `${BODY}\n## Task: api\n\nX\n`))).toEqual([
      "Task sections are only for tickets that cross repos; put the work in What to build",
    ]);
  });
});

describe("checkSet and publishOrder", () => {
  const t = (key: string, blockedBy: string[] = [], repos = ["api"]) =>
    ({ ...ok(`${key}-x.md`, draft({ ...BASE, key: `"${key}"` })), blockedBy, repos }) as Ticket;

  test("repos outside the spec, unknown and self blockers, duplicate keys", () => {
    const set = [t("01", ["01"], ["rapor"]), t("02", ["09"]), { ...t("02"), file: "02-y.md" }];
    expect(checkSet(set, ["api"])).toEqual([
      { file: "01-x.md", problems: ["repo rapor isn't in the spec's repos (api)", "is blocked by itself"] },
      { file: "02-x.md", problems: ["key 02 is used by more than one ticket", "blocked_by 09, but no ticket has that key"] },
      { file: "02-y.md", problems: ["key 02 is used by more than one ticket"] },
    ]);
  });

  test("a circle of blockers is reported once", () => {
    expect(checkSet([t("01", ["03"]), t("02", ["01"]), t("03", ["02"])], ["api"])).toEqual([
      { file: "01-x.md", problems: ["blocked_by goes round in a circle: 01 → 03 → 02 → 01"] },
    ]);
  });

  test("blockers come first; otherwise by key", () => {
    const order = publishOrder([t("01", ["03"]), t("02"), t("03"), t("04", ["01", "02"])]);
    expect(order.map((x) => x.key)).toEqual(["02", "03", "01", "04"]);
  });
});

describe("issue text", () => {
  const spec = { number: "007", title: "Absensi lewat kode QR", prdUrl: "https://gitlab.example/g/labs/-/blob/main/content/specs/007-a/prd.md", projectPath: "g/labs" };

  test("labels: spec, each repo, type", () => {
    const t = ok("01-qr.md", draft({ ...BASE, repos: "[api, matrikulasi]", type: "hitl" }, `${BODY}\n## Task: api\n\nX\n\n## Task: matrikulasi\n\nY\n`));
    expect(labelsFor(spec, t)).toEqual(["spec::007", "repo::api", "repo::matrikulasi", "hitl"]);
    expect(labelsFor(spec, t, ["api"])).toEqual(["spec::007", "repo::api", "hitl"]);
  });

  test("single-repo issue: parent, body, blocked by real numbers, closing note", () => {
    const t = ok("02-scan.md", draft({ ...BASE, key: '"02"', blocked_by: '["01"]' }));
    expect(issueDescription(spec, t, () => 41)).toBe(
      [
        "## Parent\n\n[Spec 007: Absensi lewat kode QR](https://gitlab.example/g/labs/-/blob/main/content/specs/007-a/prd.md)",
        BODY.trim(),
        "## Blocked by\n\n- #41",
        "---\n_The api MR closes this issue: `Closes g/labs#<this issue>`._",
      ].join("\n\n"),
    );
  });

  test("cross-repo issue says the tasks close separately; a task points at its parent", () => {
    const t = ok("01-qr.md", draft({ ...BASE, repos: "[api, matrikulasi]" }, `${BODY}\n## Task: api\n\nEndpoint.\n\n## Task: matrikulasi\n\nScreen.\n`));
    expect(issueDescription(spec, t, () => 0)).toContain("## Blocked by\n\nNone: can start immediately.");
    expect(issueDescription(spec, t, () => 0)).toContain("Each repo's MR closes its own child task.");
    expect(taskDescription(spec, t, "api", 42)).toBe("Endpoint.\n\n---\n_Part of #42. The api MR closes this task: `Closes g/labs#<this task>`._");
  });

  test("withIssueNumbers records numbers in the frontmatter and replaces old ones", () => {
    const text = draft({ ...BASE, issue: "1" });
    const once = withIssueNumbers(text, 42, { api: 43 });
    expect(once).toContain('key: "01"\ntitle: Guru shows a rotating QR code\ntype: afk\nrepos: [api]\nissue: 42\ntasks: { api: 43 }\n---');
    const twice = withIssueNumbers(once, 42, { api: 43, matrikulasi: 44 });
    expect(twice.match(/^issue:/gm)).toHaveLength(1);
    expect(twice).toContain("tasks: { api: 43, matrikulasi: 44 }");
    expect(twice.endsWith(BODY)).toBe(true);
  });
});
