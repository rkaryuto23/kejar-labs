import { checkTransitions } from "./check-transitions";
import { validateSpec } from "./frontmatter";
import { readAtRef, readWorkingTree, type SpecFile } from "./specs";

export interface FileReport {
  file: string; // repo-relative, forward slashes
  problems: string[];
}

/** Schema check for every spec folder. Returns only the files with problems. */
export function checkSchemas(specs: SpecFile[]): FileReport[] {
  const reports: FileReport[] = [];
  for (const spec of specs) {
    if (spec.markdown === null) {
      reports.push({ file: spec.file, problems: ["every spec folder needs a prd.md, and this one has none"] });
      continue;
    }
    const result = validateSpec(spec.folder, spec.markdown);
    if (!result.ok) reports.push({ file: spec.file, problems: result.problems });
  }
  return reports;
}

/** Schema check of the working tree under `root`. */
export function checkSpecs(root: string): FileReport[] {
  return checkSchemas(readWorkingTree(root));
}

/** Merges reports for the same file, keeping files in path order. */
export function mergeReports(...groups: FileReport[][]): FileReport[] {
  const merged = new Map<string, string[]>();
  for (const report of groups.flat()) {
    merged.set(report.file, [...(merged.get(report.file) ?? []), ...report.problems]);
  }
  return [...merged.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([file, problems]) => ({ file, problems }));
}

/**
 * The full frontmatter-check: schema of every spec, plus status moves compared with `baseRef`
 * when one is given.
 */
export function runFrontmatterCheck(root: string, baseRef: string | null): FileReport[] {
  const head = readWorkingTree(root);
  const schema = checkSchemas(head);
  if (baseRef === null) return schema;
  return mergeReports(schema, checkTransitions(readAtRef(root, baseRef), head));
}

export function formatReports(reports: FileReport[]): string {
  return reports
    .map((report) => [`✗ ${report.file}`, ...report.problems.map((problem) => `    - ${problem}`)].join("\n"))
    .join("\n\n");
}
