import test from "node:test";
import assert from "node:assert/strict";
import { createBuildSession, updateBuildSession, clearBuildSession } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";
import {
  initializeVirtualDisplay,
  readVirtualDisplayState,
  moveVirtualDisplayMenu,
  moveVirtualDisplaySelection,
  setVirtualDisplayCategory,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_display_bridge.js";

const config = {
  displayId: "ots_hotem:builder_table_display",
  menuOrder: ["single", "mega", "environment", "build_misc"],
  propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
  strProps: {
    single: "str.1", mega: "str.2", environment: "str.3", build_misc: "str.4",
  },
  menuCols: 4,
};

function fixture() {
  const player = { id: "bridge-player" };
  const dimension = { id: "minecraft:overworld" };
  const entity = {
    id: "display-bridge-1",
    typeId: config.displayId,
    props: new Map(),
    getProperty(key) { return this.props.get(key); },
    setProperty(key, value) { this.props.set(key, value); },
  };
  createBuildSession({
    player, dimension, location: { x: 0, y: 64, z: 0 },
    mode: "builder", displayEntityId: entity.id,
  });
  updateBuildSession(player, { phase: "browsing", category: "single" });
  initializeVirtualDisplay(entity, config);
  return { player, entity };
}

test("initializes original entity properties without a Block dependency", () => {
  const { player, entity } = fixture();
  assert.equal(entity.getProperty(config.displayId + ".interact"), true);
  assert.equal(entity.getProperty(config.displayId + ".menu"), "single");
  assert.equal(readVirtualDisplayState(player, entity, config).category, "single");
  clearBuildSession(player);
});

test("category navigation updates entity and player session together", () => {
  const { player, entity } = fixture();
  assert.equal(moveVirtualDisplayMenu({ player, entity, config, x: 1, y: 0, tick: 5 }), "mega");
  assert.equal(entity.getProperty(config.displayId + ".menu"), "mega");
  assert.equal(readVirtualDisplayState(player, entity, config).session.category, "mega");
  clearBuildSession(player);
});

test("structure grid movement keeps legacy one-based display slot synchronized", () => {
  const { player, entity } = fixture();
  const index = moveVirtualDisplaySelection({
    player, entity, config, category: "single", x: 1, y: 0, tick: 6,
  });
  assert.equal(index, 1);
  assert.equal(entity.getProperty(config.strProps.single), 2);
  assert.equal(readVirtualDisplayState(player, entity, config).selectionByCategory.single, 1);
  clearBuildSession(player);
});

test("selecting a category resets its slot and writes the legacy in_category menu", () => {
  const { player, entity } = fixture();
  setVirtualDisplayCategory({ player, entity, config, category: "mega", tick: 7 });
  assert.equal(entity.getProperty(config.displayId + ".menu"), "in_mega");
  assert.equal(entity.getProperty(config.strProps.mega), 1);
  assert.equal(entity.getProperty(config.strProps.single), 0);
  assert.equal(readVirtualDisplayState(player, entity, config).session.category, "mega");
  clearBuildSession(player);
});

test("rejects a display entity owned by another player session", () => {
  const { player, entity } = fixture();
  assert.throws(() => readVirtualDisplayState({ id: "other-player" }, entity, config), /No active virtual/);
  clearBuildSession(player);
});
