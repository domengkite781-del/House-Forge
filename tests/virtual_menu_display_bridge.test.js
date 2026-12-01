import test from "node:test";
import assert from "node:assert/strict";
import { createBuildSession, updateBuildSession, getBuildSession, clearBuildSession } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";
import {
  initializeVirtualDisplay,
  readVirtualDisplayState,
  moveVirtualDisplayMenu,
  moveVirtualDisplaySelection,
  setVirtualDisplayCategory,
  applyVirtualJoystickMovement,
  applyVirtualAccept,
  applyVirtualBack,
} from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_menu_display_bridge.js";

const config = {
  blockId: "ots_hotem:builder_table",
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

test("plot structure grid retains the original four-column navigation", () => {
  const plotConfig = {
    ...config,
    blockId: "ots_hotem:plot_table",
    displayId: "ots_hotem:plot_table_display",
    menuOrder: ["secondhouse", "yard", "crop", "animal", "workshop", "plot_misc"],
    propertyLimit: { secondhouse: 30, yard: 27, crop: 53, animal: 25, workshop: 27, plot_misc: 6 },
    strProps: Object.fromEntries(["secondhouse", "yard", "crop", "animal", "workshop", "plot_misc"].map((key, i) => [key, "plot.str." + (i + 1)])),
    menuCols: 3,
  };
  const player = { id: "plot-bridge-player" };
  const entity = {
    id: "plot-display-1", typeId: plotConfig.displayId, props: new Map(),
    getProperty(key) { return this.props.get(key); },
    setProperty(key, value) { this.props.set(key, value); },
  };
  createBuildSession({ player, dimension: { id: "minecraft:overworld" }, location: { x: 0, y: 64, z: 0 }, mode: "plot", displayEntityId: entity.id });
  updateBuildSession(player, { phase: "browsing", category: "secondhouse" });
  initializeVirtualDisplay(entity, plotConfig);
  setVirtualDisplayCategory({ player, entity, config: plotConfig, category: "secondhouse" });
  const next = moveVirtualDisplaySelection({ player, entity, config: plotConfig, category: "secondhouse", x: 0, y: -1 });
  assert.equal(next, 4);
  assert.equal(entity.getProperty(plotConfig.strProps.secondhouse), 5);
  clearBuildSession(player);
});

test("joystick controller enters the selected category grid and updates session", () => {
  const { player, entity } = fixture();
  setVirtualDisplayCategory({ player, entity, config, category: "single" });
  const result = applyVirtualJoystickMovement({
    player, entity, config, movement: { x: -1, y: 0 },
    lastMovementState: { x: 0, y: 0 }, currentTick: 10, lastInputTime: 0, delay: 1, tick: 10,
  });
  assert.equal(result.shouldUpdate, true);
  assert.equal(entity.getProperty(config.strProps.single), 2);
  assert.equal(readVirtualDisplayState(player, entity, config).session.selectionIndex, 1);
  clearBuildSession(player);
});

test("joystick controller preserves confirm/cancel left-right toggle", () => {
  const { player, entity } = fixture();
  entity.setProperty(config.displayId + ".menu", "in_confirm");
  const result = applyVirtualJoystickMovement({
    player, entity, config, movement: { x: -1, y: 0 },
    lastMovementState: { x: 0, y: 0 }, currentTick: 12, lastInputTime: 0,
  });
  assert.equal(result.shouldUpdate, true);
  assert.equal(entity.getProperty(config.displayId + ".menu"), "in_cancel");
  clearBuildSession(player);
});

const testSlots = {
  single: { 1: "house_1" },
  mega: { 1: "mega_house_1" },
  environment: {},
  build_misc: {},
};

test("Accept enters a category and initializes its first legacy slot", () => {
  const { player, entity } = fixture();
  const result = applyVirtualAccept({ player, entity, config, structureSlots: testSlots, tick: 20 });
  assert.deepEqual(result, { action: "enter_category", category: "single" });
  assert.equal(entity.getProperty(config.displayId + ".menu"), "in_single");
  assert.equal(entity.getProperty(config.strProps.single), 1);
  clearBuildSession(player);
});

test("Builder mega selection preserves the original confirmation step", () => {
  const { player, entity } = fixture();
  entity.setProperty(config.displayId + ".menu", "mega");
  assert.equal(applyVirtualAccept({ player, entity, config, structureSlots: testSlots }).action, "enter_category");
  assert.equal(applyVirtualAccept({ player, entity, config, structureSlots: testSlots }).action, "confirm_mega");
  const confirmed = applyVirtualAccept({ player, entity, config, structureSlots: testSlots });
  assert.equal(confirmed.action, "confirm_structure");
  assert.equal(confirmed.selection.structureId, "mega_house_1");
  assert.equal(getBuildSession(player).phase, "previewing");
  assert.equal(getBuildSession(player).selectedStructure, "mega_house_1");
  clearBuildSession(player);
});

test("Back returns from category and confirmation screens without a table raycast", () => {
  const { player, entity } = fixture();
  setVirtualDisplayCategory({ player, entity, config, category: "single" });
  assert.deepEqual(applyVirtualBack({ player, entity, config }), { changed: true, menu: "single" });
  entity.setProperty(config.displayId + ".menu", "in_confirm");
  assert.deepEqual(applyVirtualBack({ player, entity, config }), { changed: true, menu: "in_mega" });
  clearBuildSession(player);
});

test("non-mega Builder categories return a selection action directly", () => {
  const { player, entity } = fixture();
  setVirtualDisplayCategory({ player, entity, config, category: "single" });
  const result = applyVirtualAccept({ player, entity, config, structureSlots: testSlots });
  assert.equal(result.action, "select_structure");
  assert.equal(result.selection.structureId, "house_1");
  assert.equal(getBuildSession(player).phase, "previewing");
  assert.equal(getBuildSession(player).selectedStructure, "house_1");
  clearBuildSession(player);
});

test("selected and completed menus expose build/cancel and done/remove actions", () => {
  const { player, entity } = fixture();
  entity.setProperty(config.displayId + ".menu", "build");
  const build = applyVirtualAccept({ player, entity, config, structureSlots: testSlots });
  assert.deepEqual(build, { action: "build_structure" });
  const moved = applyVirtualJoystickMovement({
    player, entity, config, movement: { x: -1, y: 0 },
    lastMovementState: { x: 0, y: 0 }, currentTick: 30, lastInputTime: 0,
  });
  assert.equal(moved.shouldUpdate, true);
  assert.equal(entity.getProperty(config.displayId + ".menu"), "cancel");
  assert.deepEqual(applyVirtualAccept({ player, entity, config, structureSlots: testSlots }),
    { action: "cancel_structure" });
  entity.setProperty(config.displayId + ".menu", "done");
  assert.deepEqual(applyVirtualAccept({ player, entity, config, structureSlots: testSlots }),
    { action: "complete_structure" });
  entity.setProperty(config.displayId + ".menu", "remove");
  assert.deepEqual(applyVirtualAccept({ player, entity, config, structureSlots: testSlots }),
    { action: "remove_structure" });
  clearBuildSession(player);
});
