// The "Affected issues" section an amendment MR's description must have (design §4.1, issue 08).
// Pure: takes the description text and the project's path.
//
// Accepted forms:
//
//   Affected issues: none
//   Affected issues: #12, #15
//
//   ## Affected issues
//   - #12
//   - idsdeveloper/kejar/kejar-lab#15
//   - https://gitlab.com/idsdeveloper/kejar/kejar-lab/-/issues/18

export const AFFECTED_ISSUES_EXAMPLE = [
  "## Affected issues",
  "- #12",
  "- #15",
  "",
  "or, when no issues exist yet for this spec:",
  "",
  "Affected issues: none",
].join("\n");

export type AffectedIssues =
  | { kind: "none" }
  | { kind: "issues"; iids: number[] }
  | { kind: "problem"; problem: string };

const HEADING = /^\s{0,3}(?:#{1,6}\s+)?(?:\*\*|__)?affected issues(?:\*\*|__)?\s*:?(?:\*\*|__)?\s*(.*)$/i;
const NEXT_HEADING = /^\s{0,3}#{1,6}\s/;

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

/**
 * @param projectPath the kejar-lab project's full path, e.g. "idsdeveloper/kejar/kejar-lab"
 */
export function parseAffectedIssues(description: string, projectPath: string): AffectedIssues {
  const lines = (description ?? "").replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => HEADING.test(line));
  if (start < 0) {
    return { kind: "problem", problem: "the MR description has no Affected issues section" };
  }

  const inline = (lines[start].match(HEADING)?.[1] ?? "").trim();
  let body = inline;
  if (!inline) {
    const rest = lines.slice(start + 1);
    const end = rest.findIndex((line) => NEXT_HEADING.test(line));
    body = (end < 0 ? rest : rest.slice(0, end)).join("\n");
  }
  // Ignore HTML comments, e.g. a template's instructions.
  body = body.replace(/<!--[\s\S]*?-->/g, "").trim();

  const path = escape(projectPath);
  const refs = [
    new RegExp(`(?:^|[\\s(\\[,])#(\\d+)\\b`, "g"), // #12
    new RegExp(`(?:^|[\\s(\\[,])${path}#(\\d+)\\b`, "gi"), // group/project#12
    new RegExp(`https?://[^\\s/]+/${path}/-/issues/(\\d+)\\b`, "gi"), // URL
  ];
  const iids = new Set<number>();
  for (const pattern of refs) for (const match of body.matchAll(pattern)) iids.add(Number(match[1]));

  // References that look like issues of another project, or merge requests.
  const foreign = [...body.matchAll(/(?:^|[\s(\[,])([\w.-]+(?:\/[\w.-]+)+)#(\d+)\b/g)]
    .filter((match) => match[1].toLowerCase() !== projectPath.toLowerCase())
    .map((match) => `${match[1]}#${match[2]}`);
  const foreignUrls = [...body.matchAll(/https?:\/\/[^\s/]+\/(\S+?)\/-\/(issues|merge_requests)\/(\d+)/g)]
    .filter((match) => match[2] !== "issues" || match[1].toLowerCase() !== projectPath.toLowerCase())
    .map((match) => match[0]);
  const mergeRequests = [...body.matchAll(/(?:^|[\s(\[,])((?:[\w.-]+\/)*[\w.-]*!\d+)\b/g)].map((match) => match[1]);
  const wrong = [...foreign, ...foreignUrls, ...mergeRequests];
  if (wrong.length > 0) {
    return {
      kind: "problem",
      problem: `Affected issues must be issues in ${projectPath}; these aren't: ${wrong.join(", ")}`,
    };
  }

  if (iids.size > 0) return { kind: "issues", iids: [...iids].sort((a, b) => a - b) };
  if (/^[-*\s]*none\.?\s*$/i.test(body)) return { kind: "none" };
  return {
    kind: "problem",
    problem: 'the Affected issues section lists no issues; list them, or write "Affected issues: none"',
  };
}
