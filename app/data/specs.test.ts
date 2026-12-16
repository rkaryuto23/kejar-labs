import { describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pickSource, rootFor, FIXTURES_ROOT, REPO_ROOT } from "./source";
import { readSpecs, toRow } from "./specs";

describe("readSpecs on the fixtures", () => {
  const specs = readSpecs(FIXTURES_ROOT);

  test("lists every fixture spec in number order", () => {
    expect(specs.map((spec) => spec.folder)).toEqual([
      "001-pemilihan-siswa-jadwal",
      "002-rekap-kehadiran-rombel",
      "003-catatan-wali-kelas",
      "004-tanpa-frontmatter",
    ]);
  });

  test("a valid spec carries its frontmatter and no problems", () => {
    expect(specs[0]).toEqual({
      folder: "001-pemilihan-siswa-jadwal",
      number: "001",
      title: "Memilih siswa untuk jadwal",
      status: "approved",
      owner: "contoh-produk",
      initiative: "penjadwalan-siswa",
      repos: ["matrikulasi", "api"],
      problems: [],
    });
  });

  test("a spec without frontmatter is listed under its folder name, with the problem", () => {
    const broken = specs[3];
    expect(broken.title).toBe("004-tanpa-frontmatter");
    expect(broken.status).toBeNull();
    expect(broken.problems).toEqual(["prd.md must start with a frontmatter block between two `---` lines"]);
  });
});

describe("toRow", () => {
  test("keeps what it can read from invalid frontmatter", () => {
    const row = toRow({
      folder: "005-contoh",
      file: "content/specs/005-contoh/prd.md",
      markdown: "---\nid: 005\ntitle: Contoh\nstatus: in-review\nowner: someone\nrepos: []\n---\n",
    });
    expect(row.title).toBe("Contoh");
    expect(row.status).toBe("in-review");
    expect(row.owner).toBe("someone");
    expect(row.problems.length).toBeGreaterThan(0);
  });

  test("a folder without prd.md is listed with that problem", () => {
    const row = toRow({ folder: "006-kosong", file: "content/specs/006-kosong/prd.md", markdown: null });
    expect(row).toMatchObject({ number: "006", title: "006-kosong", status: null, problems: ["the folder has no prd.md"] });
  });
});

describe("readSpecs on an empty repo", () => {
  test("no content/specs folder means no rows, not an error", () => {
    expect(readSpecs(mkdtempSync(join(tmpdir(), "site-empty-")))).toEqual([]);
  });

  test("an empty content/specs folder means no rows", () => {
    const root = mkdtempSync(join(tmpdir(), "site-empty-"));
    mkdirSync(join(root, "content", "specs"), { recursive: true });
    writeFileSync(join(root, "content", "specs", ".gitkeep"), "");
    expect(readSpecs(root)).toEqual([]);
  });
});

describe("pickSource", () => {
  test("uses the fallback without SITE_CONTENT", () => {
    expect(pickSource({}, "content")).toBe("content");
    expect(pickSource({ SITE_CONTENT: " " }, "fixtures")).toBe("fixtures");
  });

  test("SITE_CONTENT overrides the fallback", () => {
    expect(pickSource({ SITE_CONTENT: "fixtures" }, "content")).toBe("fixtures");
  });

  test("rejects anything else", () => {
    expect(() => pickSource({ SITE_CONTENT: "staging" }, "content")).toThrow('"content" or "fixtures"');
  });

  test("each source reads its own content/ folder", () => {
    expect(rootFor("content")).toBe(REPO_ROOT);
    expect(rootFor("fixtures")).toBe(FIXTURES_ROOT);
  });
});
