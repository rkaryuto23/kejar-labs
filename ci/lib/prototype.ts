// Rules for content/specs/NNN-slug/prototype/index.html (design §7, issue 14).
// A prototype is opened straight from the file or the internal site, shown to users, and
// read as the approved record of the UI (issue 19), so it must be self-contained: Pixels' stylesheet, its own inline
// script, and nothing else from the network.

import { PIXELS_ORIGIN, PIXELS_STYLESHEET } from "./pixels-demo";
import { cssClasses } from "./pixels-classes";

const PIXELS_HOST = new URL(PIXELS_ORIGIN).host;

type Kind = "script" | "resource";

/** Where a URL points: inside the prototype, data:, Pixels, or somewhere else. */
function classify(url: string): "local" | "data" | "pixels" | "other" {
  const value = url.trim();
  if (value === "" || value.startsWith("#")) return "local";
  if (/^data:/i.test(value)) return "data";
  if (value.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(value)) {
    try {
      const parsed = new URL(value, "https://example.invalid/");
      return parsed.host === PIXELS_HOST && parsed.protocol === "https:" ? "pixels" : "other";
    } catch {
      return "other";
    }
  }
  return "local";
}

function urlProblem(kind: Kind, where: string, url: string): string | null {
  const place = classify(url);
  if (kind === "script" && (place === "pixels" || place === "other")) {
    return `${where} loads a script from ${url}; write the prototype's script inline in the page instead (Pixels' own scripts belong to its docs site and can change any day).`;
  }
  if (place === "other") {
    return `${where} loads ${url}; a prototype may load only from ${PIXELS_ORIGIN} or its own prototype/ folder.`;
  }
  return null;
}

/** url(...) and @import targets in CSS text. */
function cssUrls(css: string): string[] {
  const urls = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)].map((m) => m[2]);
  const imports = [...css.matchAll(/@import\s+(['"])([^'"]+)\1/gi)].map((m) => m[2]);
  return [...urls, ...imports];
}

function srcsetUrls(srcset: string): string[] {
  return srcset
    .split(",")
    .map((candidate) => candidate.trim().split(/\s+/)[0])
    .filter(Boolean);
}

/** Problems with one prototype page. Empty when it's fine. */
export async function checkPrototype(html: string): Promise<string[]> {
  const problems: string[] = [];
  const add = (problem: string | null) => {
    if (problem && !problems.includes(problem)) problems.push(problem);
  };
  const seen = { linksPixels: false, lang: null as string | null, hasSwitcher: false, styleText: "" };

  const resourceAttrs: [string, string[]][] = [
    ["img", ["src", "srcset"]],
    ["source", ["src", "srcset"]],
    ["iframe", ["src"]],
    ["video", ["src", "poster"]],
    ["audio", ["src"]],
    ["track", ["src"]],
    ["embed", ["src"]],
    ["object", ["data"]],
    ["image", ["href"]], // SVG
    ["use", ["href"]], // SVG
  ];

  let rewriter = new HTMLRewriter()
    .on("html", { element: (el) => void (seen.lang = el.getAttribute("lang")) })
    .on("[data-prototype-states]", { element: () => void (seen.hasSwitcher = true) })
    .on("script[src]", { element: (el) => add(urlProblem("script", "<script>", el.getAttribute("src") ?? "")) })
    .on("link[href]", {
      element: (el) => {
        const href = el.getAttribute("href") ?? "";
        const rel = (el.getAttribute("rel") ?? "").toLowerCase().split(/\s+/);
        if (rel.includes("stylesheet") && href.split(/[?#]/)[0] === PIXELS_STYLESHEET) seen.linksPixels = true;
        if (rel.some((r) => ["stylesheet", "icon", "preload", "modulepreload", "manifest", "prefetch"].includes(r))) {
          add(urlProblem(rel.includes("modulepreload") ? "script" : "resource", "<link>", href));
        }
      },
    })
    .on("[style]", { element: (el) => cssUrls(el.getAttribute("style") ?? "").forEach((u) => add(urlProblem("resource", "a style attribute", u))) })
    .on("style", { text: (chunk) => void (seen.styleText += chunk.text) });

  for (const [tag, attrs] of resourceAttrs) {
    rewriter = rewriter.on(tag, {
      element: (el) => {
        for (const attr of attrs) {
          const value = el.getAttribute(attr);
          if (value === null) continue;
          const urls = attr === "srcset" ? srcsetUrls(value) : [value];
          urls.forEach((u) => add(urlProblem("resource", `<${tag}>`, u)));
        }
      },
    });
  }

  await rewriter.transform(new Response(html)).text();
  cssUrls(seen.styleText).forEach((u) => add(urlProblem("resource", "a <style> block", u)));

  const { lang } = seen;
  if (!seen.linksPixels) {
    problems.unshift(`doesn't link Pixels' stylesheet: add <link rel="stylesheet" href="${PIXELS_STYLESHEET}"> in <head>.`);
  }
  if (!lang || lang.toLowerCase().split("-")[0] !== "id") {
    problems.push(`<html> must have lang="id": prototype copy is Indonesian${lang ? `, but it says lang="${lang}"` : ""}.`);
  }
  if (!seen.hasSwitcher) {
    problems.push(
      "has no state switcher: an element with data-prototype-states, holding one button per state (see .claude/skills/prototype/TEMPLATE.html).",
    );
  }
  return problems;
}

/**
 * Class names the page uses that neither Pixels nor the page's own <style> defines (issue 19).
 * The approved prototype is read as HTML by people and by the AI skills, so a misspelt or
 * retired Pixels class is a wrong instruction, not just a styling slip.
 */
export async function unknownClasses(html: string, pixels: Set<string>): Promise<string[]> {
  const used = new Set<string>();
  let styleText = "";
  await new HTMLRewriter()
    .on("[class]", { element: (el) => (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean).forEach((c) => used.add(c)) })
    .on("style", { text: (chunk) => void (styleText += chunk.text) })
    .transform(new Response(html))
    .text();
  const own = cssClasses(styleText);
  return [...used].filter((c) => !pixels.has(c) && !own.has(c)).sort();
}
