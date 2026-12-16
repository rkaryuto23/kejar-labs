---
name: kejar-pixels
description: Set up Kejar Pixels in a Next.js app, or build and review Kejar.id UI using its design rules, tokens, React components, and workflow patterns.
---

# Kejar Pixels

Use the Pixels checkout specified by the task or the app's repo instructions. Quick Start defaults to `../kejar-pixels` from the app root. For a guidance-only task without a checkout, start at [llms.txt](https://pixels.kejar.id/llms.txt) and follow its Markdown links.

- **Setup.** Inspect the app's dependencies and root layout first. Follow Quick Start in the Pixels checkout to pack and install missing dependencies. Use that checkout's rules for the version you install.
- **Build or review UI.** Read `site/kit/DESIGN.md` and follow `site/kit/AGENTS.md`. Use `site/docs/index.md` to find only the relevant guides. Use Components for control behavior and Patterns for whole workflows.
- **Implement.** Reuse the app's components and their actual props. Check the installed package exports before importing. Use the demo for composition and the Overview for approved rules. Flag Proposed decisions and gaps for the product team.
- **Verify.** Run the app's checks and try the requested flow. Cover keyboard focus, both themes, and a 390px viewport when relevant. Report the guides used, checks run, and unresolved design choices.
