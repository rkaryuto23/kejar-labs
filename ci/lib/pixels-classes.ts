// The class names Pixels' stylesheet defines (issue 19). An approved prototype is read as
// HTML by people and by the AI skills, so its class names must be real Pixels classes:
// prototype-check compares them with this list.

import { demoItems, extractDemo, PIXELS_ORIGIN, PIXELS_STYLESHEET } from "./pixels-demo";

/** Class names used in CSS selectors. Comments, strings and url(...) are skipped, so ".5rem" or a file name never counts. */
export function cssClasses(css: string): Set<string> {
  const text = css
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/url\(\s*(['"]?)[^)]*?\1\s*\)/gi, " ")
    .replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, " ");
  const classes = new Set<string>();
  // Only selector text: what comes before a "{". Declarations sit between "{" and "}".
  for (const block of text.split("}")) {
    const selector = block.includes("{") ? block.slice(0, block.lastIndexOf("{")) : "";
    const prelude = selector.slice(selector.lastIndexOf(";") + 1);
    for (const match of prelude.matchAll(/\.(-?[_a-zA-Z][_a-zA-Z0-9-]*)/g)) classes.add(match[1]);
  }
  return classes;
}

/**
 * Class names Pixels' own demos use. Some documented classes carry no rule of their own
 * (`td.kp-table-nothing` is styled through its row), so the stylesheet alone would miss them.
 */
export function demoClasses(siteHtml: string): Set<string> {
  const classes = new Set<string>();
  for (const item of demoItems(siteHtml)) {
    const demo = extractDemo(siteHtml, item);
    for (const match of demo?.html.matchAll(/\sclass="([^"]*)"/g) ?? []) {
      match[1].split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
    }
  }
  return classes;
}

export type PixelsClasses = { ok: true; classes: Set<string> } | { ok: false; message: string };

async function read(file: string | undefined, url: string): Promise<string> {
  if (file) return Bun.file(file).text();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

/**
 * Pixels' classes: those its stylesheet defines and those its demos use. Read from the live
 * site, or from the files in PIXELS_CSS and PIXELS_HTML (tests, offline use). Both are needed:
 * with only one, some real classes would look unknown.
 */
export async function loadPixelsClasses(env: Record<string, string | undefined> = process.env): Promise<PixelsClasses> {
  try {
    const [css, site] = await Promise.all([read(env.PIXELS_CSS, PIXELS_STYLESHEET), read(env.PIXELS_HTML, `${PIXELS_ORIGIN}/`)]);
    const fromCss = cssClasses(css);
    // A sanity check on the live site (a login or error page instead of the stylesheet); test files are small.
    if (!env.PIXELS_CSS && fromCss.size < 50) return { ok: false, message: `${PIXELS_STYLESHEET} defines only ${fromCss.size} classes; it doesn't look like Pixels` };
    if (demoItems(site).length === 0) return { ok: false, message: `${PIXELS_ORIGIN}/ has no component demos; it doesn't look like Pixels` };
    return { ok: true, classes: new Set([...fromCss, ...demoClasses(site)]) };
  } catch (error) {
    return { ok: false, message: `can't read Pixels: ${(error as Error).message}` };
  }
}
