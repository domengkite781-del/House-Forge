import test from "node:test";
import assert from "node:assert/strict";
import {
  createBuildSession,
  clearAllBuildSessions,
  getBuildSession,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";
import {
  setVirtualMenuCategory,
  moveVirtualMenuSelection,
  setVirtualMenuSelection,
  beginVirtualPreview,
  confirmVirtualSelection,
  startVirtualBuild,
  completeVirtualBuild,
  cancelVirtualBuild,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_session_controller.js";

const dimension = { id: "minecraft:overworld" };
function openSession(playerId = "player-a") {
  clearAllBuildSessions();
  return createBuildSession({
    player: { id: playerId },
    dimension,
    location: { x: 10, y: 64, z: 10 },
    mode: "builder",
    cardinalDirection: "north",
    tick: 1,
  });
}

test("virtual category and cursor use zero-based session indices", () => {
  openSession();
  const category = setVirtualMenuCategory("player-a", "single", 45, 2);
  assert.equal(category.phase, "browsing");
  assert.equal(category.category, "single");
  assert.equal(category.selectionIndex, 0);

  const moved = moveVirtualMenuSelection("player-a", {
    itemCount: 45, columns: 4, x: 1, y: 0, tick: 3,
  });
  assert.equal(moved.selectionIndex, 1);

  const set = setVirtualMenuSelection("player-a", 44, 45, 4);
  assert.equal(set.selectionIndex, 44);
  assert.throws(() => setVirtualMenuSelection("player-a", 45, 45), RangeError);
});

test("virtual preview must be confirmed before build begins", () => {
  openSession();
  setVirtualMenuCategory("player-a", "single", 45, 2);
  assert.throws(() => startVirtualBuild("player-a"), /confirmed structure/);

  const preview = beginVirtualPreview("player-a", {
    structureId: "small_house_01",
    placementOrigin: { x: 15, y: 64, z: 15 },
    placementRotation: 90,
    tick: 3,
  });
  assert.equal(preview.phase, "previewing");
  assert.equal(preview.selectedStructure, "small_house_01");

  const selected = confirmVirtualSelection("player-a", 4);
  assert.equal(selected.phase, "selected");
  const building = startVirtualBuild("player-a", 5);
  assert.equal(building.phase, "building");

  const completed = completeVirtualBuild("player-a");
  assert.equal(completed.phase, "completed");
  assert.equal(getBuildSession("player-a"), undefined);
});

test("virtual cancellation closes sessions without claiming world cleanup", () => {
  openSession();
  setVirtualMenuCategory("player-a", "yard", 27, 2);
  const cancelled = cancelVirtualBuild("player-a");
  assert.equal(cancelled.phase, "cancelled");
  assert.equal(getBuildSession("player-a"), undefined);
});

test("virtual controller rejects invalid phase and category operations", () => {
  openSession();
  assert.throws(() => moveVirtualMenuSelection("player-a", { itemCount: 10, x: 1 }), /browsing/);
  assert.throws(() => setVirtualMenuCategory("player-a", "", 10), /category/);
  assert.throws(() => setVirtualMenuCategory("player-a", "single", 0), /itemCount/);
});
