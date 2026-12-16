// Decides what `bun run pixels` has to do to get the Pixels tarballs for the pinned commit (ADR 0003).
// Pure, so the decision can be tested without git or the network.

export const PIXELS_REPO = "https://gitlab.com/idsdeveloper/kejar/pixels.git";

/** The tarballs `app/package.json` depends on, as `bun pm pack` names them. */
export const TARBALLS = ["kejar-pixels-tokens-0.1.0.tgz", "kejar-pixels-react-0.1.0.tgz"] as const;

export interface PixelsState {
  pin: string; // the commit in app/pixels.version
  vendored: string | null; // the commit app/vendor/ was packed from (app/vendor/pixels.commit), or null
  tarballsPresent: boolean; // every file in TARBALLS is in app/vendor/
  checkoutCommit: string | null; // HEAD of the cached checkout, or null when there is none
}

export type PixelsStep = "clone" | "fetch" | "checkout" | "install" | "build" | "pack" | "copy";

export interface PixelsPlan {
  upToDate: boolean;
  steps: PixelsStep[];
}

const PIN = /^[0-9a-f]{40}$/;

/** Reads app/pixels.version. Throws a readable error when it isn't one full commit hash. */
export function parsePin(text: string): string {
  const pin = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))[0];
  if (!pin || !PIN.test(pin)) {
    throw new Error("app/pixels.version must hold one full 40-character Pixels commit hash");
  }
  return pin;
}

export function plan(state: PixelsState): PixelsPlan {
  if (state.vendored === state.pin && state.tarballsPresent) return { upToDate: true, steps: [] };
  const steps: PixelsStep[] = [];
  if (state.checkoutCommit === null) steps.push("clone");
  if (state.checkoutCommit !== state.pin) steps.push("fetch", "checkout");
  steps.push("install", "build", "pack", "copy");
  return { upToDate: false, steps };
}
