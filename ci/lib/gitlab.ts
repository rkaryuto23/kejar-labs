// Reads a merge request's author and approvals from the GitLab REST API (v4).
// `fetch` is a parameter so tests can pass canned responses.

export interface MergeRequestRef {
  apiUrl: string; // CI_API_V4_URL, e.g. https://gitlab.com/api/v4
  projectId: string; // CI_PROJECT_ID
  iid: string; // CI_MERGE_REQUEST_IID
  token: string; // project access token with read_api
}

export interface MergeRequestApprovals {
  author: string;
  approvedBy: string[];
}

type Fetch = (url: string, init: { headers: Record<string, string> }) => Promise<Response>;

async function getJson(fetchFn: Fetch, mr: MergeRequestRef, path: string): Promise<unknown> {
  const url = `${mr.apiUrl.replace(/\/$/, "")}/projects/${encodeURIComponent(mr.projectId)}/merge_requests/${mr.iid}${path}`;
  const response = await fetchFn(url, { headers: { "PRIVATE-TOKEN": mr.token } });
  if (!response.ok) {
    const hint =
      response.status === 401 || response.status === 403
        ? " (check that GITLAB_API_TOKEN is set, not expired, and has read_api)"
        : "";
    throw new Error(`GitLab API ${path || "/"} answered ${response.status} ${response.statusText}${hint}`);
  }
  return response.json();
}

function username(value: unknown): string | null {
  const name = (value as { username?: unknown } | null)?.username;
  return typeof name === "string" ? name : null;
}

export async function fetchApprovals(mr: MergeRequestRef, fetchFn: Fetch = fetch): Promise<MergeRequestApprovals> {
  const [details, approvals] = await Promise.all([
    getJson(fetchFn, mr, ""),
    getJson(fetchFn, mr, "/approvals"),
  ]);

  const author = username((details as { author?: unknown }).author);
  if (!author) throw new Error("GitLab API: the merge request has no author username");

  const list = (approvals as { approved_by?: unknown }).approved_by;
  if (!Array.isArray(list)) throw new Error("GitLab API: the approvals response has no approved_by list");
  const approvedBy = list.map((entry) => username((entry as { user?: unknown }).user)).filter((n): n is string => n !== null);

  return { author, approvedBy };
}

/** The MR to check, from GitLab's predefined CI variables, or what's missing. */
export function mergeRequestFromEnv(
  env: Record<string, string | undefined>,
): { ok: true; mr: MergeRequestRef } | { ok: false; missing: string[] } {
  const vars = {
    apiUrl: env.CI_API_V4_URL,
    projectId: env.CI_PROJECT_ID,
    iid: env.CI_MERGE_REQUEST_IID,
    token: env.GITLAB_API_TOKEN,
  };
  const names = { apiUrl: "CI_API_V4_URL", projectId: "CI_PROJECT_ID", iid: "CI_MERGE_REQUEST_IID", token: "GITLAB_API_TOKEN" };
  const missing = (Object.keys(vars) as (keyof typeof vars)[]).filter((key) => !vars[key]).map((key) => names[key]);
  return missing.length > 0 ? { ok: false, missing } : { ok: true, mr: vars as MergeRequestRef };
}
