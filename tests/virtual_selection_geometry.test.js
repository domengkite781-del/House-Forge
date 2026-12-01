import test from "node:test";
import assert from "node:assert/strict";
import { resolveVirtualSelectionGeometry } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_selection_geometry.js";

const rotatePoint = (x, z, rotation) => {
  switch (rotation) {
    case 0: return { x, z };
    case 90: return { x: z, z: 10 - 1 - x };
    case 180: return { x: 10 - 1 - x, z: 8 - 1 - z };
    case 270: return { x: 8 - 1 - z, z: x };
    default: throw new Error("unsupported");
  }
};
const base = {
  anchor: { x: 10, y: 64, z: -5 },
  structureData: { meta: { size: [10, 6, 8] } },
  config: { hasConnect: false },
  rotation: 0,
  blockDirection: "north",
  rotatePoint,
};

test("resolves unmarked structure bounds and original north-facing plot origin", () => {
  const g = resolveVirtualSelectionGeometry(base);
  assert.deepEqual(g.fullFromLocation, { x: 10, y: 64, z: -5 });
  assert.deepEqual(g.fullToLocation, { x: 20, y: 70, z: 3 });
  assert.deepEqual(g.fromLocation, { x: 10, y: 64, z: -5 });
  assert.deepEqual(g.toLocation, { x: 19, y: 70, z: 2 });
  assert.deepEqual(g.goldOrigin, { x: 10.5, y: 63, z: -0.5 });
  assert.deepEqual(g.ownPositions, [{ x: 10, y: 64, z: -5 }]);
});

test("swaps rotated dimensions at 90 and 270 degrees", () => {
  for (const rotation of [90, 270]) {
    const g = resolveVirtualSelectionGeometry({ ...base, rotation });
    assert.deepEqual(g.rotatedSize, [8, 6, 10]);
    assert.deepEqual(g.fullToLocation, { x: 18, y: 70, z: 5 });
  }
});

test("uses rotated marker offsets and single-house one-block buffer", () => {
  const g = resolveVirtualSelectionGeometry({
    ...base,
    structureData: { single: true, meta: { size: [10, 6, 8], marker: [2, 1, 3] } },
    rotation: 90,
  });
  assert.deepEqual(g.fullFromLocation, { x: 7, y: 63, z: -12 });
  assert.deepEqual(g.fromLocation, { x: 8, y: 63, z: -11 });
  assert.deepEqual(g.toLocation, { x: 13, y: 69, z: -4 });
});

test("uses original direction offsets for plot and mega origin", () => {
  const expected = {
    north: { x: 10.5, y: 63, z: -0.5 },
    south: { x: 10.5, y: 63, z: -4.5 },
    east: { x: 6.5, y: 63, z: -4.5 },
    west: { x: 14.5, y: 63, z: -4.5 },
  };
  for (const [blockDirection, goldOrigin] of Object.entries(expected)) {
    const g = resolveVirtualSelectionGeometry({
      ...base, blockDirection,
      structureData: { plot: true, mega: true, meta: { size: [10, 6, 8] } },
    });
    assert.deepEqual(g.goldOrigin, goldOrigin);
    assert.deepEqual(g.fromLocation, { x: goldOrigin.x - 50, y: 63, z: goldOrigin.z - 50 });
    assert.deepEqual(g.toLocation, { x: goldOrigin.x + 50, y: 69, z: goldOrigin.z + 50 });
  }
});

test("includes connected table positions in own-position exclusion list", () => {
  const g = resolveVirtualSelectionGeometry({
    ...base, config: { hasConnect: true }, blockDirection: "east",
  });
  assert.deepEqual(g.ownPositions, [
    { x: 10, y: 64, z: -5 },
    { x: 10, y: 64, z: -4 },
    { x: 10, y: 64, z: -6 },
  ]);
});

test("rejects invalid geometry inputs", () => {
  assert.throws(() => resolveVirtualSelectionGeometry({ ...base, rotation: 45 }), /rotation/);
  assert.throws(() => resolveVirtualSelectionGeometry({ ...base, blockDirection: "up" }), /direction/);
  assert.throws(() => resolveVirtualSelectionGeometry({ ...base, anchor: { x: 0, y: NaN, z: 0 } }), /finite/);
  assert.throws(() => resolveVirtualSelectionGeometry({ ...base, rotatePoint: null }), /rotatePoint/);
  assert.throws(() => resolveVirtualSelectionGeometry({
    ...base, structureData: { meta: { size: [0, 2, 3] } },
  }), /dimensions/);
});
