import { describe, expect, test } from "bun:test";
import { STORED_STATUSES, type Status } from "./frontmatter";
import { deletionProblem, readStatus, transitionProblem } from "./status";

const ALLOWED: Array<[Status, Status]> = [
  ["draft", "in-review"],
  ["in-review", "approved"],
  ["in-review", "draft"],
  ["approved", "staging"],
  ["staging", "internal"],
  ["internal", "public"],
];

const isAllowed = (before: Status, after: Status) =>
  before === after || ALLOWED.some(([b, a]) => b === before && a === after);

const ALL_PAIRS = STORED_STATUSES.flatMap((before) => STORED_STATUSES.map((after) => [before, after] as [Status, Status]));

describe("existing spec", () => {
  test.each(ALLOWED)("%s → %s passes", (before, after) => {
    expect(transitionProblem(before, after)).toBeNull();
  });

  test.each([...STORED_STATUSES])("staying at %s passes", (status) => {
    expect(transitionProblem(status, status)).toBeNull();
  });

  test.each(ALL_PAIRS.filter(([b, a]) => !isAllowed(b, a)))("%s → %s fails", (before, after) => {
    expect(transitionProblem(before, after)).toStartWith(`status can't change from ${before} to ${after}`);
  });

  test("a skip names the allowed next status", () => {
    expect(transitionProblem("draft", "public")).toBe(
      "status can't change from draft to public: that skips a stage; the only allowed next status is in-review",
    );
    expect(transitionProblem("draft", "approved")).toContain("the only allowed next status is in-review");
  });

  test("a backward move from approved or later says it can't move back", () => {
    expect(transitionProblem("approved", "in-review")).toBe(
      "status can't change from approved to in-review: a spec that is approved can't move back; the only allowed next status is staging",
    );
  });

  test("lists both options from in-review", () => {
    expect(transitionProblem("in-review", "staging")).toContain("the only allowed next status is approved or draft");
  });

  test("public is final", () => {
    expect(transitionProblem("public", "internal")).toContain("public is the final status");
  });
});

describe("new spec", () => {
  test.each(["draft", "in-review"] as Status[])("may start at %s", (status) => {
    expect(transitionProblem(null, status)).toBeNull();
  });

  test.each(["approved", "staging", "internal", "public"] as Status[])("may not start at %s", (status) => {
    expect(transitionProblem(null, status)).toBe(`a new spec must start at draft or in-review, not ${status}`);
  });
});

describe("deleting a spec", () => {
  test.each(["draft", "in-review"] as Status[])("is allowed when it is %s on main", (status) => {
    expect(deletionProblem(status)).toBeNull();
  });

  test.each(["approved", "staging", "internal", "public"] as Status[])("fails when it is %s on main", (status) => {
    expect(deletionProblem(status)).toContain(`this spec is ${status} on main and can't be deleted`);
  });

  test("is allowed when main has no readable status", () => {
    expect(deletionProblem(null)).toBeNull();
  });
});

describe("readStatus", () => {
  test("reads the status even when other fields are broken", () => {
    expect(readStatus("---\nid: 1\nstatus: approved\nrepos: nope\n---\n")).toBe("approved");
  });

  test.each([
    ["no frontmatter", "# Judul\n"],
    ["invalid YAML", "---\nstatus: [unclosed\n---\n"],
    ["unknown status", "---\nstatus: in-development\n---\n"],
    ["no status", "---\nid: 001\n---\n"],
  ])("returns null for %s", (_, markdown) => {
    expect(readStatus(markdown)).toBeNull();
  });
});
