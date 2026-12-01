/**
 * Resolves the original House Builder entity selection without a physical
 * table. The slot map is supplied by the original STRUCT_SLOTS registry.
 * This module does not preview, place, charge, refund, or mutate the world.
 */
import { getBuildSession } from "./virtual_session_store.js";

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
