import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSpecs, formatReports } from "./check-specs";

const VALID = `---
id: 001
title: Memilih siswa untuk jadwal
initiative: penjadwalan-siswa
status: draft
owner: product.lead
repos: [api]
---
`;

let root: string;

function addSpec(folder: string, prd?: string) {
  const dir = join(root, "content", "specs", folder);
  mkdirSync(dir, { recursive: true });
  if (prd !== undefined) writeFileSync(join(dir, "prd.md"), prd);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "kejar-lab-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("checkSpecs", () => {
  test("passes when there is no specs folder yet", () => {
    expect(checkSpecs(root)).toEqual([]);
  });

  test("passes a repo of valid specs", () => {
    addSpec("001-pemilihan-siswa", VALID);
    expect(checkSpecs(root)).toEqual([]);
  });

  test("reports only the invalid file, by repo-relative path", () => {
    addSpec("001-pemilihan-siswa", VALID);
    addSpec("002-rekap-nilai", VALID.replace("status: draft", "status: in-development"));
    const reports = checkSpecs(root);
    expect(reports.map((report) => report.file)).toEqual(["content/specs/002-rekap-nilai/prd.md"]);
    expect(reports[0].problems).toHaveLength(2); // in-development + id/folder mismatch
  });

  test("reports a spec folder without prd.md", () => {
    addSpec("003-tanpa-prd");
    expect(checkSpecs(root)).toEqual([
      { file: "content/specs/003-tanpa-prd/prd.md", problems: ["every spec folder needs a prd.md, and this one has none"] },
    ]);
  });

  test("ignores loose files in content/specs", () => {
    mkdirSync(join(root, "content", "specs"), { recursive: true });
    writeFileSync(join(root, "content", "specs", ".gitkeep"), "");
    expect(checkSpecs(root)).toEqual([]);
  });
});

test("formatReports names each file and lists each problem under it", () => {
  expect(formatReports([{ file: "content/specs/002-x/prd.md", problems: ["a", "b"] }])).toBe(
    "✗ content/specs/002-x/prd.md\n    - a\n    - b",
  );
});
