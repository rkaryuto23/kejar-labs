import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runSkillsCheck } from "./read-skills";
import { brokenLinks, checkSkill, formatSkillReports } from "./skills";

const VALID = "---\nname: grill-with-docs\ndescription: Interview the user and update the glossary.\n---\n\nBody.\n";

function skill(name: string, files: Record<string, string>) {
  return { name, markdown: new Map(Object.entries(files).map(([f, t]) => [`.claude/skills/${name}/${f}`, t])) };
}

const nothingExists = () => false;

describe("checkSkill", () => {
  test("a valid skill has no problems", () => {
    expect(checkSkill(skill("grill-with-docs", { "SKILL.md": VALID }), nothingExists)).toEqual([]);
  });

  test("a folder without SKILL.md", () => {
    expect(checkSkill(skill("grill-with-docs", { "README.md": "hi" }), nothingExists)).toEqual(["has no SKILL.md."]);
  });

  test("SKILL.md without frontmatter", () => {
    expect(checkSkill(skill("grill-with-docs", { "SKILL.md": "# Grill\n" }), nothingExists)).toEqual([
      "SKILL.md has no frontmatter: it must start with a --- block holding name and description.",
    ]);
  });

  test("name differs from the folder", () => {
    const md = VALID.replace("name: grill-with-docs", "name: grill");
    expect(checkSkill(skill("grill-with-docs", { "SKILL.md": md }), nothingExists)).toEqual([
      'SKILL.md name is "grill" but the folder is "grill-with-docs"; they must match.',
    ]);
  });

  test("name missing", () => {
    const md = VALID.replace("name: grill-with-docs\n", "");
    expect(checkSkill(skill("grill-with-docs", { "SKILL.md": md }), nothingExists)).toEqual([
      'SKILL.md has no name; it must be "grill-with-docs", the folder\'s name.',
    ]);
  });

  test("empty or missing description", () => {
    const empty = VALID.replace(/description: .*/, 'description: ""');
    const missing = VALID.replace(/description: .*\n/, "");
    const expected = ["SKILL.md has no description; Claude uses it to decide when the skill applies."];
    expect(checkSkill(skill("grill-with-docs", { "SKILL.md": empty }), nothingExists)).toEqual(expected);
    expect(checkSkill(skill("grill-with-docs", { "SKILL.md": missing }), nothingExists)).toEqual(expected);
  });

  test("invalid YAML", () => {
    const md = "---\nname: [unclosed\n---\n";
    const problems = checkSkill(skill("bad", { "SKILL.md": md }), nothingExists);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toStartWith("SKILL.md frontmatter is not valid YAML");
  });

  test("folder name that can't be a command", () => {
    const md = VALID.replace("grill-with-docs", "Grill_Docs");
    expect(checkSkill(skill("Grill_Docs", { "SKILL.md": md }), nothingExists)).toEqual([
      'folder name "Grill_Docs" must be lowercase words joined by hyphens (it becomes the /command).',
    ]);
  });

  test("a broken link in any of the skill's markdown files", () => {
    const files = { "SKILL.md": `${VALID}See [format](./FORMAT.md).\n`, "FORMAT.md": "See [missing](./GONE.md).\n" };
    const exists = (p: string) => p === ".claude/skills/grill-with-docs/FORMAT.md";
    expect(checkSkill(skill("grill-with-docs", files), exists)).toEqual(["FORMAT.md links to ./GONE.md, which doesn't exist."]);
  });
});

describe("brokenLinks", () => {
  const file = ".claude/skills/domain-modeling/SKILL.md";

  test("resolves relative to the file, including links out of the skill folder", () => {
    const text = "[glossary](../../../content/CONTEXT.md) and [adr](../../../content/adr/)";
    const seen: string[] = [];
    const exists = (p: string) => (seen.push(p), true);
    expect(brokenLinks(file, text, exists)).toEqual([]);
    expect(seen).toEqual(["content/CONTEXT.md", "content/adr/"]);
  });

  test("ignores web links, anchors, and links inside code", () => {
    const text = [
      "[web](https://pixels.kejar.id/llms.txt) [mail](mailto:a@b.c) [top](#rules)",
      "`[inline](./nope.md)`",
      "```md\n[in a fence](./nope.md)\n```",
    ].join("\n");
    expect(brokenLinks(file, text, nothingExists)).toEqual([]);
  });

  test("drops the #section part before checking", () => {
    expect(brokenLinks(file, "[x](./FORMAT.md#rules)", (p) => p.endsWith("FORMAT.md"))).toEqual([]);
  });

  test("a link above the repo root is broken", () => {
    expect(brokenLinks(file, "[x](../../../../outside.md)", () => true)).toEqual(["../../../../outside.md"]);
  });
});

describe("runSkillsCheck on a folder", () => {
  let root = "";
  afterEach(() => root && rmSync(root, { recursive: true, force: true }));

  function write(path: string, text: string) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }

  test("checks every skill folder, ignores files at the top of .claude/skills, follows real files", () => {
    root = mkdtempSync(join(tmpdir(), "skills-"));
    write("content/CONTEXT.md", "# CONTEXT\n");
    write(".claude/skills/CREDITS.md", "MIT\n");
    write(".claude/skills/grill-with-docs/SKILL.md", `${VALID}Glossary: [CONTEXT](../../../content/CONTEXT.md)\n`);
    write(".claude/skills/to-spec/SKILL.md", "---\nname: to-spec\ndescription: Write prd.md\n---\n[t](./TEMPLATE.md)\n");

    const reports = runSkillsCheck(root);
    expect(reports).toEqual([{ skill: "to-spec", problems: ["SKILL.md links to ./TEMPLATE.md, which doesn't exist."] }]);
    expect(formatSkillReports(reports)).toBe(
      ".claude/skills/to-spec/\n  - SKILL.md links to ./TEMPLATE.md, which doesn't exist.",
    );
  });

  test("no .claude/skills folder means nothing to check", () => {
    root = mkdtempSync(join(tmpdir(), "skills-"));
    expect(runSkillsCheck(root)).toEqual([]);
  });
});
