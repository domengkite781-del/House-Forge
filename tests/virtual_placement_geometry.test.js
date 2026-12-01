import test from "node:test";
import assert from "node:assert/strict";
import { resolveVirtualPlacementGeometry, rotateStructurePoint } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_placement_geometry.js";

test("rotates marker and swaps X/Z dimensions for quarter-turn placement", () => {
  const geometry = resolveVirtualPlacementGeometry({
    anchor: { x: 100.8, y: 64.9, z: -20.2 },
    structureData: { single: true, meta: { size: [10, 5, 8], marker: [2, 1, 3] } },
    rotation: 90,
    cardinalDirection: "north",
  });
  assert.deepEqual(geometry.location, { x: 100, y: 64, z: -21 });
  assert.deepEqual(geometry.rotatedSize, { x: 8, y: 5, z: 10 });
  assert.deepEqual(geometry.fullFromLocation, { x: 97, y: 63, z: -28 });
  assert.deepEqual(geometry.fullToLocation, { x: 105, y: 68, z: -18 });
  assert.deepEqual(geometry.fromLocation, { x: 98, y: 63, z: -27 });
  assert.deepEqual(geometry.toLocation, { x: 103, y: 68, z: -20 });
});

test("uses the original plot center offset and direction rotation", () => {
  const geometry = resolveVirtualPlacementGeometry({
    anchor: { x: 10, y: 70, z: 20 },
    structureData: { plot: true, meta: { size: [6, 4, 8] } },
    rotation: 90,
    cardinalDirection: "east",
  });
  assert.deepEqual(geometry.goldOrigin, { x: 6.5, y: 69, z: 20.5 });
  assert.deepEqual(geometry.fromLocation, { x: 10, y: 70, z: 20 });
  assert.deepEqual(geometry.toLocation, { x: 17, y: 74, z: 25 });
});

test("uses the original mega lot envelope around its directional gold origin", () => {
  const geometry = resolveVirtualPlacementGeometry({
    anchor: { x: 100, y: 64, z: 200 },
    structureData: { mega: true, meta: { size: [12, 6, 10] } },
    rotation: 0,
    cardinalDirection: "west",
    megaLotHalf: 50,
  });
  assert.deepEqual(geometry.goldOrigin, { x: 105.5, y: 63, z: 200.5 });
  assert.deepEqual(geometry.fromLocation, { x: 55.5, y: 63, z: 150.5 });
  assert.deepEqual(geometry.toLocation, { x: 155.5, y: 69, z: 250.5 });
});

test("rotation and metadata validation fails closed", () => {
  assert.deepEqual(rotateStructurePoint(1, 2, 180, 5, 7), { x: 3, y: 0, z: 4 });
  assert.throws(() => resolveVirtualPlacementGeometry({
    anchor: { x: 0, y: 0, z: 0 },
    structureData: { meta: { size: [1, 2] } },
    rotation: 0, cardinalDirection: "north",
  }), /three positive integers/);
  assert.throws(() => resolveVirtualPlacementGeometry({
    anchor: { x: 0, y: 0, z: 0 },
    structureData: { mega: true, meta: { size: [1, 2, 3] } },
    rotation: 0, cardinalDirection: "north",
  }), /megaLotHalf/);
});
