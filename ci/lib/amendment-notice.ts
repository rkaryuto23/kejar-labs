// The comment posted on each Affected issue after an amendment MR merges (issue 09).
// Pure. The hidden marker makes the job safe to re-run: an issue that already has a comment
// with the marker for this MR is skipped.

export interface AmendedSpec {
  number: string;
  title: string | null;
  changes: string[]; // repo-relative paths
}

export interface MergedAmendment {
  iid: number;
  title: string;
  webUrl: string;
}

export function noticeMarker(mrIid: number): string {
  return `<!-- kejar-lab:amendment-notice mr=${mrIid} -->`;
}

export function hasNotice(noteBodies: string[], mrIid: number): boolean {
  const marker = noticeMarker(mrIid);
  return noteBodies.some((body) => body.includes(marker));
}

function specLine(spec: AmendedSpec): string {
  const name = spec.title ? `**${spec.number}: ${spec.title}**` : `**${spec.number}**`;
  return `- ${name}, changed: ${spec.changes.map((c) => `\`${c}\``).join(", ")}`;
}

export function noticeBody(mr: MergedAmendment, specs: AmendedSpec[]): string {
  const subject = specs.length === 1 ? "A spec this issue depends on was amended" : "Specs this issue depends on were amended";
  return [
    `**${subject}.** [!${mr.iid} ${mr.title}](${mr.webUrl}) was merged into \`main\` and lists this issue as affected.`,
    "",
    ...(specs.length > 0 ? specs.map(specLine) : ["- (the changed spec couldn't be worked out; see the MR)"]),
    "",
    "Check whether this issue's acceptance criteria or work in progress need to change.",
    "",
    noticeMarker(mr.iid),
  ].join("\n");
}
