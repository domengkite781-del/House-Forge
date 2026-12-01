import test from "node:test";
import assert from "node:assert/strict";
import { createBuildSession, updateBuildSession, clearBuildSession } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_session_store.js";
import { resolveVirtualSelectedStructure } from "../HouseForge-Integration/HouseForge Ultimate BP/scripts/ots/hotem/virtual_selection_resolver.js";

const config = {
  displayId: "ots_hotem:builder_table_display",
  menuOrder: ["single", "mega", "environment", "build_misc"],
  propertyLimit: { single: 45, mega: 27, environment: 20, build_misc: 48 },
  strProps: { single: "slot.single", mega: "slot.mega", environment: "slot.env", build_misc: "slot.misc" },
};
const slots = { single: { 1: "house_1", 45: "house_45" }, mega: { 1: "mega_house_1" } };

function fixture() {
  const player = { id: "selection-player" };
  const entity = {
    id: "selection-display", typeId: config.displayId, props: new Map(),
    getProperty(key) { return this.props.get(key); },
    setProperty(key, value) { this.props.set(key, value); },
  };
  createBuildSession({
    player, dimension: { id: "minecraft:overworld" },
    location: { x: 0, y: 64, z: 0 }, displayEntityId: entity.id,
  });
  updateBuildSession(player, { phase: "browsing", category: "single" });
  return { player, entity };
}

test("resolves a structure from the active in_category menu and legacy slot", () => {
  const { player, entity } = fixture();
  entity.setProperty(config.displayId + ".menu", "in_single");
  entity.setProperty(config.strProps.single, 45);
  assert.deepEqual(resolveVirtualSelectedStructure({ player, entity, config, structureSlots: slots }), {
    ok: true, category: "single", slot: 45, selectionIndex: 44,
    structureId: "house_45", mode: "builder",
  });
  clearBuildSession(player);
});

test("resolves selected category from stored slots after menu exits", () => {
  const { player, entity } = fixture();
  entity.setProperty(config.displayId + ".menu", "build");
  entity.setProperty(config.strProps.mega, 1);
  assert.equal(resolveVirtualSelectedStructure({ player, entity, config, structureSlots: slots }).structureId, "mega_house_1");
  clearBuildSession(player);
});

test("returns explicit invalid-selection reasons instead of guessing", () => {
  const { player, entity } = fixture();
  assert.equal(resolveVirtualSelectedStructure({ player, entity, config, structureSlots: slots }).reason, "category_not_selected");
  entity.setProperty(config.displayId + ".menu", "in_single");
  entity.setProperty(config.strProps.single, 46);
  assert.equal(resolveVirtualSelectedStructure({ player, entity, config, structureSlots: slots }).reason, "slot_out_of_range");
  entity.setProperty(config.strProps.single, 2);
  assert.equal(resolveVirtualSelectedStructure({ player, entity, config, structureSlots: slots }).reason, "structure_missing");
  clearBuildSession(player);
});

test("rejects a display entity owned by another player's session", () => {
  const { player, entity } = fixture();
  assert.throws(() => resolveVirtualSelectedStructure({
    player: { id: "different-player" }, entity, config, structureSlots: slots,
  }), /No active virtual/);
  clearBuildSession(player);
});
