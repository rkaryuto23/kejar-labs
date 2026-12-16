import type { StatusLabelProps } from "@kejar-pixels/react";
import type { Stage } from "../data/types";

// Stage tones follow Pixels' Status Label rules: neutral for "not yet", info for underway or waiting
// on someone, success for done. The words are the status values as written until CONTEXT.md names
// the stages (issue 24).
const TONES: Record<Stage, NonNullable<StatusLabelProps["tone"]>> = {
  draft: "neutral",
  "in-review": "info",
  approved: "success",
  staging: "info",
  internal: "info",
  public: "success",
};

export function stageTone(stage: Stage): NonNullable<StatusLabelProps["tone"]> {
  return TONES[stage];
}
