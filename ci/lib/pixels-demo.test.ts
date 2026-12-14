import { describe, expect, test } from "bun:test";
import { demoItems, extractDemo, similarItems } from "./pixels-demo";

// Shaped like the live site: one <template> per item, guide text and demo kept apart.
const SITE = `
<template id="page-button"><h1>Button</h1><p>Guide text.</p></template>
<template id="page-button-demo">
  <div class="demo-stage" id="dm-b"><button class="demo-reset" type="button" data-reset="dm-b">Reset example</button><button class="kp-btn" type="button" data-style="primary">Simpan</button></div>
</template>
<template id="page-empty-page-demo">
  <a class="kp-card-link" href="examples/empty-page.html?v=guru">Guru</a>
  <a class="kp-card-link" href="examples/empty-page.html?v=kurikulum">Kurikulum</a>
</template>
<template id="page-table-states-demo"><table class="kp-table"></table></template>
`;

describe("pixels demos", () => {
  test("lists the items that have a demo", () => {
    expect(demoItems(SITE)).toEqual(["button", "empty-page", "table-states"]);
  });

  test("extracts an item's demo without the docs' reset buttons", () => {
    expect(extractDemo(SITE, "button")).toEqual({
      item: "button",
      html: '<div class="demo-stage" id="dm-b"><button class="kp-btn" type="button" data-style="primary">Simpan</button></div>',
      examplePages: [],
    });
  });

  test("lists linked full example pages once each, as absolute URLs", () => {
    expect(extractDemo(SITE, "empty-page")?.examplePages).toEqual(["https://pixels.kejar.id/examples/empty-page.html"]);
  });

  test("an unknown item gives null and suggestions", () => {
    expect(extractDemo(SITE, "tables")).toBeNull();
    expect(similarItems(SITE, "empty-state")).toEqual(["empty-page", "table-states"]);
  });
});
