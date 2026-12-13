import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSpecIds, nextFreeNumber } from "./spec-ids";
import { mergeBase } from "./git";
import { listAtRef, listWorkingTree } from "./specs";

describe("nextFreeNumber", () => {
  test("starts at 001", () => {
    expect(nextFreeNumber([])).toBe("001");
  });

  test("is one above the highest number in any list, ignoring gaps and unnumbered folders", () => {
    expect(nextFreeNumber(["001-a", "004-b"], ["002-c", "notes"])).toBe("005");
    expect(nextFreeNumber(["009-a"], ["010-b"])).toBe("011");
  });
});

describe("checkSpecIds", () => {
  test("passes when nothing changed", () => {
    const specs = ["001-a", "002-b"];
    expect(checkSpecIds({ base: specs, mergeBase: specs, head: specs })).toEqual([]);
  });

  test("passes a new spec with a new number", () => {
    expect(checkSpecIds({ base: ["001-a"], mergeBase: ["001-a"], head: ["001-a", "002-b"] })).toEqual([]);
  });

  test("passes a slug rename that keeps the number", () => {
    expect(checkSpecIds({ base: ["001-old"], mergeBase: ["001-old"], head: ["001-new"] })).toEqual([]);
  });

  test("passes a rename on the branch while main renamed it too", () => {
    expect(checkSpecIds({ base: ["001-main-name"], mergeBase: ["001-old"], head: ["001-branch-name"] })).toEqual([]);
  });

  test("fails when main took the branch's new number after the branch started", () => {
    expect(
      checkSpecIds({ base: ["001-a", "002-other"], mergeBase: ["001-a"], head: ["001-a", "002-mine"] }),
    ).toEqual([
      {
        file: "content/specs/002-mine/",
        problems: [
          'spec number 002 was taken on main by 002-other after this branch started; renumber this spec to 003 (folder and "id"), the next free number',
        ],
      },
    ]);
  });

  test("passes when the branch's new spec is the one main already has (merged back in)", () => {
    expect(checkSpecIds({ base: ["001-a", "002-b"], mergeBase: ["001-a"], head: ["001-a", "002-b"] })).toEqual([]);
  });

  test("fails on each folder when the branch has two folders with one number", () => {
    const reports = checkSpecIds({ base: ["001-a"], mergeBase: ["001-a"], head: ["001-a", "002-b", "002-c"] });
    expect(reports.map((r) => r.file)).toEqual(["content/specs/002-b/", "content/specs/002-c/"]);
    expect(reports[0].problems).toEqual([
      "spec number 002 is also used by 002-c; give all but one of them a new number (next free: 003)",
    ]);
  });

  test("reports a duplicate pair even when one of them is already on main", () => {
    const reports = checkSpecIds({ base: ["001-a"], mergeBase: ["001-a"], head: ["001-a", "001-b"] });
    expect(reports).toHaveLength(2);
    expect(reports[0].problems[0]).toContain("next free: 002");
  });

  test("the next free number counts numbers on main the branch hasn't seen", () => {
    const reports = checkSpecIds({ base: ["001-a", "002-x", "003-y"], mergeBase: ["001-a"], head: ["001-a", "002-b"] });
    expect(reports[0].problems[0]).toContain("renumber this spec to 004");
  });

  test("ignores unnumbered folders (the schema check reports them)", () => {
    expect(checkSpecIds({ base: [], mergeBase: [], head: ["notes", "draft-idea"] })).toEqual([]);
  });

  test("with no base, still catches duplicates on the branch", () => {
    expect(checkSpecIds({ base: [], mergeBase: [], head: ["001-a", "001-b"] })).toHaveLength(2);
  });
});

describe("spec numbers in a real git repo", () => {
  let root: string;

  const git = (...args: string[]) => {
    const result = Bun.spawnSync(["git", ...args], { cwd: root, stderr: "pipe" });
    if (result.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  };

  const add = (folder: string) => {
    const dir = join(root, "content", "specs", folder);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "prd.md"), `---\nid: ${folder.slice(0, 3)}\n---\n`);
  };

  const commit = (message: string) => {
    git("add", "-A");
    git("commit", "-q", "-m", message);
  };

  const check = () =>
    checkSpecIds({
      base: listAtRef(root, "main"),
      mergeBase: listAtRef(root, mergeBase(root, "main")),
      head: listWorkingTree(root),
    });

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "kejar-lab-ids-"));
    git("init", "-q", "-b", "main");
    git("config", "user.email", "ci@example.com");
    git("config", "user.name", "CI");
    mkdirSync(join(root, "content", "specs"), { recursive: true });
    writeFileSync(join(root, "content", "specs", ".gitkeep"), "");
    add("001-pemilihan-siswa");
    commit("base");
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  test("listAtRef lists spec folders, not files such as .gitkeep", () => {
    expect(listAtRef(root, "main")).toEqual(["001-pemilihan-siswa"]);
  });

  test("two branches add 002: the first merges, the second is blocked", () => {
    git("checkout", "-q", "-b", "first");
    add("002-rekap-nilai");
    commit("first adds 002");

    git("checkout", "-q", "main");
    git("checkout", "-q", "-b", "second");
    add("002-absensi");
    commit("second adds 002");
    expect(check()).toEqual([]); // before the first merges, 002 is free

    git("checkout", "-q", "main");
    git("merge", "-q", "--ff-only", "first");
    git("checkout", "-q", "second");

    const reports = check();
    expect(reports.map((r) => r.file)).toEqual(["content/specs/002-absensi/"]);
    expect(reports[0].problems[0]).toContain("taken on main by 002-rekap-nilai");
    expect(reports[0].problems[0]).toContain("renumber this spec to 003");
  });

  test("merging main into the blocked branch turns it into a duplicate on the branch", () => {
    git("checkout", "-q", "-b", "second");
    add("002-absensi");
    commit("second adds 002");
    git("checkout", "-q", "main");
    add("002-rekap-nilai");
    commit("main adds 002");
    git("checkout", "-q", "second");
    git("merge", "-q", "--no-edit", "main");

    expect(check().map((r) => r.file)).toEqual(["content/specs/002-absensi/", "content/specs/002-rekap-nilai/"]);
  });

  test("renaming a slug on a branch passes", () => {
    git("checkout", "-q", "-b", "rename");
    renameSync(join(root, "content/specs/001-pemilihan-siswa"), join(root, "content/specs/001-pemilihan-siswa-jadwal"));
    commit("rename");
    expect(check()).toEqual([]);
  });
});
