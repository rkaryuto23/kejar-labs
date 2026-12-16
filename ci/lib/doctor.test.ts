import { describe, expect, test } from "bun:test";
import { formatFindings, type Probe, runDoctor } from "./doctor";

type Answers = Record<string, { ok: boolean; stdout?: string; stderr?: string }>;
const ROOT = "/home/rani/kejar-lab";

// A healthy computer; each test breaks one thing.
function probe(over: { answers?: Answers; files?: string[]; env?: Record<string, string>; bun?: string; settings?: string } = {}): Probe & { calls: string[] } {
  const answers: Answers = {
    "git --version": { ok: true, stdout: "git version 2.43.0\n" },
    "git config user.name": { ok: true, stdout: "Rani\n" },
    "git config user.email": { ok: true, stdout: "rani@kejar.id\n" },
    "git rev-parse --show-toplevel": { ok: true, stdout: `${ROOT}\n` },
    [`git -C ${ROOT} remote get-url origin`]: { ok: true, stdout: "https://gitlab.com/idsdeveloper/kejar/labs.git\n" },
    [`git -C ${ROOT} push --dry-run --porcelain origin HEAD:refs/heads/doctor-push-check`]: { ok: true },
    "claude --version": { ok: true, stdout: "2.1.346 (Claude Code)\n" },
    [`git -C ${ROOT} config kejar-lab.gitlab-username`]: { ok: true, stdout: "rani.product\n" },
    ...over.answers,
  };
  const files = new Set(over.files ?? [`${ROOT}/content/CONTEXT.md`, `${ROOT}/ci/doctor.ts`, `${ROOT}/node_modules/typescript`]);
  const calls: string[] = [];
  return {
    calls,
    bunVersion: over.bun ?? "1.4.4",
    cwd: ROOT,
    home: "/home/rani",
    env: over.env ?? {},
    async run(cmd, args, options) {
      const key = [cmd, ...args].join(" ");
      calls.push(`${key}${options?.env?.GIT_TERMINAL_PROMPT === "0" ? " [no prompt]" : ""}`);
      const answer = answers[key] ?? { ok: false, stderr: "not found" };
      return { ok: answer.ok, stdout: answer.stdout ?? "", stderr: answer.stderr ?? "" };
    },
    exists: (path) => files.has(path.replaceAll("\\", "/")), // doctor joins paths with \ on Windows
    read: (path) => (path.replaceAll("\\", "/") === "/home/rani/.claude/settings.json" ? (over.settings ?? null) : null),
  };
}
const levels = async (p: Probe, options = {}) => (await runDoctor(p, options)).map((f) => `${f.level} ${f.what}`);

describe("doctor", () => {
  test("a computer set up as CONTRIBUTING says is ready", async () => {
    const findings = await runDoctor(probe());
    expect(findings.every((f) => f.level === "ok")).toBe(true);
    expect(formatFindings(findings)).toEndWith("Ready: everything is set up.");
  });

  test("the push check never waits for a password prompt", async () => {
    const p = probe();
    await runDoctor(p);
    expect(p.calls).toContain(`git -C ${ROOT} push --dry-run --porcelain origin HEAD:refs/heads/doctor-push-check [no prompt]`);
  });

  test("a refused login points to the token step", async () => {
    const p = probe({ answers: { [`git -C ${ROOT} push --dry-run --porcelain origin HEAD:refs/heads/doctor-push-check`]: { ok: false, stderr: "fatal: could not read Username for 'https://gitlab.com': terminal prompts disabled" } } });
    const findings = await runDoctor(p);
    expect(findings.find((f) => f.level === "fail")).toMatchObject({ what: "origin refused your login" });
    expect(findings.find((f) => f.level === "fail")?.fix).toContain("write_repository");
    expect(formatFindings(findings)).toEndWith("1 thing(s) to fix before you start.");
  });

  test("no network is a note, not a failure; --offline skips the push check", async () => {
    const p = probe({ answers: { [`git -C ${ROOT} push --dry-run --porcelain origin HEAD:refs/heads/doctor-push-check`]: { ok: false, stderr: "fatal: unable to access 'https://gitlab.com/...': Could not resolve host: gitlab.com" } } });
    expect(await levels(p)).toContain("warn couldn't reach origin to check push access");
    const offline = probe();
    await runDoctor(offline, { offline: true });
    expect(offline.calls.some((c) => c.includes("push"))).toBe(false);
  });

  test("missing git identity, dependencies and Claude Code each fail with their fix", async () => {
    const p = probe({
      answers: { "git config user.email": { ok: false }, "claude --version": { ok: false, stderr: "command not found" } },
      files: [`${ROOT}/content/CONTEXT.md`, `${ROOT}/ci/doctor.ts`],
    });
    const findings = await runDoctor(p);
    expect(findings.filter((f) => f.level === "fail").map((f) => f.what)).toEqual([
      "git doesn't know your email",
      "dependencies aren't installed",
      "Claude Code isn't installed (no `claude` command)",
    ]);
  });

  test("a clone with the site needs the Pixels tarballs before installing", async () => {
    const base = [`${ROOT}/content/CONTEXT.md`, `${ROOT}/ci/doctor.ts`, `${ROOT}/node_modules/typescript`, `${ROOT}/app/pixels.version`];
    const missing = await runDoctor(probe({ files: base }));
    expect(missing.find((f) => f.level === "fail")).toEqual({
      level: "fail",
      what: "the site's Pixels packages aren't packed yet",
      fix: "run `bun run pixels` (the first run downloads Pixels from gitlab.com), then `bun install`",
    });
    const packed = await levels(probe({ files: [...base, `${ROOT}/app/vendor/pixels.commit`] }));
    expect(packed.filter((l) => l.startsWith("fail"))).toEqual([]);
  });

  test("old Bun, old git", async () => {
    const p = probe({ bun: "1.2.9", answers: { "git --version": { ok: true, stdout: "git version 2.9.5\n" } } });
    expect((await levels(p)).filter((l) => l.startsWith("fail"))).toEqual([
      "fail Bun 1.2.9 is too old (needs 1.4 or newer)",
      "fail git 2.9.5 is too old (opening an MR on push needs 2.10 or newer)",
    ]);
  });

  test("without git, or outside kejar-lab, it stops early", async () => {
    expect(await levels(probe({ answers: { "git --version": { ok: false } } }))).toEqual(["ok Bun 1.4.4", "fail git isn't installed"]);
    const elsewhere = await levels(probe({ answers: { "git rev-parse --show-toplevel": { ok: false } } }));
    expect(elsewhere.at(-1)).toBe("fail this isn't a kejar-lab clone");
  });

  test("a different folder name or remote is a note", async () => {
    const p = probe({
      answers: {
        "git rev-parse --show-toplevel": { ok: true, stdout: "/home/rani/labs\n" },
        "git -C /home/rani/labs remote get-url origin": { ok: true, stdout: "https://github.com/someone/kejar-labs\n" },
        "git -C /home/rani/labs push --dry-run --porcelain origin HEAD:refs/heads/doctor-push-check": { ok: true },
        "git -C /home/rani/labs config kejar-lab.gitlab-username": { ok: true, stdout: "" },
      },
      files: ["/home/rani/labs/content/CONTEXT.md", "/home/rani/labs/ci/doctor.ts", "/home/rani/labs/node_modules/typescript"],
    });
    expect((await levels(p)).filter((l) => l.startsWith("warn"))).toEqual([
      'warn the folder is named "labs", not "kejar-lab"',
      "warn origin is https://github.com/someone/kejar-labs, not the GitLab project idsdeveloper/kejar/labs",
      "warn your GitLab username isn't saved yet",
    ]);
  });

  test("--dev checks CLAUDE.md loading and that GITLAB_TOKEN is set, never printing it", async () => {
    const missing = await levels(probe(), { dev: true });
    expect(missing).toContain("warn code-repo sessions won't load kejar-lab's CLAUDE.md");
    expect(missing).toContain("warn GITLAB_TOKEN isn't set");

    const set = probe({ env: { GITLAB_TOKEN: "glpat-secret-value" }, settings: '{ "env": { "CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD": "1" } }' });
    const findings = await runDoctor(set, { dev: true });
    expect(findings.every((f) => f.level === "ok")).toBe(true);
    expect(formatFindings(findings)).not.toContain("glpat-secret-value");
  });
});
