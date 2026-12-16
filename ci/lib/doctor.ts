// `bun run doctor`: is this computer set up for kejar-lab? (issue 21)
// One check per step of "Getting set up" in CONTRIBUTING.md, each with a plain fix.
// Everything it looks at comes through a Probe, so tests can fake a broken setup.

import { basename, join } from "node:path";
import { projectFromRemote } from "./gitlab";

export interface Probe {
  bunVersion: string;
  cwd: string;
  home: string;
  env: Record<string, string | undefined>;
  /** Runs a command; never prompts (callers pass GIT_TERMINAL_PROMPT=0). */
  run(cmd: string, args: string[], options?: { env?: Record<string, string>; timeoutMs?: number }): Promise<{ ok: boolean; stdout: string; stderr: string }>;
  exists(path: string): boolean;
  read(path: string): string | null;
}

export type Level = "ok" | "warn" | "fail";
export interface Finding {
  level: Level;
  what: string;
  fix?: string;
}

export const KEJAR_LAB_PROJECT = "idsdeveloper/kejar/labs";
const SETUP = 'CONTRIBUTING.md, "Getting set up"';

function atLeastVersion(version: string, minimum: [number, number]): boolean {
  const [major, minor] = version.split(".").map((n) => Number.parseInt(n, 10));
  if (!Number.isFinite(major)) return false;
  return major > minimum[0] || (major === minimum[0] && (minor ?? 0) >= minimum[1]);
}

/** The checks, in the order of the setup guide. `dev` adds what developers need for code-repo sessions. */
export async function runDoctor(probe: Probe, options: { dev?: boolean; offline?: boolean } = {}): Promise<Finding[]> {
  const findings: Finding[] = [];
  const add = (level: Level, what: string, fix?: string) => findings.push({ level, what, ...(fix ? { fix } : {}) });
  const quiet = { env: { GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" } };

  // Bun
  if (atLeastVersion(probe.bunVersion, [1, 4])) add("ok", `Bun ${probe.bunVersion}`);
  else add("fail", `Bun ${probe.bunVersion} is too old (needs 1.4 or newer)`, "run `bun upgrade`");

  // git
  const gitVersion = await probe.run("git", ["--version"]);
  const version = gitVersion.stdout.match(/(\d+\.\d+(?:\.\d+)?)/)?.[1];
  if (!gitVersion.ok || !version) {
    add("fail", "git isn't installed", "install it from https://git-scm.com/downloads");
    return findings; // everything below needs git
  }
  if (atLeastVersion(version, [2, 10])) add("ok", `git ${version}`);
  else add("fail", `git ${version} is too old (opening an MR on push needs 2.10 or newer)`, "update git from https://git-scm.com/downloads");

  const name = (await probe.run("git", ["config", "user.name"])).stdout.trim();
  const email = (await probe.run("git", ["config", "user.email"])).stdout.trim();
  if (name && email) add("ok", `git knows you as ${name} <${email}>`);
  else add("fail", `git doesn't know your ${!name && !email ? "name or email" : !name ? "name" : "email"}`, `run git config --global user.name "Your Name" and git config --global user.email "you@kejar.id" (${SETUP}, step 2)`);

  // The clone
  const inRepo = await probe.run("git", ["rev-parse", "--show-toplevel"]);
  const root = inRepo.ok ? inRepo.stdout.trim() : null;
  if (!root || !probe.exists(join(root, "content", "CONTEXT.md")) || !probe.exists(join(root, "ci", "doctor.ts"))) {
    add("fail", "this isn't a kejar-lab clone", `run doctor from the kejar-lab folder (${SETUP}, step 4)`);
    return findings;
  }
  if (basename(root) === "kejar-lab") add("ok", `kejar-lab is at ${root}`);
  else add("warn", `the folder is named "${basename(root)}", not "kejar-lab"`, "rename it to kejar-lab, so code-repo sessions find it at ../kejar-lab");

  const remote = (await probe.run("git", ["-C", root, "remote", "get-url", "origin"])).stdout.trim();
  const project = remote ? projectFromRemote(remote) : null;
  const expected = probe.env.KEJAR_LAB_PROJECT ?? KEJAR_LAB_PROJECT;
  if (!remote) add("fail", "the clone has no origin remote", `clone it again as ${SETUP} says (step 4)`);
  else if (project?.path === expected && project.webUrl === "https://gitlab.com") add("ok", `origin is the GitLab project ${expected}`);
  else add("warn", `origin is ${remote}, not the GitLab project ${expected}`, "fine while kejar-lab is still on GitHub; once it moves, clone it again from GitLab");

  // Can you push? A dry-run push asks the server for write access without sending anything.
  if (remote && !options.offline) {
    const push = await probe.run("git", ["-C", root, "push", "--dry-run", "--porcelain", "origin", "HEAD:refs/heads/doctor-push-check"], { ...quiet, timeoutMs: 20_000 });
    const out = `${push.stdout}\n${push.stderr}`;
    if (push.ok) add("ok", "you can push to origin");
    else if (/could not read Username|Authentication failed|403|terminal prompts disabled|Permission denied|HTTP Basic: Access denied/i.test(out)) {
      add("fail", "origin refused your login", `create a GitLab token with read_repository and write_repository and use it as git's password; ask the tech lead to add you to the project if you aren't a member yet (${SETUP}, step 3)`);
    } else if (/timed out|Could not resolve host|unable to access|Connection refused/i.test(out)) {
      add("warn", "couldn't reach origin to check push access", "check your internet connection, then run doctor again");
    } else add("warn", "couldn't check push access", out.trim().split("\n").slice(-1)[0] || undefined);
  }

  // Dependencies. The site (app/) is a workspace, so `bun install` needs the Pixels tarballs first (ADR 0003).
  if (probe.exists(join(root, "app", "pixels.version")) && !probe.exists(join(root, "app", "vendor", "pixels.commit"))) {
    add("fail", "the site's Pixels packages aren't packed yet", "run `bun run pixels` (the first run downloads Pixels from gitlab.com), then `bun install`");
  }
  if (probe.exists(join(root, "node_modules", "typescript"))) add("ok", "dependencies are installed");
  else add("fail", "dependencies aren't installed", "run `bun run pixels`, then `bun install`, in the kejar-lab folder");

  // Claude Code
  const claude = await probe.run("claude", ["--version"], { timeoutMs: 15_000 });
  if (claude.ok) add("ok", `Claude Code ${claude.stdout.trim().split(/\s+/)[0]}`);
  else add("fail", "Claude Code isn't installed (no `claude` command)", "install it from https://code.claude.com/docs/en/setup");

  // Remembered by /to-spec; asked once if missing.
  const username = (await probe.run("git", ["-C", root, "config", "kejar-lab.gitlab-username"])).stdout.trim();
  if (username) add("ok", `your GitLab username is ${username}`);
  else add("warn", "your GitLab username isn't saved yet", "/to-spec asks for it the first time; nothing to do now");

  if (options.dev) {
    const settings = probe.read(join(probe.home, ".claude", "settings.json"));
    let claudeMd = false;
    try {
      claudeMd = JSON.parse(settings ?? "{}")?.env?.CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD === "1";
    } catch {
      add("warn", "~/.claude/settings.json isn't valid JSON");
    }
    if (claudeMd || probe.env.CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD === "1") add("ok", "code-repo sessions load kejar-lab's CLAUDE.md");
    else add("warn", "code-repo sessions won't load kejar-lab's CLAUDE.md", 'add { "env": { "CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD": "1" } } to ~/.claude/settings.json (CONTRIBUTING.md, "Developers")');

    // Presence only: the token's value is never read out or printed.
    if (probe.env.GITLAB_TOKEN) add("ok", "GITLAB_TOKEN is set");
    else add("warn", "GITLAB_TOKEN isn't set", "/to-tickets and /implement need it: a personal access token (read_api to implement, api to publish tickets), exported in the shell you start Claude Code from");
  }
  return findings;
}

const MARK: Record<Level, string> = { ok: "✓", warn: "!", fail: "✗" };

export function formatFindings(findings: Finding[]): string {
  const lines = findings.map((f) => `${MARK[f.level]} ${f.what}${f.fix ? `\n    → ${f.fix}` : ""}`);
  const fails = findings.filter((f) => f.level === "fail").length;
  const warns = findings.filter((f) => f.level === "warn").length;
  const summary = fails
    ? `${fails} thing(s) to fix before you start.`
    : warns
      ? `Ready, with ${warns} note(s) above.`
      : "Ready: everything is set up.";
  return `${lines.join("\n")}\n\n${summary}`;
}
