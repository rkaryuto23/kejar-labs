// Which GitLab project holds kejar-lab's issues: from the clone's origin remote, or from
// KEJAR_LAB_PROJECT / KEJAR_LAB_GITLAB_URL. Used by the scripts the ticket skills run.

import { git } from "./git";
import { projectFromRemote } from "./gitlab";

export type KejarLabProject = { ok: true; webUrl: string; apiUrl: string; path: string } | { ok: false; message: string };

export function kejarLabProject(root: string, env: Record<string, string | undefined> = process.env): KejarLabProject {
  const remote = git(root, ["remote", "get-url", "origin"]);
  const fromRemote = remote.ok ? projectFromRemote(remote.stdout) : null;
  const webUrl = (env.KEJAR_LAB_GITLAB_URL ?? fromRemote?.webUrl ?? "https://gitlab.com").replace(/\/$/, "");
  const path = env.KEJAR_LAB_PROJECT ?? fromRemote?.path;
  if (!path) return { ok: false, message: "can't tell the GitLab project: kejar-lab has no origin remote. Set KEJAR_LAB_PROJECT." };
  return { ok: true, webUrl, apiUrl: `${webUrl}/api/v4`, path };
}
