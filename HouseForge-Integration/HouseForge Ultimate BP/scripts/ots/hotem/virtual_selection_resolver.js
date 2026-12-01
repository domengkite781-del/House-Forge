/**
 * Resolves the original House Builder entity selection without a physical
 * table. The slot map is supplied by the original STRUCT_SLOTS registry.
 * This module does not preview, place, charge, refund, or mutate the world.
 */
import { getBuildSession } from "./virtual_session_store.js";
import { resolveVirtualPlacementGeometry } from "./virtual_placement_geometry.js";

export function resolveVirtualSelectedStructure({ player, entity, config, structureSlots }) {
  if (!player || typeof player.id !== "string" || !player.id) {
    throw new TypeError("A valid player is required.");
  }
  if (!entity || typeof entity.id !== "string" ||
      entity.typeId !== config?.displayId ||
      typeof entity.getProperty !== "function") {
    throw new TypeError("A live original House Builder display entity is required.");
  }
  const session = getBuildSession(player);
  if (!session) throw new Error("No active virtual HouseForge session.");
  if (session.displayEntityId !== entity.id) {
    throw new Error("Display entity does not belong to this player's session.");
  }
  if (!Array.isArray(config.menuOrder) || !config.strProps ||
      !config.propertyLimit || !structureSlots || typeof structureSlots !== "object") {
    throw new TypeError("Original menu configuration and structure slot registry are required.");
  }

  const menu = entity.getProperty(config.displayId + ".menu");
  let category;
  if (typeof menu === "string" && menu.startsWith("in_") &&
      menu !== "in_confirm" && menu !== "in_cancel") {
    category = menu.slice(3);
  } else {
    category = config.menuOrder.find(key => {
      const value = entity.getProperty(config.strProps[key]);
      return Number.isInteger(value) && value > 0;
    });
  }

  if (!category || !config.menuOrder.includes(category)) {
    return Object.freeze({ ok: false, reason: "category_not_selected" });
  }
  const slot = entity.getProperty(config.strProps[category]);
  if (!Number.isInteger(slot) || slot < 1 || slot > config.propertyLimit[category]) {
    return Object.freeze({ ok: false, reason: "slot_out_of_range", category, slot });
  }
  const structureId = structureSlots[category]?.[slot];
  if (typeof structureId !== "string" || !structureId) {
    return Object.freeze({ ok: false, reason: "structure_missing", category, slot });
  }
  return Object.freeze({
    ok: true,
    category,
    slot,
    selectionIndex: slot - 1,
    structureId,
    mode: session.mode,
  });
}

/**
 * Resolve a complete, side-effect-free plan for the selected structure.
 * This is the hand-off data needed by the world-mutating preview handler.
 */
export function resolveVirtualPlacementPlan({
  player, entity, config, structureSlots, structures, megaLotHalf,
}) {
  const selection = resolveVirtualSelectedStructure({ player, entity, config, structureSlots });
  if (!selection.ok) return selection;
  const structureData = structures?.[selection.structureId];
  if (!structureData?.meta?.size) {
    return Object.freeze({
      ok: false,
      reason: "structure_metadata_missing",
      category: selection.category,
      slot: selection.slot,
      structureId: selection.structureId,
    });
  }
  const session = getBuildSession(player);
  const rotations = { north: 180, east: 90, south: 0, west: 270 };
  const cardinalDirection = session.cardinalDirection;
  const rotation = rotations[cardinalDirection];
  if (rotation === undefined) {
    throw new Error("Virtual session has an invalid cardinal direction.");
  }
  const geometry = resolveVirtualPlacementGeometry({
    anchor: session.anchor,
    structureData,
    rotation,
    cardinalDirection,
    megaLotHalf,
  });
  return Object.freeze({
    ...selection,
    structureData,
    geometry,
  });
}
