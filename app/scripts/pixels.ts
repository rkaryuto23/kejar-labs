// bun run pixels: packs @kejar-pixels/tokens and @kejar-pixels/react at the commit pinned in
// app/pixels.version and copies the tarballs to app/vendor/, where app/package.json points (ADR 0003).
//
// Runs before `bun install`, so it uses only Bun and Node built-ins. The Pixels checkout is cached
// outside the repo (so `bun test` never finds Pixels' own tests): $PIXELS_CACHE, or
// ~/.cache/kejar-lab/pixels. Pixels' own tests and generated-file checks (which need Python) are
// not run here; they are Pixels' CI's job.

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { PIXELS_REPO, TARBALLS, parsePin, plan } from "./pixels-plan";

const appDir = resolve(import.meta.dir, "..");
const vendorDir = join(appDir, "vendor");
const vendoredFile = join(vendorDir, "pixels.commit");
const checkout = process.env.PIXELS_CACHE ?? join(homedir(), ".cache", "kejar-lab", "pixels");
const distDir = join(checkout, "dist");

// The real bun executable goes first on PATH: when Bun was installed with npm, `bun` on PATH is a
// .cmd wrapper on Windows, and Bun refuses to pass Pixels' `"use client"` banner through one.
const PATH_KEY = Object.keys(process.env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
const childEnv = {
  ...process.env,
  [PATH_KEY]: [dirname(process.execPath), process.env[PATH_KEY]].filter(Boolean).join(delimiter),
  GIT_TERMINAL_PROMPT: "0",
};

function run(command: string, args: string[], cwd: string): string {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: childEnv,
    shell: false,
  });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    throw new Error(`${command} ${args.join(" ")} failed in ${cwd}${output ? `:\n${output}` : ""}`);
  }
  return result.stdout.trim();
}

function headOf(dir: string): string | null {
  if (!existsSync(join(dir, ".git"))) return null;
  const result = spawnSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
}

function main(): void {
  const pin = parsePin(readFileSync(join(appDir, "pixels.version"), "utf8"));
  const vendored = existsSync(vendoredFile) ? readFileSync(vendoredFile, "utf8").trim() : null;
  const tarballsPresent = TARBALLS.every((name) => existsSync(join(vendorDir, name)));
  const { upToDate, steps } = plan({ pin, vendored, tarballsPresent, checkoutCommit: headOf(checkout) });

  if (upToDate) {
    console.log(`pixels: app/vendor/ already holds Pixels ${pin.slice(0, 8)}.`);
    return;
  }
  console.log(`pixels: packing Pixels ${pin.slice(0, 8)} (checkout in ${checkout}).`);

  for (const step of steps) {
    switch (step) {
      case "clone":
        mkdirSync(checkout, { recursive: true });
        run("git", ["init", "--quiet"], checkout);
        run("git", ["remote", "add", "origin", PIXELS_REPO], checkout);
        break;
      case "fetch":
        console.log("pixels: fetching from GitLab…");
        try {
          run("git", ["fetch", "--quiet", "--depth", "1", "origin", pin], checkout);
        } catch (error) {
          throw new Error(`${(error as Error).message}
No network? The first run needs gitlab.com; later runs reuse the cache.`);
        }
        break;
      case "checkout":
        // Exact bytes as committed: Pixels checks its generated files, and CRLF on Windows fails that.
        run("git", ["config", "core.autocrlf", "false"], checkout);
        run("git", ["checkout", "--quiet", "--force", pin], checkout);
        break;
      case "install":
        console.log("pixels: installing Pixels' dependencies…");
        run(process.execPath, ["install", "--frozen-lockfile"], checkout);
        break;
      case "build":
        console.log("pixels: building tokens and components…");
        run(process.execPath, ["run", "--filter", "@kejar-pixels/*", "build"], checkout);
        break;
      case "pack":
        mkdirSync(distDir, { recursive: true });
        for (const pkg of ["tokens", "react"]) {
          run(process.execPath, ["pm", "pack", "--destination", distDir], join(checkout, "packages", pkg));
        }
        break;
      case "copy":
        mkdirSync(vendorDir, { recursive: true });
        for (const name of TARBALLS) {
          const from = join(distDir, name);
          if (!existsSync(from)) throw new Error(`Pixels at ${pin} didn't produce ${name}; check app/package.json`);
          copyFileSync(from, join(vendorDir, name));
        }
        writeFileSync(vendoredFile, `${pin}\n`);
        break;
    }
  }
  console.log(`pixels: done. app/vendor/ holds Pixels ${pin.slice(0, 8)}; now run bun install.`);
}

try {
  main();
} catch (error) {
  console.error(`pixels: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
