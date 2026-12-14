// Reads Pixels' live examples (issue 14). The Pixels site keeps each item's demos in
// <template id="page-<item>-demo">; /prototype copies their markup instead of guessing class names.
// Pure: the page's HTML is passed in. The CLI lives in ../pixels-demo.ts.

export const PIXELS_ORIGIN = "https://pixels.kejar.id";
export const PIXELS_STYLESHEET = `${PIXELS_ORIGIN}/styles.css`;

const DEMO = /<template id="page-([a-z0-9-]+)-demo">([\s\S]*?)<\/template>/g;

/** Item ids that have a demo, in page order. */
export function demoItems(siteHtml: string): string[] {
  return [...siteHtml.matchAll(DEMO)].map((match) => match[1]);
}

export interface PixelsDemo {
  item: string;
  /** The demo markup, without the docs site's "Reset example" buttons. */
  html: string;
  /** Full example pages the demo links to, as absolute URLs. */
  examplePages: string[];
}

export function extractDemo(siteHtml: string, item: string): PixelsDemo | null {
  const match = [...siteHtml.matchAll(DEMO)].find((m) => m[1] === item);
  if (!match) return null;
  const html = match[2].replace(/<button class="demo-reset"[^>]*>[\s\S]*?<\/button>/g, "").trim();
  const examplePages = [
    ...new Set([...html.matchAll(/href="(examples\/[^"?#]+\.html)[^"]*"/g)].map((m) => `${PIXELS_ORIGIN}/${m[1]}`)),
  ];
  return { item, html, examplePages };
}

/** Items whose id shares a word with `item`, for "did you mean". */
export function similarItems(siteHtml: string, item: string): string[] {
  const words = item.split("-").filter((word) => word.length > 2);
  return demoItems(siteHtml).filter((id) => words.some((word) => id.includes(word)));
}
