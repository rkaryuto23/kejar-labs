import { describe, expect, test } from "bun:test";
import type { IssueRecord } from "./gitlab";
import { blockedByIn, closingRef, parentIn, parseTicketRef, repoPartClosed, ticketProblems, ticketStates, toTicket } from "./ticket-graph";
import { issueDescription, labelsFor, parseTicket, type SpecRef, taskDescription, type Ticket } from "./tickets";

const PATH = "idsdeveloper/kejar/labs";
const spec: SpecRef = { number: "007", title: "Absensi lewat kode QR", prdUrl: "https://x/prd.md", projectPath: PATH };

// The descriptions come from /to-tickets' own writers, so reading them back can't drift from what it publishes.
const draft = (file: string, md: string): Ticket => {
  const parsed = parseTicket(file, md);
  if (!parsed.ok) throw new Error(parsed.problems.join("; "));
  return parsed.ticket;
};
const api = draft("01-api.md", `---\nkey: "01"\ntitle: API issues QR codes\ntype: afk\nrepos: [api]\n---\n\n## What to build\n\nCodes.\n\n## Acceptance criteria\n\n- [ ] Works\n`);
const cross = draft(
  "02-guru.md",
  `---\nkey: "02"\ntitle: Guru shows the QR code\ntype: hitl\nrepos: [api, matrikulasi]\nblocked_by: ["01"]\n---\n\n## What to build\n\nGuru screen. Not #99.\n\n## Acceptance criteria\n\n- [ ] Works\n\n## Task: api\n\nList scans.\n\n## Task: matrikulasi\n\nShow it.\n`,
);
const issueFor = (key: string) => ({ "01": 10, "02": 11 })[key]!;
const record = (iid: number, ticket: Ticket, description: string, labels: string[], type = "issue", open = true): IssueRecord => ({
  iid,
  title: ticket.title,
  open,
  labels,
  description,
  webUrl: `https://x/${iid}`,
  type,
});
const apiIssue = record(10, api, issueDescription(spec, api, issueFor), labelsFor(spec, api));
const crossIssue = record(11, cross, issueDescription(spec, cross, issueFor), labelsFor(spec, cross));
const apiTask = record(12, cross, taskDescription(spec, cross, "api", 11), labelsFor(spec, cross, ["api"]), "task");
const feTask = record(13, cross, taskDescription(spec, cross, "matrikulasi", 11), labelsFor(spec, cross, ["matrikulasi"]), "task", false);

describe("reading published tickets back", () => {
  test("blockers come from the Blocked by section only, not the body", () => {
    expect(blockedByIn(crossIssue.description)).toEqual([10]);
    expect(blockedByIn(apiIssue.description)).toEqual([]);
    expect(blockedByIn("## Blocked by\n\n- #3\n- #4 (needs data)\n\n## Next\n\n- #5")).toEqual([3, 4]);
    expect(blockedByIn("no section #3")).toEqual([]);
  });

  test("a task names its parent", () => {
    expect(parentIn(apiTask.description)).toBe(11);
    expect(parentIn("nothing")).toBeNull();
  });

  test("a ticket gets its labels, blockers and one task per repo", () => {
    const t = toTicket(crossIssue, [apiTask, feTask]);
    expect(t).toMatchObject({ iid: 11, spec: "007", repos: ["api", "matrikulasi"], type: "hitl", blockedBy: [10] });
    expect(t.tasks).toEqual({ api: { iid: 12, open: true, url: "https://x/12" }, matrikulasi: { iid: 13, open: false, url: "https://x/13" } });
    expect(toTicket(apiIssue, [apiTask, feTask]).tasks).toEqual({});
    expect(ticketProblems(t)).toEqual([]);
  });

  test("a cross-repo ticket missing a task is reported", () => {
    const t = toTicket(crossIssue, [apiTask]);
    expect(ticketProblems(t)).toEqual(["#11 crosses repos but has no child task for matrikulasi"]);
    expect(closingRef(t, "matrikulasi", PATH)).toEqual({ ok: false, message: "#11 crosses repos but has no child task for matrikulasi" });
  });
});

describe("closing references", () => {
  test("single-repo MRs close the issue, cross-repo MRs only their task", () => {
    expect(closingRef(toTicket(apiIssue, []), "api", PATH)).toEqual({ ok: true, ref: `Closes ${PATH}#10`, closes: "issue", iid: 10 });
    const t = toTicket(crossIssue, [apiTask, feTask]);
    expect(closingRef(t, "api", PATH)).toEqual({ ok: true, ref: `Closes ${PATH}#12`, closes: "task", iid: 12 });
    expect(closingRef(t, "matrikulasi", PATH)).toEqual({ ok: true, ref: `Closes ${PATH}#13`, closes: "task", iid: 13 });
  });

  test("a repo the ticket doesn't touch gets no reference", () => {
    expect(closingRef(toTicket(apiIssue, []), "matrikulasi", PATH)).toEqual({ ok: false, message: "#10 is for api, not matrikulasi" });
  });

  test("a repo's part is finished when its task, or the single-repo issue, is closed", () => {
    const t = toTicket(crossIssue, [apiTask, feTask]);
    expect(repoPartClosed(t, "matrikulasi")).toBe(true);
    expect(repoPartClosed(t, "api")).toBe(false);
  });
});

describe("the frontier", () => {
  const a = toTicket(apiIssue, []);
  const b = toTicket(crossIssue, [apiTask, feTask]);
  const c = { ...toTicket(apiIssue, []), iid: 14, blockedBy: [11, 50] };

  test("only tickets whose blockers are all closed or done are ready", () => {
    const states = ticketStates([a, b, c], new Set());
    expect(states.get(10)).toEqual({ state: "ready", waitingOn: [] });
    expect(states.get(11)).toEqual({ state: "waiting", waitingOn: [10] });
    expect(states.get(14)).toEqual({ state: "waiting", waitingOn: [11, 50] });
  });

  test("done tickets unblock others before GitLab closes them; outside blockers are asked about", () => {
    const states = ticketStates([a, b, c], new Set([10, 11]), (iid) => iid === 50);
    expect(states.get(10)!.state).toBe("done");
    expect(states.get(11)!.state).toBe("done");
    expect(states.get(14)).toEqual({ state: "ready", waitingOn: [] });
  });

  test("closed tickets are closed and unblock", () => {
    const states = ticketStates([{ ...a, open: false }, b], new Set());
    expect(states.get(10)!.state).toBe("closed");
    expect(states.get(11)!.state).toBe("ready");
  });
});

test("ticket references in the forms a developer types", () => {
  expect(parseTicketRef("15")).toBe(15);
  expect(parseTicketRef("#15")).toBe(15);
  expect(parseTicketRef(`${PATH}#15`)).toBe(15);
  expect(parseTicketRef(`https://gitlab.com/${PATH}/-/issues/15`)).toBe(15);
  expect(parseTicketRef(`https://gitlab.com/${PATH}/-/work_items/15#note_1`)).toBe(15);
  expect(parseTicketRef("abc")).toBeNull();
});
