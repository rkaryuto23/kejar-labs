import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { cssClasses, demoClasses } from "./pixels-classes";
import { checkPrototype, unknownClasses } from "./prototype";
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
    write("content/specs/004-d/prototype/notes.txt", "notes");

    expect(await runPrototypeCheck(root)).toEqual({
      checked: 2,
      warnings: [],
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

describe("class names (issue 19)", () => {
  const PIXELS = `/* .kp-commented { } */
.kp-button, .kp-button--primary:hover { padding: .5rem; background: url("a.b.png"); }
@media (min-width: 40rem) { .kp-card > .kp-card__title { margin: 0.25em; } }
:is(.text-body, .text-h1) { content: ".kp-in-a-string"; }`;

  test("the stylesheet's selectors give the class names; comments, numbers, strings and urls don't", () => {
    expect([...cssClasses(PIXELS)].sort()).toEqual(["kp-button", "kp-button--primary", "kp-card", "kp-card__title", "text-body", "text-h1"]);
  });

  test("Pixels' demo markup counts too: some documented classes have no rule of their own", () => {
    const site = `<template id="page-table-demo"><table class="kp-table"><tr data-nothing><td class="kp-table-nothing">Belum ada</td></tr></table></template>
<div class="docs-only"></div>`;
    expect([...demoClasses(site)].sort()).toEqual(["kp-table", "kp-table-nothing"]);
  });

  test("classes the page neither gets from Pixels nor styles itself are unknown", async () => {
    const html = page({
      head: "<style>.screen { padding: 1rem }</style>",
      body: '<div class="screen"><button class="kp-button kp-buton-primary label-md">Simpan</button></div>',
    });
    expect(await unknownClasses(html, cssClasses(PIXELS))).toEqual(["kp-buton-primary", "label-md"]);
  });

  test("the skill's template only uses classes it styles itself", async () => {
    expect(await unknownClasses(TEMPLATE, new Set())).toEqual([]);
  });

  let root = "";
  afterEach(() => root && rmSync(root, { recursive: true, force: true }));
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const prd = (n: string, status: string) =>
    `---\nid: ${n}\ntitle: T\ninitiative: i\nstatus: ${status}\nowner: o\nrepos: [api]\n---\n`;
  const bad = page({ body: '<p class="kp-gone">x</p>' });

  test("an unknown class fails a prototype in progress but only warns once approved", async () => {
    root = mkdtempSync(join(tmpdir(), "proto-"));
    write("content/specs/001-a/prd.md", prd("001", "in-review"));
    write("content/specs/001-a/prototype/index.html", bad);
    write("content/specs/002-b/prd.md", prd("002", "approved"));
    write("content/specs/002-b/prototype/index.html", bad);
    const result = await runPrototypeCheck(root, { ok: true, classes: cssClasses(PIXELS) });
    expect(result.reports).toEqual([
      {
        file: "content/specs/001-a/prototype/index.html",
        problems: [`uses "kp-gone", which neither Pixels' stylesheet nor the page's own <style> defines. Copy the markup from Pixels (bun ci/pixels-demo.ts <item>) rather than guessing class names.`],
      },
    ]);
    expect(result.warnings).toEqual([
      {
        file: "content/specs/002-b/prototype/index.html",
        problems: [`uses "kp-gone", which Pixels no longer defines. Pixels changed after approval: amend the prototype (product lead) so it names real classes again.`],
      },
    ]);
  });

  test("when Pixels can't be read, class names aren't checked", async () => {
    root = mkdtempSync(join(tmpdir(), "proto-"));
    write("content/specs/001-a/prd.md", prd("001", "draft"));
    write("content/specs/001-a/prototype/index.html", bad);
    expect(await runPrototypeCheck(root, { ok: false, message: "down" })).toEqual({ reports: [], warnings: [], checked: 1 });
  });

  test("the CLI fails on in-progress prototypes, passes with a warning on approved ones", async () => {
    root = mkdtempSync(join(tmpdir(), "proto-"));
    write("pixels.css", PIXELS);
    write("pixels.html", '<template id="page-button-demo"><button class="kp-button">A</button></template>');
    write("content/specs/002-b/prd.md", prd("002", "approved"));
    write("content/specs/002-b/prototype/index.html", bad);
    const run = async () => {
      const child = Bun.spawn(["bun", join(import.meta.dir, "../prototype-check.ts"), root], {
        env: { ...process.env, PIXELS_CSS: join(root, "pixels.css"), PIXELS_HTML: join(root, "pixels.html") },
        stdout: "pipe",
        stderr: "pipe",
      });
      const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
      return { out, err, code };
    };
    const approved = await run();
    expect(approved.code).toBe(0);
    expect(approved.out).toContain("1 approved prototype(s) name classes Pixels no longer defines (warning only)");
    expect(approved.out).toContain("prototype-check: 1 prototype(s) are valid.");

    write("content/specs/002-b/prd.md", prd("002", "in-review"));
    const inReview = await run();
    expect(inReview.code).toBe(1);
    expect(inReview.err).toContain('uses "kp-gone"');
  });
});
