# 0002 — The approved prototype is its HTML, not screenshots

- Status: accepted (2026-12-14), revisit after the pilot retro
- Deciders: product lead, tech team

## Context

A prototype is one HTML page that links Pixels' live stylesheet (`https://pixels.kejar.id/styles.css`). Pixels publishes no versioned paths, so an approved prototype's *look* changes whenever Pixels does. The design planned a CI job, `prototype-screenshots`, to capture every state at approval and commit the images to `prototype/approved/` as the record of what was approved.

What the record is for: developers and the AI skills (`/to-eng`, `/to-tickets`, `/implement`) build the UI from it, and reviewers check later work against it.

## Decision

- The record of the approved UI is **the prototype's HTML as it stood when the spec was approved**. Git keeps it, and amendment-check already stops it changing without the product lead.
- No screenshots, no `prototype/approved/`, no `prototype-screenshots` job.
- `prototype-check` also checks **class names**: every class a prototype uses must be a Pixels class (defined in its current stylesheet, or used in its own demo markup, since some documented classes such as `kp-table-nothing` carry no rule of their own) or be styled by the page's own `<style>`. An unknown class fails a prototype still in progress, and only warns once the spec is approved (a Pixels change mustn't block every unrelated MR). A warning on an approved prototype means it needs an amendment.
- The skills read a prototype the same way, as set out in `.claude/skills/prototype/READING.md`: one `<section data-state>` per screen state, the copy verbatim, Pixels classes as the components to use, the prototype controls ignored.

## Why

- Markup says exactly what to build: each state, its Indonesian copy, which Pixels components, how screens link. A picture has to be interpreted, by people and AI alike.
- The drift screenshots guard against is mostly the drift we want: code is built with today's Pixels, so a picture of last month's styling would mislead.
- The real risk of drift, a class Pixels renamed or removed, is caught by the class check, and surfaces as a warning instead of a silently wrong picture.
- Less machinery: no browser in CI, no bot committing images, no binary files in git, nothing that counts as an amendment by accident.

## Consequences

- "What did it look like on approval day?" can't be answered exactly: the approved HTML renders with today's Pixels. Accepted for an internal tool. If it ever matters, Pixels' git history plus the approval commit can rebuild it.
- `prototype-check` reads Pixels' stylesheet and demo page over the network. If it can't, class names aren't checked and the job says so, rather than failing.
- If Pixels later publishes `/v{N}/` paths, prototypes can pin a version and the look stops drifting too (design §13).

## Alternatives considered

- **Screenshots at approval (the original plan):** a faithful picture, but a weaker instruction than the HTML, misleading once Pixels moves on, and the heaviest to run.
- **Vendoring a copy of Pixels' stylesheet into each approved prototype:** freezes the look, but the prototype then shows components that no longer match what developers build with.
