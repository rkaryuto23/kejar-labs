// Finds the prototypes in the working tree for prototype-check.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FileReport } from "./check-specs";
import type { PixelsClasses } from "./pixels-classes";
import { checkPrototype, unknownClasses } from "./prototype";
import { atLeast, specInfo } from "./spec-info";

const SPECS_DIR = "content/specs";

export interface PrototypeCheckResult {
  reports: FileReport[];
  /** Unknown classes in approved prototypes: Pixels moved on after approval. Reported, not failed. */
  warnings: FileReport[];
  checked: number;
}

/**
 * Checks every prototype. With Pixels' class list, also its class names (issue 19): an unknown
 * class fails a prototype still in progress, and only warns once the spec is approved, since
 * Pixels changing under an approved prototype mustn't block every unrelated MR.
 */
export async function runPrototypeCheck(root: string, pixels: PixelsClasses | null = null): Promise<PrototypeCheckResult> {
  const specsDir = join(root, SPECS_DIR);
  const warnings: FileReport[] = [];
  if (!existsSync(specsDir)) return { reports: [], warnings, checked: 0 };
  const reports: FileReport[] = [];
  let checked = 0;
  const folders = readdirSync(specsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  for (const folder of folders) {
    const prototypeDir = join(specsDir, folder, "prototype");
    if (!existsSync(prototypeDir)) continue;
    const file = `${SPECS_DIR}/${folder}/prototype/index.html`;
    if (!existsSync(join(root, file))) {
      reports.push({ file, problems: ["prototype/ has no index.html: the site and the reviewers open that file."] });
      continue;
    }
    checked++;
    const html = readFileSync(join(root, file), "utf8");
    const problems = await checkPrototype(html);
    if (pixels?.ok) {
      const unknown = await unknownClasses(html, pixels.classes);
      if (unknown.length) {
        const lookup = specInfo(root, folder.slice(0, 3));
        const approved = lookup.ok && atLeast(lookup.spec.status, "approved");
        const names = unknown.map((c) => `"${c}"`).join(", ");
        if (approved) {
          warnings.push({ file, problems: [`uses ${names}, which Pixels no longer defines. Pixels changed after approval: amend the prototype (product lead) so it names real classes again.`] });
        } else {
          problems.push(`uses ${names}, which neither Pixels' stylesheet nor the page's own <style> defines. Copy the markup from Pixels (bun ci/pixels-demo.ts <item>) rather than guessing class names.`);
        }
      }
    }
    if (problems.length) reports.push({ file, problems });
  }
  return { reports, warnings, checked };
}
