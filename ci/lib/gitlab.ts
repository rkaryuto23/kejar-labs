// The GitLab REST API (v4) calls the CI jobs make.
// `fetch` is a parameter so tests can pass canned responses.

export interface MergeRequestRef {
  apiUrl: string; // CI_API_V4_URL, e.g. https://gitlab.com/api/v4
  projectId: string; // CI_PROJECT_ID
  iid: string; // CI_MERGE_REQUEST_IID
  token: string;
  tokenVar?: string; // the CI variable the token came from, for error messages
}

export interface MergeRequestApprovals {
  author: string;
  approvedBy: string[];
}

export interface MergeRequestDetails {
  author: string;
  description: string;
  labels: string[];
}

type Fetch = (
  url: string,
  init: { method?: string; headers: Record<string, string>; body?: string },
) => Promise<Response>;

function projectUrl(mr: MergeRequestRef, path: string): string {
  return `${mr.apiUrl.replace(/\/$/, "")}/projects/${encodeURIComponent(mr.projectId)}${path}`;
}

async function call(
  fetchFn: Fetch,
  mr: MergeRequestRef,
  path: string,
  options: { method?: string; body?: unknown; allow404?: boolean } = {},
): Promise<unknown> {
  const headers: Record<string, string> = { "PRIVATE-TOKEN": mr.token };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetchFn(projectUrl(mr, path), {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (options.allow404 && response.status === 404) return null;
  if (!response.ok) {
    const hint =
      response.status === 401 || response.status === 403
        ? ` (check that ${mr.tokenVar ?? "the token"} is set, not expired, and has the scope this job needs)`
        : "";
    throw new Error(`GitLab API ${options.method ?? "GET"} ${path} answered ${response.status} ${response.statusText}${hint}`);
  }
  return response.json();
}

function username(value: unknown): string | null {
  const name = (value as { username?: unknown } | null)?.username;
  return typeof name === "string" ? name : null;
}

export async function fetchMergeRequest(mr: MergeRequestRef, fetchFn: Fetch = fetch): Promise<MergeRequestDetails> {
  const details = (await call(fetchFn, mr, `/merge_requests/${mr.iid}`)) as Record<string, unknown>;
  const author = username(details.author);
  if (!author) throw new Error("GitLab API: the merge request has no author username");
  const labels = Array.isArray(details.labels) ? details.labels.filter((l): l is string => typeof l === "string") : [];
  return { author, description: typeof details.description === "string" ? details.description : "", labels };
}

export async function fetchApprovals(mr: MergeRequestRef, fetchFn: Fetch = fetch): Promise<MergeRequestApprovals> {
  const [details, approvals] = await Promise.all([
    fetchMergeRequest(mr, fetchFn),
    call(fetchFn, mr, `/merge_requests/${mr.iid}/approvals`),
  ]);
  const list = (approvals as { approved_by?: unknown }).approved_by;
  if (!Array.isArray(list)) throw new Error("GitLab API: the approvals response has no approved_by list");
  const approvedBy = list.map((entry) => username((entry as { user?: unknown }).user)).filter((n): n is string => n !== null);
  return { author: details.author, approvedBy };
}

/** Whether issue `iid` exists in the project (and the token can see it). */
export async function issueExists(mr: MergeRequestRef, iid: number, fetchFn: Fetch = fetch): Promise<boolean> {
  return (await call(fetchFn, mr, `/issues/${iid}`, { allow404: true })) !== null;
}

/** Adds and/or removes labels on the merge request. Needs a token with the api scope. */
export async function updateLabels(
  mr: MergeRequestRef,
  change: { add?: string[]; remove?: string[] },
  fetchFn: Fetch = fetch,
): Promise<void> {
  const body: Record<string, string> = {};
  if (change.add?.length) body.add_labels = change.add.join(",");
  if (change.remove?.length) body.remove_labels = change.remove.join(",");
  if (Object.keys(body).length === 0) return;
  await call(fetchFn, mr, `/merge_requests/${mr.iid}`, { method: "PUT", body });
}

/** The MR to work on, from GitLab's predefined CI variables and the named token variable, or what's missing. */
export function mergeRequestFromEnv(
  env: Record<string, string | undefined>,
  tokenVar = "GITLAB_API_TOKEN",
): { ok: true; mr: MergeRequestRef } | { ok: false; missing: string[] } {
  const vars: [keyof MergeRequestRef, string][] = [
    ["apiUrl", "CI_API_V4_URL"],
    ["projectId", "CI_PROJECT_ID"],
    ["iid", "CI_MERGE_REQUEST_IID"],
    ["token", tokenVar],
  ];
  const missing = vars.filter(([, name]) => !env[name]).map(([, name]) => name);
  if (missing.length > 0) return { ok: false, missing };
  const mr = Object.fromEntries(vars.map(([key, name]) => [key, env[name]])) as unknown as MergeRequestRef;
  return { ok: true, mr: { ...mr, tokenVar } };
}
