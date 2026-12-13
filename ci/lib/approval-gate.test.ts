import { describe, expect, test } from "bun:test";
import { evaluateGate, formatGate, requiredApprovals, type Requirement, type Rule } from "./approval-gate";
import { type Approvers, parseApprovers } from "./approvers";
import { fetchApprovals, mergeRequestFromEnv } from "./gitlab";

const APPROVERS: Approvers = {
  product_lead: ["lead"],
  tech: ["dev.a", "dev.b"],
  release: ["manager"],
  product: ["pm", "dev.a"],
};

describe("parseApprovers", () => {
  const valid = "product_lead: [lead]\ntech: [dev.a, Dev.B]\nrelease: [manager]\nproduct:\n  - pm\n";

  test("reads every group, lowercasing usernames", () => {
    expect(parseApprovers(valid)).toEqual({
      ok: true,
      approvers: { product_lead: ["lead"], tech: ["dev.a", "dev.b"], release: ["manager"], product: ["pm"] },
    });
  });

  test("fails on an unknown key", () => {
    const result = parseApprovers(`${valid}designers: [ana]\n`);
    expect(result).toEqual({ ok: false, problems: [expect.stringContaining('"designers" isn\'t an approver group')] });
  });

  test("fails on an empty, missing or non-list group", () => {
    const result = parseApprovers("product_lead: []\ntech: dev.a\nrelease:\n");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.problems).toEqual([
      '"product_lead" is empty; list at least one GitLab username',
      '"tech" must be a list, e.g. tech: [username]',
      '"release" is missing; list at least one GitLab username',
      '"product" is missing; list at least one GitLab username',
    ]);
  });

  test("fails on entries that aren't usernames", () => {
    const result = parseApprovers(valid.replace("[manager]", '["@manager", 42]'));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems[0]).toContain('"release" has entries that aren\'t GitLab usernames');
  });

  test("fails on invalid YAML or a non-mapping", () => {
    expect(parseApprovers("tech: [unclosed").ok).toBe(false);
    expect(parseApprovers("- just\n- a list\n").ok).toBe(false);
  });
});

describe("requiredApprovals", () => {
  test("files outside the gated paths need nothing", () => {
    expect(
      requiredApprovals({ files: ["README.md", "content/specs/001-a/prd.md", "content/specs/001-a/prototype/index.html"] }),
    ).toEqual([]);
  });

  test("an eng.md needs tech, listing every eng.md in one requirement", () => {
    expect(
      requiredApprovals({ files: ["content/specs/001-a/eng.md", "content/specs/002-b/eng.md", "README.md"] }),
    ).toEqual([
      {
        group: "tech",
        reasons: [
          { why: "changes engineering decisions (eng.md)", triggers: ["content/specs/001-a/eng.md", "content/specs/002-b/eng.md"] },
        ],
      },
    ]);
  });

  test("only a spec's own eng.md counts", () => {
    expect(requiredApprovals({ files: ["content/eng.md", "content/specs/001-a/notes/eng.md", "docs/eng.md"] })).toEqual([]);
  });

  test("rules for the same group merge into one requirement", () => {
    const rules: Rule[] = [
      { group: "tech", why: "a", triggers: () => ["x"] },
      { group: "product", why: "b", triggers: () => ["y"] },
      { group: "tech", why: "c", triggers: () => ["z"] },
      { group: "release", why: "d", triggers: () => [] },
    ];
    expect(requiredApprovals({ files: [] }, rules).map((r) => [r.group, r.reasons.length])).toEqual([
      ["tech", 2],
      ["product", 1],
    ]);
  });
});

const need = (...groups: Requirement["group"][]): Requirement[] =>
  groups.map((group) => ({ group, reasons: [{ why: "test", triggers: ["f"] }] }));

describe("evaluateGate", () => {
  test("passes when nothing is required", () => {
    expect(evaluateGate({ required: [], approvers: APPROVERS, approvedBy: [], author: "x" }).ok).toBe(true);
  });

  test("fails without approvals and names the missing group", () => {
    const result = evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: [], author: "pm" });
    expect(result.ok).toBe(false);
    expect(result.missing.map((m) => m.group)).toEqual(["tech"]);
  });

  test("passes once a tech member who isn't the author approves", () => {
    const result = evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: ["dev.b"], author: "pm" });
    expect(result).toMatchObject({ ok: true, satisfied: [{ group: "tech", by: "dev.b" }] });
  });

  test("approvals from people outside the group don't count", () => {
    expect(evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: ["lead", "pm"], author: "x" }).ok).toBe(false);
  });

  test("the author's own approval is ignored even when they're in the group", () => {
    const result = evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: ["dev.a"], author: "dev.a" });
    expect(result).toMatchObject({ ok: false, ignoredAuthorApproval: true });
    expect(evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: ["dev.a", "dev.b"], author: "dev.a" }).ok).toBe(true);
  });

  test("usernames compare case-insensitively", () => {
    expect(evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: ["Dev.A"], author: "DEV.A" }).ok).toBe(false);
    expect(evaluateGate({ required: need("tech"), approvers: APPROVERS, approvedBy: ["Dev.B"], author: "pm" }).ok).toBe(true);
  });

  test("a revoked approval (no longer listed) fails again", () => {
    const input = { required: need("tech"), approvers: APPROVERS, author: "pm" };
    expect(evaluateGate({ ...input, approvedBy: ["dev.a"] }).ok).toBe(true);
    expect(evaluateGate({ ...input, approvedBy: [] }).ok).toBe(false);
  });

  test("one person in two required groups covers only one of them", () => {
    const required = need("tech", "product");
    expect(evaluateGate({ required, approvers: APPROVERS, approvedBy: ["dev.a"], author: "x" })).toMatchObject({
      ok: false,
      missing: [{ group: "product" }],
    });
    // dev.a must cover tech and pm product, or dev.b tech and dev.a product: either works.
    expect(evaluateGate({ required, approvers: APPROVERS, approvedBy: ["dev.a", "pm"], author: "x" }).ok).toBe(true);
    expect(evaluateGate({ required, approvers: APPROVERS, approvedBy: ["dev.a", "dev.b"], author: "x" })).toMatchObject({
      ok: true,
      satisfied: [
        { group: "tech", by: "dev.b" },
        { group: "product", by: "dev.a" },
      ],
    });
  });
});

describe("formatGate", () => {
  test("says who approved, who is missing and why, and that the author's approval didn't count", () => {
    const required: Requirement[] = [
      { group: "tech", reasons: [{ why: "changes engineering decisions (eng.md)", triggers: ["content/specs/001-a/eng.md"] }] },
    ];
    const result = evaluateGate({ required, approvers: APPROVERS, approvedBy: ["dev.a"], author: "dev.a" });
    expect(formatGate(result, APPROVERS, "dev.a")).toBe(
      [
        "✗ tech: needs an approval from @dev.b",
        "    because the MR changes engineering decisions (eng.md): content/specs/001-a/eng.md",
        "  (@dev.a approved, but the author's own approval doesn't count)",
      ].join("\n"),
    );
  });
});

describe("fetchApprovals", () => {
  const mr = { apiUrl: "https://gitlab.example/api/v4/", projectId: "idsdeveloper/kejar/kejar-lab", iid: "7", token: "t0k" };

  test("reads the author and approvers, sending the token", async () => {
    const calls: { url: string; token: string }[] = [];
    const fake = async (url: string, init: { headers: Record<string, string> }) => {
      calls.push({ url, token: init.headers["PRIVATE-TOKEN"] });
      const body = url.endsWith("/approvals")
        ? { approved_by: [{ user: { username: "dev.b" } }, { user: { username: "lead" } }] }
        : { author: { username: "pm" } };
      return Response.json(body);
    };
    expect(await fetchApprovals(mr, fake)).toEqual({ author: "pm", approvedBy: ["dev.b", "lead"] });
    expect(calls.map((c) => c.url).sort()).toEqual([
      "https://gitlab.example/api/v4/projects/idsdeveloper%2Fkejar%2Fkejar-lab/merge_requests/7",
      "https://gitlab.example/api/v4/projects/idsdeveloper%2Fkejar%2Fkejar-lab/merge_requests/7/approvals",
    ]);
    expect(calls.every((c) => c.token === "t0k")).toBe(true);
  });

  test("an auth failure says to check the token", async () => {
    const fake = async () => new Response("", { status: 401, statusText: "Unauthorized" });
    await expect(fetchApprovals(mr, fake)).rejects.toThrow("check that GITLAB_API_TOKEN is set");
  });

  test("an unexpected response shape fails clearly", async () => {
    const fake = async (url: string) => Response.json(url.endsWith("/approvals") ? {} : { author: { username: "pm" } });
    await expect(fetchApprovals(mr, fake)).rejects.toThrow("no approved_by list");
  });
});

describe("mergeRequestFromEnv", () => {
  test("names the variables that are missing", () => {
    expect(mergeRequestFromEnv({ CI_API_V4_URL: "u", CI_PROJECT_ID: "1", CI_MERGE_REQUEST_IID: "2" })).toEqual({
      ok: false,
      missing: ["GITLAB_API_TOKEN"],
    });
  });
});
