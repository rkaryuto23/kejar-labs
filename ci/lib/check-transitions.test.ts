import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveBaseRef } from "./base-ref";
import { runFrontmatterCheck } from "./check-specs";
import { checkTransitions, statusMoves } from "./check-transitions";
import type { SpecFile } from "./specs";

function prd(id: string, status: string): string {
  return `---\nid: ${id}\ntitle: Judul\ninitiative: contoh\nstatus: ${status}\nowner: product.lead\nrepos: [api]\n---\n`;
}

function spec(folder: string, status: string | null): SpecFile {
  return {
    folder,
    file: `content/specs/${folder}/prd.md`,
    markdown: status === null ? null : prd(folder.slice(0, 3), status),
  };
}

describe("checkTransitions", () => {
  test("passes when nothing changed", () => {
    const specs = [spec("001-a", "approved"), spec("002-b", "draft")];
    expect(checkTransitions(specs, specs)).toEqual([]);
  });

  test("reports an illegal move on the branch's file", () => {
    expect(checkTransitions([spec("001-a", "draft")], [spec("001-a", "public")])).toEqual([
      {
        file: "content/specs/001-a/prd.md",
        problems: ["status can't change from draft to public: that skips a stage; the only allowed next status is in-review"],
      },
    ]);
  });

  test("checks a new spec's starting status", () => {
    expect(checkTransitions([], [spec("002-b", "draft")])).toEqual([]);
    expect(checkTransitions([], [spec("002-b", "approved")])[0].problems[0]).toContain("a new spec must start at");
  });

  test("matches specs by number, so a slug rename keeps the history", () => {
    expect(checkTransitions([spec("001-old-name", "approved")], [spec("001-new-name", "approved")])).toEqual([]);
    expect(checkTransitions([spec("001-old-name", "approved")], [spec("001-new-name", "draft")])).toHaveLength(1);
  });

  test("reports deleting an approved spec on main's path", () => {
    expect(checkTransitions([spec("001-a", "approved")], [])).toEqual([
      {
        file: "content/specs/001-a/prd.md",
        problems: ["this spec is approved on main and can't be deleted; approved specs are permanent records"],
      },
    ]);
  });

  test("allows deleting a draft or in-review spec", () => {
    expect(checkTransitions([spec("001-a", "draft"), spec("002-b", "in-review")], [])).toEqual([]);
  });

  test("leaves a missing or invalid status to the schema check", () => {
    expect(checkTransitions([spec("001-a", "draft")], [spec("001-a", null)])).toEqual([]);
    expect(checkTransitions([spec("001-a", "draft")], [spec("001-a", "in-development")])).toEqual([]);
  });
});

describe("statusMoves", () => {
  test("lists only specs whose status changed, matched by number", () => {
    const base = [spec("001-a", "in-review"), spec("002-b", "approved"), spec("003-c", "draft")];
    const head = [spec("001-a", "approved"), spec("002-b-renamed", "approved"), spec("004-d", "draft")];
    expect(statusMoves(base, head)).toEqual([
      { file: "content/specs/001-a/prd.md", from: "in-review", to: "approved" },
      { file: "content/specs/004-d/prd.md", from: null, to: "draft" },
    ]);
  });

  test("skips specs without a readable status on the branch", () => {
    expect(statusMoves([spec("001-a", "draft")], [spec("001-a", null), spec("002-b", "in-development")])).toEqual([]);
  });
});

describe("resolveBaseRef", () => {
  test("--base wins", () => {
    expect(resolveBaseRef({ CI: "true", CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "main" }, "abc123")).toMatchObject({
      kind: "ref",
      ref: "abc123",
    });
  });

  test("an MR pipeline compares with the target branch and requires it", () => {
    expect(resolveBaseRef({ CI: "true", CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "main" })).toMatchObject({
      kind: "ref",
      ref: "origin/main",
      required: true,
    });
  });

  test("a push pipeline compares with the commit before the push", () => {
    expect(resolveBaseRef({ CI: "true", CI_COMMIT_BEFORE_SHA: "a1b2c3" })).toMatchObject({ kind: "ref", ref: "a1b2c3" });
  });

  test("a first push has nothing to compare with", () => {
    expect(resolveBaseRef({ CI: "true", CI_COMMIT_BEFORE_SHA: "0000000000000000000000000000000000000000" }).kind).toBe(
      "none",
    );
  });

  test("a local run tries origin/main but doesn't require it", () => {
    expect(resolveBaseRef({})).toMatchObject({ kind: "ref", ref: "origin/main", required: false });
  });
});

describe("runFrontmatterCheck against a real git repo", () => {
  let root: string;

  const git = (...args: string[]) => {
    const result = Bun.spawnSync(["git", ...args], { cwd: root, stderr: "pipe" });
    if (result.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  };

  const write = (folder: string, status: string) => {
    const dir = join(root, "content", "specs", folder);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "prd.md"), prd(folder.slice(0, 3), status));
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "kejar-lab-git-"));
    git("init", "-q", "-b", "main");
    git("config", "user.email", "ci@example.com");
    git("config", "user.name", "CI");
    git("config", "core.autocrlf", "false");
    write("001-pemilihan-siswa", "draft");
    write("002-rekap-nilai", "approved");
    git("add", ".");
    git("commit", "-q", "-m", "base");
    git("checkout", "-q", "-b", "feature");
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  test("a legal move passes", () => {
    write("001-pemilihan-siswa", "in-review");
    expect(runFrontmatterCheck(root, "main")).toEqual([]);
  });

  test("draft → public fails", () => {
    write("001-pemilihan-siswa", "public");
    const reports = runFrontmatterCheck(root, "main");
    expect(reports.map((r) => r.file)).toEqual(["content/specs/001-pemilihan-siswa/prd.md"]);
    expect(reports[0].problems[0]).toContain("from draft to public");
  });

  test("deleting an approved spec fails; renaming its slug doesn't", () => {
    renameSync(join(root, "content/specs/002-rekap-nilai"), join(root, "content/specs/002-rekap-nilai-siswa"));
    expect(runFrontmatterCheck(root, "main")).toEqual([]);

    rmSync(join(root, "content/specs/002-rekap-nilai-siswa"), { recursive: true });
    expect(runFrontmatterCheck(root, "main")[0].problems[0]).toContain("can't be deleted");
  });

  test("schema and transition problems in one file are merged", () => {
    write("001-pemilihan-siswa", "public");
    writeFileSync(
      join(root, "content/specs/001-pemilihan-siswa/prd.md"),
      prd("001", "public").replace("owner: product.lead\n", ""),
    );
    const reports = runFrontmatterCheck(root, "main");
    expect(reports).toHaveLength(1);
    expect(reports[0].problems).toHaveLength(2);
  });

  test("without a base, only the schema is checked", () => {
    write("001-pemilihan-siswa", "public");
    expect(runFrontmatterCheck(root, null)).toEqual([]);
  });
});
