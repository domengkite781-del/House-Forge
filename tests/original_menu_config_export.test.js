import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../houseforge/v0.4.0/HouseForge_BP/scripts/ots/hotem/ots_placer.js", import.meta.url),
  "utf8",
);

function extractConfig(id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(
    '"' + escaped + '"\\s*:\\s*\\{([\\s\\S]*?)\\n  \\},',
  ));
  assert.ok(match, "Original TABLE_CONFIG must retain " + id);
  return match[1];
}

test("original TABLE_CONFIG is exported for the virtual runtime", () => {
  assert.match(source, /export const TABLE_CONFIG\\s*=\\s*\\{/);
});

test("Builder config retains original display, four-column layout and 140 structures", () => {
  const builder = extractConfig("ots_hotem:builder_table");
  assert.match(builder, /displayId:\\s*"ots_hotem:builder_table_display"/);
  assert.match(builder, /menuCols:\\s*4/);
  assert.match(builder, /single:\\s*45/);
  assert.match(builder, /mega:\\s*27/);
  assert.match(builder, /environment:\\s*20/);
  assert.match(builder, /build_misc:\\s*48/);
});

test("Plot config retains original display, three-column layout and 168 structures", () => {
  const plot = extractConfig("ots_hotem:plot_table");
  assert.match(plot, /displayId:\\s*"ots_hotem:plot_table_display"/);
  assert.match(plot, /menuCols:\\s*3/);
  assert.match(plot, /secondhouse:\\s*30/);
  assert.match(plot, /yard:\\s*27/);
  assert.match(plot, /crop:\\s*53/);
  assert.match(plot, /animal:\\s*25/);
  assert.match(plot, /workshop:\\s*27/);
  assert.match(plot, /plot_misc:\\s*6/);
});
