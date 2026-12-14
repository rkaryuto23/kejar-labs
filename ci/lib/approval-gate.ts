// approval-gate (ADR 0001): what the MR changed decides which groups must approve it.
// Pure: no git, no network. The CLI lives in ../approval-gate.ts.
//
// To gate something new (issues 06, 07), add a rule to RULES.

import type { Amendment } from "./amendments";
import type { ApproverGroup, Approvers } from "./approvers";
import type { StatusMove } from "./check-transitions";
import type { Status } from "./frontmatter";

/** What an MR changes. */
export interface ChangeSet {
  files: string[]; // repo-relative, forward slashes
  statusMoves: StatusMove[]; // specs whose status differs from main's
  amendments: Amendment[]; // content changes to specs that are approved or later
}

export interface Rule {
  group: ApproverGroup;
  why: string; // finishes the sentence "needs <group> approval because the MR …"
  /** The files (or other changes) that trigger the rule; empty when it doesn't apply. */
  triggers(changes: ChangeSet): string[];
}

const ENG_MD = /^content\/specs\/[^/]+\/eng\.md$/;

/** Files both teams depend on: one product and one tech approval (design §6). */
export const SHARED_PATHS = [
  "content/CONTEXT.md",
  "content/adr/",
  ".claude/skills/",
  // Instructions every Claude session in this repo follows.
  "CLAUDE.md",
  ".gitlab/",
  // The checks themselves: CI runs main's copy in MR pipelines, so changing them is a governance change.
  ".gitlab-ci.yml",
  "ci/",
];
const isShared = (file: string) =>
  SHARED_PATHS.some((path) => (path.endsWith("/") ? file.startsWith(path) : file === path));
const SHARED_WHY = "changes files both teams depend on";

/** The moves into `targets`, described as "path (from → to)". */
function movesInto(targets: Status[]) {
  return ({ statusMoves }: ChangeSet) =>
    statusMoves
      .filter((move) => targets.includes(move.to))
      .map((move) => `${move.file} (${move.from ?? "new"} → ${move.to})`);
}

export const RULES: Rule[] = [
  {
    group: "tech",
    why: "changes engineering decisions (eng.md)",
    triggers: ({ files }) => files.filter((file) => ENG_MD.test(file)),
  },
  {
    group: "product_lead",
    why: "approves a spec",
    triggers: movesInto(["approved"]),
  },
  {
    group: "release",
    why: "moves a spec to a release stage",
    triggers: movesInto(["staging", "internal", "public"]),
  },
  {
    group: "product_lead",
    why: "amends a spec that is already approved",
    triggers: ({ amendments }) => amendments.flatMap((a) => a.changes),
  },
  // draft ↔ in-review needs no gated approval.
  // Shared files need two different people: one from product, one from tech.
  { group: "product", why: SHARED_WHY, triggers: ({ files }) => files.filter(isShared) },
  { group: "tech", why: SHARED_WHY, triggers: ({ files }) => files.filter(isShared) },
];

export interface Requirement {
  group: ApproverGroup;
  reasons: { why: string; triggers: string[] }[];
}

/** The groups that must approve, one entry per group, in the order rules list them. */
export function requiredApprovals(changes: ChangeSet, rules: Rule[] = RULES): Requirement[] {
  const byGroup = new Map<ApproverGroup, Requirement>();
  for (const rule of rules) {
    const triggers = rule.triggers(changes);
    if (triggers.length === 0) continue;
    const requirement = byGroup.get(rule.group) ?? { group: rule.group, reasons: [] };
    requirement.reasons.push({ why: rule.why, triggers });
    byGroup.set(rule.group, requirement);
  }
  return [...byGroup.values()];
}

export interface GateInput {
  required: Requirement[];
  approvers: Approvers;
  approvedBy: string[]; // usernames of everyone who has approved the MR
  author: string;
}

export interface GateResult {
  ok: boolean;
  satisfied: { group: ApproverGroup; by: string }[];
  missing: Requirement[];
  ignoredAuthorApproval: boolean; // the author approved and is in a required group
}

/**
 * Each required group needs its own approver: someone in the group who isn't the author and
 * isn't already counted for another group. So one person in two groups covers only one of them.
 * Finds the assignment that covers the most groups.
 */
export function evaluateGate({ required, approvers, approvedBy, author }: GateInput): GateResult {
  const authorName = author.toLowerCase();
  const approved = new Set(approvedBy.map((name) => name.toLowerCase()));
  const eligible = required.map((req) =>
    approvers[req.group].filter((name) => name !== authorName && approved.has(name)),
  );

  let best: (string | null)[] = required.map(() => null);
  const count = (assignment: (string | null)[]) => assignment.filter((name) => name !== null).length;

  const search = (index: number, used: Set<string>, assignment: (string | null)[]) => {
    if (count(best) === required.length) return;
    if (index === required.length) {
      if (count(assignment) > count(best)) best = [...assignment];
      return;
    }
    for (const name of eligible[index]) {
      if (used.has(name)) continue;
      used.add(name);
      assignment[index] = name;
      search(index + 1, used, assignment);
      used.delete(name);
    }
    assignment[index] = null;
    search(index + 1, used, assignment);
  };
  search(0, new Set(), required.map(() => null));

  const satisfied = required.flatMap((req, i) => (best[i] ? [{ group: req.group, by: best[i] as string }] : []));
  const missing = required.filter((_, i) => best[i] === null);
  const ignoredAuthorApproval =
    approved.has(authorName) && required.some((req) => approvers[req.group].includes(authorName));

  return { ok: missing.length === 0, satisfied, missing, ignoredAuthorApproval };
}

export function formatGate(result: GateResult, approvers: Approvers, author: string): string {
  const lines: string[] = [];
  for (const { group, by } of result.satisfied) lines.push(`✓ ${group}: approved by @${by}`);
  for (const req of result.missing) {
    const who = approvers[req.group].filter((name) => name !== author.toLowerCase());
    lines.push(`✗ ${req.group}: needs an approval from ${who.length ? who.map((n) => `@${n}`).join(", ") : "nobody else in the group (only the author is in it)"}`);
    for (const reason of req.reasons) {
      lines.push(`    because the MR ${reason.why}: ${reason.triggers.join(", ")}`);
    }
  }
  if (result.ignoredAuthorApproval) {
    lines.push(`  (@${author.toLowerCase()} approved, but the author's own approval doesn't count)`);
  }
  return lines.join("\n");
}
