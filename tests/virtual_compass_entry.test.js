import test from "node:test";
import assert from "node:assert/strict";
import {
  HOUSEFORGE_COMPASS_ID,
  directionFromRotation,
  forwardAnchor,
  openHouseForgeFromCompass,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_compass_entry.js";

const builder = {
  displayId: "ots_hotem:builder_table_display",
  menuOrder: ["single", "mega", "environment", "build_misc"],
  propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
  strProps: { single: "s1", mega: "s2", environment: "s3", build_misc: "s4" },
  menuCols: 4,
};
const plot = {
  displayId: "ots_hotem:plot_table_display",
  menuOrder: ["secondhouse", "yard", "crop", "animal", "workshop", "plot_misc"],
  propertyLimit: { secondhouse: 30, yard: 27, crop: 53, animal: 25, workshop: 27, plot_misc: 6 },
  strProps: { secondhouse: "p1", yard: "p2", crop: "p3", animal: "p4", workshop: "p5", plot_misc: "p6" },
  menuCols: 3,
};

function player(yaw = 0) {
  return {
    id: "player-1",
    location: { x: 10.2, y: 64.8, z: -2.4 },
    dimension: { id: "minecraft:overworld" },
    getRotation: () => ({ x: 0, y: yaw }),
  };
}

test("ignores all non-compass item uses", () => {
  assert.equal(openHouseForgeFromCompass({
    player: player(), itemStack: { typeId: "minecraft:stick" }, configs: {},
  }), undefined);
});

test("opens builder menu three blocks ahead using original builder config", () => {
  let captured;
  const p = player(0);
  const result = openHouseForgeFromCompass({
    player: p,
    itemStack: { typeId: HOUSEFORGE_COMPASS_ID },
    configs: { "ots_hotem:builder_table": builder },
    tick: 42,
    openRuntime(args) { captured = args; return "opened"; },
  });
  assert.equal(result, "opened");
  assert.equal(captured.mode, "builder");
  assert.equal(captured.config, builder);
  assert.deepEqual(captured.anchor, { x: 10, y: 64, z: 0 });
  assert.equal(captured.cardinalDirection, "south");
  assert.equal(captured.tick, 42);
});

test("selects plot menu through compass dynamic property", () => {
  let captured;
  openHouseForgeFromCompass({
    player: player(90),
    itemStack: {
      typeId: HOUSEFORGE_COMPASS_ID,
      getDynamicProperty: key => key === "houseforge:mode" ? "plot" : undefined,
    },
    configs: { "ots_hotem:plot_table": plot },
    openRuntime(args) { captured = args; return true; },
  });
  assert.equal(captured.mode, "plot");
  assert.equal(captured.config, plot);
  assert.equal(captured.cardinalDirection, "west");
  assert.deepEqual(captured.anchor, { x: 7, y: 64, z: -3 });
});

test("maps cardinal directions consistently across yaw quadrants", () => {
  assert.deepEqual([0, 90, 180, 270, -90].map(y => directionFromRotation({ y })),
    ["south", "west", "north", "east", "east"]);
});

test("rejects invalid anchor distances and missing menu configuration", () => {
  assert.throws(() => forwardAnchor(player(), 0), /between 1 and 8/);
  assert.throws(() => openHouseForgeFromCompass({
    player: player(), itemStack: { typeId: HOUSEFORGE_COMPASS_ID }, configs: {},
  }), /Missing original menu configuration/);
});

test("explicit player Compass mode overrides item-stack metadata", () => {
  let captured;
  openHouseForgeFromCompass({
    player: player(),
    itemStack: { typeId: HOUSEFORGE_COMPASS_ID },
    configs: { "ots_hotem:plot_table": plot },
    mode: "plot",
    openRuntime(args) { captured = args; return true; },
  });
  assert.equal(captured.mode, "plot");
  assert.equal(captured.config, plot);
});
