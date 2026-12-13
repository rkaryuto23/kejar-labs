import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseAffectedIssues } from "./affected-issues";
import { detectAmendments, findAmendments, lockedSpecs, type Snapshot, type SpecContent, withoutStatus } from "./amendments";

const prd = (status: string, body = "Masalah: …") =>
  `---\nid: 001\ntitle: Judul\ninitiative: contoh\nstatus: ${status}\nowner: pm\nrepos: [api]\n---\n\n${body}\n`;

describe("withoutStatus", () => {
  test("blanks only the frontmatter status line", () => {
    expect(withoutStatus(prd("approved"))).toBe(withoutStatus(prd("staging")));
    expect(withoutStatus(prd("approved", "status: in the body stays"))).toContain("status: in the body stays");
  });

  test("leaves a file without frontmatter as it is", () => {
    expect(withoutStatus("no frontmatter\nstatus: x\n")).toBe("no frontmatter\nstatus: x\n");
  });
});

function content(folder: string, prdText: string | null, prototype: Record<string, string> = {}): SpecContent {
  return { folder, prd: prdText === null ? null : withoutStatus(prdText), prototype: new Map(Object.entries(prototype)) };
}

const snap = (...specs: SpecContent[]): Snapshot => new Map(specs.map((s) => [s.folder.slice(0, 3), s]));
const locked = (...numbers: string[]) => new Map(numbers.map((n) => [n, "approved" as const]));

describe("findAmendments", () => {
  const start = snap(content("001-a", prd("approved"), { "index.html": "h1" }));

  test("a prd.md text change to an approved spec is an amendment", () => {
    expect(findAmendments(start, snap(content("001-a", prd("approved", "Masalah baru"), { "index.html": "h1" })), locked("001"))).toEqual([
      { number: "001", folder: "001-a", status: "approved", changes: ["content/specs/001-a/prd.md"] },
    ]);
  });

  test("a prototype change, addition or removal is an amendment", () => {
    const head = snap(content("001-a", prd("approved"), { "index.html": "h2", "img/x.png": "p1" }));
    expect(findAmendments(start, head, locked("001"))[0].changes).toEqual([
      "content/specs/001-a/prototype/img/x.png",
      "content/specs/001-a/prototype/index.html",
    ]);
    expect(findAmendments(start, snap(content("001-a", prd("approved"))), locked("001"))[0].changes).toEqual([
      "content/specs/001-a/prototype/index.html",
    ]);
  });

  test("a status-only change (a release move) is not an amendment", () => {
    expect(findAmendments(start, snap(content("001-a", prd("staging"), { "index.html": "h1" })), locked("001"))).toEqual([]);
  });

  test("an eng.md-only change is not an amendment (eng.md isn't part of the snapshot)", () => {
    expect(findAmendments(start, start, locked("001"))).toEqual([]);
  });

  test("a slug rename alone is not an amendment", () => {
    expect(findAmendments(start, snap(content("001-renamed", prd("approved"), { "index.html": "h1" })), locked("001"))).toEqual([]);
  });

  test("changes to draft or in-review specs are not amendments", () => {
    const head = snap(content("001-a", prd("in-review", "Masalah baru"), { "index.html": "h2" }));
    expect(findAmendments(start, head, locked())).toEqual([]);
  });

  test("deleting a locked spec is left to frontmatter-check", () => {
    expect(findAmendments(start, snap(), locked("001"))).toEqual([]);
  });
});

describe("lockedSpecs", () => {
  test("collects approved-or-later specs from every list, first status wins", () => {
    const tip = [
      { folder: "001-a", markdown: prd("staging") },
      { folder: "002-b", markdown: prd("in-review") },
    ];
    const start = [
      { folder: "001-a", markdown: prd("approved") },
      { folder: "003-c", markdown: prd("approved") },
      { folder: "004-d", markdown: null },
    ];
    expect([...lockedSpecs(tip, start)]).toEqual([
      ["001", "staging"],
      ["003", "approved"],
    ]);
  });
});

describe("parseAffectedIssues", () => {
  const PROJECT = "idsdeveloper/kejar/kejar-lab";
  const parse = (text: string) => parseAffectedIssues(text, PROJECT);

  test("accepts the explicit none line", () => {
    expect(parse("Ubah teks tombol.\n\nAffected issues: none\n")).toEqual({ kind: "none" });
    expect(parse("**Affected issues:** None.")).toEqual({ kind: "none" });
    expect(parse("## Affected issues\n\nnone\n")).toEqual({ kind: "none" });
  });

  test("reads an inline list", () => {
    expect(parse("Affected issues: #12, #15")).toEqual({ kind: "issues", iids: [12, 15] });
  });

  test("reads a section with short refs, full refs and URLs, up to the next heading", () => {
    const text = [
      "## Summary",
      "Changes #99 is mentioned here but is outside the section.",
      "",
      "## Affected issues",
      "<!-- List kejar-lab issues, or write: Affected issues: none -->",
      "- #12",
      `- ${PROJECT}#15`,
      `- https://gitlab.com/${PROJECT}/-/issues/18`,
      "- #12 (again)",
      "",
      "## Notes",
      "- #77",
    ].join("\n");
    expect(parse(text)).toEqual({ kind: "issues", iids: [12, 15, 18] });
  });

  test("a missing section fails", () => {
    expect(parse("Just a description mentioning #12.")).toEqual({
      kind: "problem",
      problem: "the MR description has no Affected issues section",
    });
    expect(parse("")).toMatchObject({ kind: "problem" });
  });

  test("an empty section, or one with only a template comment, fails", () => {
    expect(parse("## Affected issues\n\n<!-- list them -->\n\n## Notes\n")).toMatchObject({
      kind: "problem",
      problem: expect.stringContaining("lists no issues"),
    });
    expect(parse("Affected issues: TBD")).toMatchObject({ kind: "problem" });
  });

  test("issues of other projects and merge requests are rejected", () => {
    expect(parse("Affected issues: idsdeveloper/kejar/api#3")).toMatchObject({
      kind: "problem",
      problem: expect.stringContaining("idsdeveloper/kejar/api#3"),
    });
    expect(parse("Affected issues: !4")).toMatchObject({ kind: "problem", problem: expect.stringContaining("!4") });
    expect(parse(`Affected issues: https://gitlab.com/${PROJECT}/-/merge_requests/4`)).toMatchObject({ kind: "problem" });
    expect(parse("Affected issues: https://gitlab.com/idsdeveloper/kejar/api/-/issues/3")).toMatchObject({ kind: "problem" });
  });
});

describe("detectAmendments in a real git repo", () => {
  let root: string;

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

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "kejar-lab-amend-"));
    git("init", "-q", "-b", "main");
    git("config", "user.email", "ci@example.com");
    git("config", "user.name", "CI");
    write("content/specs/001-a/prd.md", prd("approved"));
    write("content/specs/001-a/prototype/index.html", "<h1>v1</h1>\n");
    write("content/specs/002-b/prd.md", prd("in-review").replace("id: 001", "id: 002"));
    commit("base");
    git("checkout", "-q", "-b", "feature");
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  test("no changes, eng.md only, or a draft spec's changes: no amendment", () => {
    expect(detectAmendments(root, "main")).toEqual([]);
    write("content/specs/001-a/eng.md", "eng\n");
    write("content/specs/002-b/prd.md", prd("in-review", "baru").replace("id: 001", "id: 002"));
    commit("eng + draft");
    expect(detectAmendments(root, "main")).toEqual([]);
  });

  test("committed and uncommitted prototype changes are amendments", () => {
    write("content/specs/001-a/prototype/index.html", "<h1>v2</h1>\n");
    expect(detectAmendments(root, "main")[0].changes).toEqual(["content/specs/001-a/prototype/index.html"]);
    commit("v2");
    expect(detectAmendments(root, "main")[0].changes).toEqual(["content/specs/001-a/prototype/index.html"]);
  });

  test("a release move and a slug rename are not amendments", () => {
    write("content/specs/001-a/prd.md", prd("staging"));
    renameSync(join(root, "content/specs/001-a"), join(root, "content/specs/001-renamed"));
    commit("release + rename");
    expect(detectAmendments(root, "main")).toEqual([]);
  });

  test("a stale branch isn't blamed for main's own amendment", () => {
    git("checkout", "-q", "main");
    write("content/specs/001-a/prd.md", prd("approved", "diubah di main"));
    commit("amend on main");
    git("checkout", "-q", "feature");
    write("README.md", "x\n");
    commit("unrelated");
    expect(detectAmendments(root, "main")).toEqual([]);
  });

  test("a spec approved on main after the branch started is locked", () => {
    git("checkout", "-q", "main");
    write("content/specs/002-b/prd.md", prd("approved").replace("id: 001", "id: 002"));
    commit("approve 002");
    git("checkout", "-q", "feature");
    write("content/specs/002-b/prd.md", prd("in-review", "baru").replace("id: 001", "id: 002"));
    commit("edit 002");
    expect(detectAmendments(root, "main").map((a) => [a.number, a.status])).toEqual([["002", "approved"]]);
  });
});
