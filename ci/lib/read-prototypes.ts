// Finds the prototypes in the working tree for prototype-check.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { FileReport } from "./check-specs";
import { checkPrototype } from "./prototype";

const SPECS_DIR = "content/specs";

export async function runPrototypeCheck(root: string): Promise<{ reports: FileReport[]; checked: number }> {
  const specsDir = join(root, SPECS_DIR);
  if (!existsSync(specsDir)) return { reports: [], checked: 0 };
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
    const problems = await checkPrototype(readFileSync(join(root, file), "utf8"));
    if (problems.length) reports.push({ file, problems });
  }
  return { reports, checked };
}
