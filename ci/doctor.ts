// `bun run doctor`: checks this computer is set up for kejar-lab and says how to fix what isn't
// (issue 21). Not a CI job: run it after "Getting set up" in CONTRIBUTING.md, or when stuck.
//
// Usage: bun ci/doctor.ts [--dev] [--offline]
//   --dev      also check what code-repo sessions need (CLAUDE.md loading, GITLAB_TOKEN)
//   --offline  skip the push check, which contacts the server

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { formatFindings, type Probe, runDoctor } from "./lib/doctor";

const args = process.argv.slice(2);
const probe: Probe = {
  bunVersion: Bun.version,
  cwd: process.cwd(),
  home: homedir(),
  env: process.env,
  async run(cmd, cmdArgs, options = {}) {
    try {
      const child = Bun.spawn([cmd, ...cmdArgs], {
        env: { ...process.env, ...options.env },
        stdin: "ignore",
        stdout: "pipe",
        stderr: "pipe",
      });
      const timer = options.timeoutMs ? setTimeout(() => child.kill(), options.timeoutMs) : null;
      const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
      if (timer) clearTimeout(timer);
      return { ok: code === 0, stdout, stderr: child.killed ? `${stderr}\ntimed out` : stderr };
    } catch (error) {
      return { ok: false, stdout: "", stderr: (error as Error).message }; // command not found
    }
  },
  exists: existsSync,
  read: (path) => (existsSync(path) ? readFileSync(path, "utf8") : null),
};

const findings = await runDoctor(probe, { dev: args.includes("--dev"), offline: args.includes("--offline") });
console.log(formatFindings(findings));
process.exit(findings.some((f) => f.level === "fail") ? 1 : 0);
