import test from "node:test";
import assert from "node:assert/strict";
import { validatePlacementArea } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_placement_validator.js";

class FakeBlockVolume {
  constructor(from, to) { this.from = from; this.to = to; }
}

const geometry = {
  fromLocation: { x: 0, y: 64, z: 0 },
  toLocation: { x: 2, y: 66, z: 2 },
};
const tableBlockIds = ["ots_hotem:builder_table", "ots_hotem:plot_table"];
const highValueBlockTypes = ["minecraft:diamond_block"];

function dimension({ blocks = [], water = [], entities = [] } = {}) {
  const map = new Map(blocks.map(block => [block.location.x + "," + block.location.y + "," + block.location.z, block]));
  return {
    getBlocks(_volume, options) {
      const isWater = options.includeTypes.includes("minecraft:water");
      const locations = isWater ? water : blocks.map(block => block.location);
      return { getBlockLocationIterator() { return locations[Symbol.iterator](); } };
    },
    getBlock(location) { return map.get(location.x + "," + location.y + "," + location.z); },
    getEntities() { return entities; },
  };
}

function validate(overrides = {}) {
  return validatePlacementArea({
    dimension: dimension(),
    geometry,
    structureData: { single: true, meta: { size: [3, 2, 3] } },
    displayEntity: { hasTag: () => false },
    BlockVolumeType: FakeBlockVolume,
    tableBlockIds,
    highValueBlockTypes,
    ...overrides,
  });
}

test("accepts a clear placement area and returns real validation bounds", () => {
  const result = validate();
  assert.equal(result.ok, true);
  assert.equal(result.allBlockCount, 27);
  assert.deepEqual(result.blockVolume.from, geometry.fromLocation);
  assert.deepEqual(result.entityVolume, { x: 2, y: 2, z: 2 });
});

test("rejects high-value blocks unless the original ignore setting is enabled", () => {
  const d = dimension({ blocks: [{ typeId: "minecraft:diamond_block", location: { x: 1, y: 64, z: 1 } }] });
  assert.equal(validate({ dimension: d }).reason, "high_value_block");
  assert.equal(validate({ dimension: d, ignoreHighValueBlocks: true }).ok, true);
});

test("rejects nearby tables, preview blocks and bedrock", () => {
  for (const typeId of ["ots_hotem:builder_table", "ots_hotem:preview_block", "minecraft:bedrock"]) {
    const d = dimension({ blocks: [{ typeId, location: { x: 1, y: 64, z: 1 } }] });
    const result = validate({ dimension: d });
    assert.equal(result.ok, false);
    assert.ok(["table_in_build_area", "blocked_location"].includes(result.reason));
  }
});

test("preserves the original water threshold", () => {
  const water = Array.from({ length: 2 }, (_, i) => ({ x: i, y: 64, z: 0 }));
  assert.equal(validate({ dimension: dimension({ water }) }).ok, true);
  const tooMuch = Array.from({ length: 3 }, (_, i) => ({ x: i, y: 64, z: 0 }));
  assert.equal(validate({ dimension: dimension({ water: tooMuch }) }).reason, "too_much_water");
});

test("skips the physical table's own positions but not other tables", () => {
  const own = { x: 1, y: 64, z: 1 };
  const d = dimension({ blocks: [{ typeId: "ots_hotem:builder_table", location: own }] });
  assert.equal(validate({ dimension: d, ownPositions: [own] }).ok, true);
  assert.equal(validate({ dimension: d }).reason, "table_in_build_area");
});

test("preserves plot-table rule: unplaced plot menus skip block/water scan", () => {
  const d = dimension({
    blocks: [{ typeId: "minecraft:bedrock", location: { x: 1, y: 64, z: 1 } }],
    water: Array.from({ length: 10 }, (_, i) => ({ x: i, y: 64, z: 0 })),
  });
  const result = validate({
    dimension: d,
    structureData: { plot: true, meta: { size: [3, 2, 3] } },
    displayEntity: { hasTag: () => false },
  });
  assert.equal(result.ok, true);
});

test("rejects more than ten non-vanilla custom entities", () => {
  const entities = Array.from({ length: 11 }, () => ({}));
  const result = validate({ dimension: dimension({ entities }) });
  assert.equal(result.reason, "too_many_custom_entities");
  assert.equal(result.customEntityCount, 11);
});
