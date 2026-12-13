import { describe, expect, test } from "bun:test";
import { REQUIRED_FIELDS, validateSpec } from "./frontmatter";

const FOLDER = "001-pemilihan-siswa-jadwal";

const VALID_FIELDS: Record<string, string> = {
  id: "001",
  title: "Memilih siswa untuk jadwal",
  initiative: "penjadwalan-siswa",
  status: "draft",
  owner: "product.lead",
  repos: "[matrikulasi, api]",
};

function prd(fields: Record<string, string> = VALID_FIELDS, body = "\n# Masalah\n\nTeks.\n"): string {
  const lines = Object.entries(fields).map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join("\n")}\n---\n${body}`;
}

function withField(name: string, value: string): Record<string, string> {
  return { ...VALID_FIELDS, [name]: value };
}

function without(name: string): Record<string, string> {
  const { [name]: _, ...rest } = VALID_FIELDS;
  return rest;
}

function problemsOf(folder: string, markdown: string): string[] {
  const result = validateSpec(folder, markdown);
  return result.ok ? [] : result.problems;
}

describe("valid spec", () => {
  test("passes and returns the parsed frontmatter with the id kept as 3-digit text", () => {
    const result = validateSpec(FOLDER, prd());
    expect(result).toEqual({
      ok: true,
      frontmatter: {
        id: "001",
        title: "Memilih siswa untuk jadwal",
        initiative: "penjadwalan-siswa",
        status: "draft",
        owner: "product.lead",
        repos: ["matrikulasi", "api"],
      },
    });
  });

  test("accepts a quoted id, inline comments, block-list repos and Windows line endings", () => {
    const markdown = [
      "---",
      'id: "001"   # sequential',
      "title: Memilih siswa untuk jadwal",
      "initiative: penjadwalan-siswa",
      "status: in-review",
      "owner: product.lead",
      "repos:",
      "  - matrikulasi",
      "---",
      "Body",
    ].join("\r\n");
    expect(problemsOf(FOLDER, markdown)).toEqual([]);
  });

  test.each(["draft", "in-review", "approved", "staging", "internal", "public"])("accepts status %s", (status) => {
    expect(problemsOf(FOLDER, prd(withField("status", status)))).toEqual([]);
  });
});

describe("missing fields", () => {
  test.each([...REQUIRED_FIELDS])("reports missing %s", (name) => {
    expect(problemsOf(FOLDER, prd(without(name)))).toEqual([`missing required field "${name}"`]);
  });

  test("treats an empty value as missing", () => {
    expect(problemsOf(FOLDER, prd(withField("owner", "")))).toEqual([`missing required field "owner"`]);
  });

  test("reports every missing field at once", () => {
    const problems = problemsOf(FOLDER, prd({ id: "001" }));
    expect(problems).toHaveLength(REQUIRED_FIELDS.length - 1);
  });

  test("reports a file with no frontmatter block", () => {
    expect(problemsOf(FOLDER, "# Masalah\n")).toEqual([
      "prd.md must start with a frontmatter block between two `---` lines",
    ]);
  });

  test("reports frontmatter that is not YAML fields", () => {
    expect(problemsOf(FOLDER, "---\njust text\n---\n")[0]).toContain("key: value");
  });
});

describe("status", () => {
  test("rejects a value outside the allowed set and lists the allowed ones", () => {
    expect(problemsOf(FOLDER, prd(withField("status", "done")))).toEqual([
      `"status" must be one of draft, in-review, approved, staging, internal, public (got "done")`,
    ]);
  });

  test("rejects in-development with an explanation that it is derived", () => {
    const [problem] = problemsOf(FOLDER, prd(withField("status", "in-development")));
    expect(problem).toContain("cannot be in-development");
    expect(problem).toContain("GitLab issues");
  });

  test("is case-sensitive", () => {
    expect(problemsOf(FOLDER, prd(withField("status", "Draft")))).toHaveLength(1);
  });
});

describe("id and folder", () => {
  test("rejects an id that does not match the folder prefix", () => {
    expect(problemsOf(FOLDER, prd(withField("id", "002")))).toEqual([
      `"id" is 002 but the folder is numbered 001; they must match`,
    ]);
  });

  test.each(["1", "01", "0001", "abc", "1.0"])("rejects id %s that is not exactly 3 digits", (id) => {
    const [problem] = problemsOf(FOLDER, prd(withField("id", id)));
    expect(problem).toContain(`"id" must be exactly 3 digits`);
  });

  test("rejects a folder name without a 3-digit prefix and slug", () => {
    const [problem] = problemsOf("pemilihan-siswa", prd());
    expect(problem).toContain(`folder name "pemilihan-siswa"`);
  });
});

describe("field types", () => {
  test("rejects a non-kebab-case initiative", () => {
    expect(problemsOf(FOLDER, prd(withField("initiative", "Penjadwalan Siswa")))[0]).toContain("kebab-case");
  });

  test("rejects an owner written with @", () => {
    expect(problemsOf(FOLDER, prd(withField("owner", '"@product.lead"')))[0]).toContain("without the @");
  });

  test("rejects repos that is not a list", () => {
    expect(problemsOf(FOLDER, prd(withField("repos", "api")))).toEqual([
      `"repos" must be a list, like [matrikulasi, api]`,
    ]);
  });

  test("rejects an empty repos list", () => {
    expect(problemsOf(FOLDER, prd(withField("repos", "[]")))).toEqual([`"repos" must name at least one code repo`]);
  });

  test("rejects a non-text title", () => {
    expect(problemsOf(FOLDER, prd(withField("title", "[a, b]")))).toEqual([`"title" must be non-empty text`]);
  });

  test("rejects fields outside the contract, such as approver", () => {
    const [problem] = problemsOf(FOLDER, prd({ ...VALID_FIELDS, approver: "someone" }));
    expect(problem).toContain(`unknown field "approver"`);
  });
});
