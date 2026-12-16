// Where the data step reads content from: the repo's content/ for the real site, app/fixtures/ in
// development and tests, so no fake spec ever enters content/ (design §9).

import { resolve } from "node:path";

export type Source = "content" | "fixtures";

export const APP_DIR = resolve(import.meta.dir, "..");
export const REPO_ROOT = resolve(APP_DIR, "..");
export const FIXTURES_ROOT = resolve(APP_DIR, "fixtures");

/** SITE_CONTENT=fixtures|content picks the source; without it, `fallback`. */
export function pickSource(env: Record<string, string | undefined>, fallback: Source): Source {
  const value = env.SITE_CONTENT?.trim();
  if (!value) return fallback;
  if (value === "content" || value === "fixtures") return value;
  throw new Error(`SITE_CONTENT must be "content" or "fixtures", not "${value}"`);
}

/** The folder that holds `content/` for a source. */
export function rootFor(source: Source): string {
  return source === "content" ? REPO_ROOT : FIXTURES_ROOT;
}
