import { describe, expect, test } from "bun:test";
import { parsePin, plan } from "./pixels-plan";

const PIN = "e87e938a81b35bd2fa79b127fc2dd72af671df01";
const OLD = "152e863ab5f767559f16be160010f3f1c971ac09";

describe("parsePin", () => {
  test("reads the hash, ignoring comments and blank lines", () => {
    expect(parsePin(`# Pixels commit\n\n${PIN}\n`)).toBe(PIN);
  });

  test("rejects a short hash, a branch name or an empty file", () => {
    for (const text of ["e87e938", "main", "", "# only a comment\n"]) {
      expect(() => parsePin(text)).toThrow("40-character");
    }
  });
});

describe("plan", () => {
  test("nothing to do when the tarballs were packed from the pin", () => {
    expect(plan({ pin: PIN, vendored: PIN, tarballsPresent: true, checkoutCommit: null })).toEqual({
      upToDate: true,
      steps: [],
    });
  });

  test("first run clones, then builds and packs", () => {
    expect(plan({ pin: PIN, vendored: null, tarballsPresent: false, checkoutCommit: null }).steps).toEqual([
      "clone", "fetch", "checkout", "install", "build", "pack", "copy",
    ]);
  });

  test("a bumped pin reuses the cached checkout", () => {
    expect(plan({ pin: PIN, vendored: OLD, tarballsPresent: true, checkoutCommit: OLD }).steps).toEqual([
      "fetch", "checkout", "install", "build", "pack", "copy",
    ]);
  });

  test("deleted tarballs are packed again from a checkout already at the pin", () => {
    expect(plan({ pin: PIN, vendored: PIN, tarballsPresent: false, checkoutCommit: PIN }).steps).toEqual([
      "install", "build", "pack", "copy",
    ]);
  });
});
