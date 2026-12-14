import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkPrototype } from "./prototype";
import { runPrototypeCheck } from "./read-prototypes";

const TEMPLATE = readFileSync(join(import.meta.dir, "../../.claude/skills/prototype/TEMPLATE.html"), "utf8");

function page({ head = "", body = "", lang = ' lang="id"', css = true, switcher = true } = {}) {
  return `<!doctype html><html${lang}><head>${css ? '<link rel="stylesheet" href="https://pixels.kejar.id/styles.css">' : ""}${head}</head>
<body>${switcher ? '<nav data-prototype-states><button data-state="a">A</button></nav>' : ""}<main>${body}</main></body></html>`;
}

describe("checkPrototype", () => {
  test("the skill's template passes", async () => {
    expect(await checkPrototype(TEMPLATE)).toEqual([]);
  });

  test("a minimal valid page passes, including Pixels images and stylesheets, data: and local files", async () => {
    const html = page({
      head: '<link rel="stylesheet" href="https://pixels.kejar.id/examples/page-states.css?v=1"><style>.x{background:url(img/bg.png)}</style>',
      body: '<img src="https://pixels.kejar.id/illustrations/laptop.png" alt=""><img src="data:image/png;base64,AA" alt=""><img src="./foto.jpg" alt=""><a href="https://kejar.id">tautan biasa</a><script>console.log(1)</script>',
    });
    expect(await checkPrototype(html)).toEqual([]);
  });

  test("Pixels' stylesheet is required; a query string on it is fine", async () => {
    expect(await checkPrototype(page({ css: false }))).toEqual([
      'doesn\'t link Pixels\' stylesheet: add <link rel="stylesheet" href="https://pixels.kejar.id/styles.css"> in <head>.',
    ]);
    const versioned = page({ css: false, head: '<link rel="stylesheet" href="https://pixels.kejar.id/styles.css?v=556">' });
    expect(await checkPrototype(versioned)).toEqual([]);
  });

  test("scripts from any host fail, Pixels included", async () => {
    const problems = await checkPrototype(
      page({ head: '<script src="https://cdn.example.com/react.js"></script><script src="https://pixels.kejar.id/examples/page-states.js"></script>' }),
    );
    expect(problems).toHaveLength(2);
    expect(problems[0]).toStartWith("<script> loads a script from https://cdn.example.com/react.js; write the prototype's script inline");
    expect(problems[1]).toContain("https://pixels.kejar.id/examples/page-states.js");
  });

  test("a local script file is fine", async () => {
    expect(await checkPrototype(page({ head: '<script src="state.js"></script>' }))).toEqual([]);
  });

  test("resources from other hosts fail, wherever they are", async () => {
    const problems = await checkPrototype(
      page({
        head: '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"><style>@import "https://evil.example/x.css"; .h{background:url("//img.example/a.png")}</style>',
        body: '<img src="http://pixels.kejar.id/a.png" alt=""><img srcset="ok.png 1x, https://img.example/b.png 2x" alt=""><div style="background:url(https://img.example/c.png)"></div><iframe src="https://www.youtube.com/embed/x"></iframe>',
      }),
    );
    expect(problems).toEqual([
      "<link> loads https://fonts.googleapis.com/css2?family=Inter; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
      "<img> loads http://pixels.kejar.id/a.png; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
      "<img> loads https://img.example/b.png; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
      "a style attribute loads https://img.example/c.png; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
      "<iframe> loads https://www.youtube.com/embed/x; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
      "a <style> block loads //img.example/a.png; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
      "a <style> block loads https://evil.example/x.css; a prototype may load only from https://pixels.kejar.id or its own prototype/ folder.",
    ]);
  });

  test("lang must be Indonesian", async () => {
    expect(await checkPrototype(page({ lang: "" }))).toEqual(['<html> must have lang="id": prototype copy is Indonesian.']);
    expect(await checkPrototype(page({ lang: ' lang="en"' }))).toEqual([
      '<html> must have lang="id": prototype copy is Indonesian, but it says lang="en".',
    ]);
    expect(await checkPrototype(page({ lang: ' lang="id-ID"' }))).toEqual([]);
  });

  test("a state switcher is required", async () => {
    expect(await checkPrototype(page({ switcher: false }))).toEqual([
      "has no state switcher: an element with data-prototype-states, holding one button per state (see .claude/skills/prototype/TEMPLATE.html).",
    ]);
  });
});

describe("runPrototypeCheck on a folder", () => {
  let root = "";
  afterEach(() => root && rmSync(root, { recursive: true, force: true }));
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };

  test("checks each spec's prototype; specs without one are skipped", async () => {
    root = mkdtempSync(join(tmpdir(), "proto-"));
    write("content/specs/001-a/prd.md", "x");
    write("content/specs/002-b/prototype/index.html", TEMPLATE);
    write("content/specs/003-c/prototype/index.html", page({ lang: "" }));
    write("content/specs/004-d/prototype/approved/state-a.png", "png");

    expect(await runPrototypeCheck(root)).toEqual({
      checked: 2,
      reports: [
        { file: "content/specs/003-c/prototype/index.html", problems: ['<html> must have lang="id": prototype copy is Indonesian.'] },
        {
          file: "content/specs/004-d/prototype/index.html",
          problems: ["prototype/ has no index.html: the site and the reviewers open that file."],
        },
      ],
    });
  });
});
