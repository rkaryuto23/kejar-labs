// The site's data step: reads content/ (or app/fixtures/) and writes app/generated/site-data.json,
// which the pages import. Runs under Bun before `next dev` and `next build`.
//
//   bun scripts/build-data.ts              # content/, for the real site
//   bun scripts/build-data.ts --fixtures   # app/fixtures/, for development
//   SITE_CONTENT=fixtures|content overrides either.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readSpecs } from "../data/specs";
import { APP_DIR, pickSource, rootFor } from "../data/source";
import type { SiteData } from "../data/types";

const source = pickSource(process.env, process.argv.includes("--fixtures") ? "fixtures" : "content");
const data: SiteData = { source, builtAt: new Date().toISOString(), specs: readSpecs(rootFor(source)) };

const outDir = join(APP_DIR, "generated");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "site-data.json"), `${JSON.stringify(data, null, 2)}\n`);

const invalid = data.specs.filter((spec) => spec.problems.length > 0).length;
console.log(
  `site data: ${data.specs.length} spec(s) from ${source === "content" ? "content/" : "app/fixtures/"}` +
    (invalid ? `, ${invalid} with frontmatter problems (shown on the site; frontmatter-check blocks merges)` : "") +
    ".",
);
