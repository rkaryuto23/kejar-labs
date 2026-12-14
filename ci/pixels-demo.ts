// Prints the live demo markup of a Pixels item, for /prototype to copy (issue 14).
//
// Usage: bun ci/pixels-demo.ts <item-id>     e.g. button, table, empty-page
//        bun ci/pixels-demo.ts --list        every item with a demo
// Reads https://pixels.kejar.id/ (or the file in PIXELS_HTML, for tests and offline use).

import { demoItems, extractDemo, PIXELS_ORIGIN, similarItems } from "./lib/pixels-demo";

const item = process.argv[2];
if (!item) {
  console.error("Usage: bun ci/pixels-demo.ts <item-id> | --list");
  process.exit(2);
}

const source = process.env.PIXELS_HTML;
let siteHtml: string;
try {
  siteHtml = source ? await Bun.file(source).text() : await (await fetch(`${PIXELS_ORIGIN}/`)).text();
} catch (error) {
  console.error(`pixels-demo: can't read ${source ?? PIXELS_ORIGIN}: ${(error as Error).message}`);
  process.exit(2);
}

if (item === "--list") {
  console.log(demoItems(siteHtml).join("\n"));
  process.exit(0);
}

const demo = extractDemo(siteHtml, item);
if (!demo) {
  const similar = similarItems(siteHtml, item);
  console.error(
    `pixels-demo: no demo for "${item}".` +
      (similar.length ? ` Did you mean: ${similar.join(", ")}?` : "") +
      " Run with --list to see every item.",
  );
  process.exit(1);
}

console.log(`<!-- Pixels demo: ${item}. Guide: ${PIXELS_ORIGIN}/docs/items/${item}.md -->`);
if (demo.examplePages.length) console.log(`<!-- Full example pages: ${demo.examplePages.join(" ")} -->`);
console.log(demo.html);
