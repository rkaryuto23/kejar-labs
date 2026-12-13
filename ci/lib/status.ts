// Status lifecycle rules (design §4). Pure functions: the caller supplies the status on main
// ("before", null for a new spec) and on the branch ("after", null for a deleted spec).

import { extractFrontmatter, STORED_STATUSES, type Status } from "./frontmatter";

/** Every legal move. Staying on the same status is always fine and is not listed. */
const ALLOWED_MOVES: Record<Status, Status[]> = {
  draft: ["in-review"],
  "in-review": ["approved", "draft"],
  approved: ["staging"],
  staging: ["internal"],
  internal: ["public"],
  public: [],
};

/** A brand-new spec may start here. */
export const START_STATUSES: Status[] = ["draft", "in-review"];

/** From here on, a spec is a commitment: it can't go back or be deleted. */
const LOCKED_FROM: Status = "approved";

export function isStoredStatus(value: unknown): value is Status {
  return typeof value === "string" && (STORED_STATUSES as readonly string[]).includes(value);
}

export function isLocked(status: Status): boolean {
  return STORED_STATUSES.indexOf(status) >= STORED_STATUSES.indexOf(LOCKED_FROM);
}

function list(statuses: Status[]): string {
  return statuses.join(" or ");
}

/** Returns a plain-language problem, or null when the move is allowed. */
export function transitionProblem(before: Status | null, after: Status): string | null {
  if (before === null) {
    return START_STATUSES.includes(after)
      ? null
      : `a new spec must start at ${list(START_STATUSES)}, not ${after}`;
  }
  if (before === after || ALLOWED_MOVES[before].includes(after)) return null;

  const next = ALLOWED_MOVES[before];
  const options = next.length > 0 ? `the only allowed next status is ${list(next)}` : `${before} is the final status`;
  const backwards = STORED_STATUSES.indexOf(after) < STORED_STATUSES.indexOf(before);
  const why = backwards
    ? isLocked(before)
      ? `a spec that is ${before} can't move back`
      : `that moves it backwards`
    : `that skips a stage`;
  return `status can't change from ${before} to ${after}: ${why}; ${options}`;
}

/** Returns a plain-language problem when deleting a spec with this status on main is not allowed. */
export function deletionProblem(before: Status | null): string | null {
  if (before === null || !isLocked(before)) return null;
  return `this spec is ${before} on main and can't be deleted; approved specs are permanent records`;
}

/**
 * Reads only `status` from a prd.md, tolerating everything else being broken.
 * Returns null when there's no usable status (the schema check reports that separately).
 */
export function readStatus(markdown: string): Status | null {
  const yaml = extractFrontmatter(markdown);
  if (yaml === null) return null;
  let data: unknown;
  try {
    data = Bun.YAML.parse(yaml);
  } catch {
    return null;
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) return null;
  const status = (data as Record<string, unknown>).status;
  return isStoredStatus(status) ? status : null;
}
