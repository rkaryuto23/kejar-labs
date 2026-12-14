import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { atLeast, specInfo } from "./spec-info";

let root = "";
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const prd = (id: string, status: string) =>
  `---\nid: ${id}\ntitle: Absensi lewat kode QR\ninitiative: absensi-kelas\nstatus: ${status}\nowner: rani.product\nrepos: [matrikulasi, api]\n---\n`;

beforeEach(() => (root = mkdtempSync(join(tmpdir(), "spec-info-"))));
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("specInfo", () => {
  test("reads frontmatter and which files exist, accepting the number without padding", () => {
    write("content/specs/007-absensi-kode-qr/prd.md", prd("007", "in-review"));
    write("content/specs/007-absensi-kode-qr/prototype/index.html", "<html>");
    expect(specInfo(root, "7")).toEqual({
      ok: true,
      spec: {
        number: "007",
        folder: "content/specs/007-absensi-kode-qr",
        title: "Absensi lewat kode QR",
        status: "in-review",
        owner: "rani.product",
        repos: ["matrikulasi", "api"],
        hasEng: false,
        hasPrototype: true,
        problems: [],
      },
    });
  });

  test("invalid frontmatter is reported, not hidden", () => {
    write("content/specs/007-a/prd.md", prd("007", "in-development"));
    const lookup = specInfo(root, "007");
    expect(lookup.ok && lookup.spec.status).toBeNull();
    expect(lookup.ok && lookup.spec.problems.length).toBeGreaterThan(0);
  });

  test("unknown, duplicated and malformed numbers", () => {
    write("content/specs/001-a/prd.md", prd("001", "draft"));
    expect(specInfo(root, "002")).toEqual({ ok: false, message: "no spec 002 in content/specs/ (specs here: 001-a). Is kejar-lab up to date?" });
    write("content/specs/001-b/prd.md", prd("001", "draft"));
    expect(specInfo(root, "1")).toEqual({ ok: false, message: "spec number 001 is used by 001-a and 001-b; spec-id-unique must be fixed first." });
    expect(specInfo(root, "abc")).toEqual({ ok: false, message: '"abc" isn\'t a spec number; give it as e.g. 007.' });
  });
});

describe("atLeast", () => {
  test("follows the lifecycle order", () => {
    expect(atLeast("draft", "in-review")).toBe(false);
    expect(atLeast("in-review", "in-review")).toBe(true);
    expect(atLeast("public", "in-review")).toBe(true);
    expect(atLeast(null, "in-review")).toBe(false);
  });
});
