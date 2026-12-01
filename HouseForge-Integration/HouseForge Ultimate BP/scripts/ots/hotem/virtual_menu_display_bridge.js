/**
 * Synchronizes the original animated display entity with a virtual player
 * session. This keeps the original entity property contract while removing
 * the need to read category/selection state from a physical table block.
 */
import { getBuildSession, updateBuildSession } from "./virtual_session_store.js";
import { resolveMenuMovement, resolveGridMovement, toLegacyStructureSlot, toSessionSelectionIndex } from "./virtual_menu_navigation.js";

function assertEntity(entity, config) {
  if (!entity || typeof entity.id !== "string" ||
      entity.typeId !== config?.displayId ||
      typeof entity.getProperty !== "function" ||
      typeof entity.setProperty !== "function") {
    throw new TypeError("A live original House Builder display entity is required.");
  }
}

function assertSession(player, entity) {
  const session = getBuildSession(player);
  if (!session) throw new Error("No active virtual HouseForge session.");
  if (session.displayEntityId !== entity.id) {
    throw new Error("Display entity does not belong to this player's session.");
  }
  return session;
}

export function initializeVirtualDisplay(entity, config) {
  assertEntity(entity, config);
  const initialCategory = config.menuOrder[0];
  entity.setProperty(config.displayId + ".interact", true);
  entity.setProperty(config.displayId + ".menu", initialCategory);
  for (const category of config.menuOrder) {
    entity.setProperty(config.strProps[category], 0);
  }
  return initialCategory;
}

export function readVirtualDisplayState(player, entity, config) {
  assertEntity(entity, config);
  const session = assertSession(player, entity);
  const menu = entity.getProperty(config.displayId + ".menu");
  const category = typeof menu === "string" && menu.startsWith("in_")
    ? menu.slice(3)
    : menu;
  const selectionByCategory = {};
  for (const key of config.menuOrder) {
    const legacySlot = entity.getProperty(config.strProps[key]) || 0;
    selectionByCategory[key] = legacySlot > 0
      ? toSessionSelectionIndex(legacySlot, config.propertyLimit[key])
      : 0;
  }
  return Object.freeze({
    session,
    menu,
    category,
    selectionByCategory: Object.freeze(selectionByCategory),
  });
}

export function moveVirtualDisplayMenu({ player, entity, config, x, y, tick }) {
  assertEntity(entity, config);
  const session = assertSession(player, entity);
  const current = entity.getProperty(config.displayId + ".menu");
  if (!config.menuOrder.includes(current)) return current;
  const index = config.menuOrder.indexOf(current);
  const next = resolveMenuMovement({
    index, itemCount: config.menuOrder.length,
    columns: config.menuCols || config.menuOrder.length, x, y,
  });
  const category = config.menuOrder[next];
  if (category !== current) {
    entity.setProperty(config.displayId + ".menu", category);
    updateBuildSession(player, { category, selectionIndex: 0 }, tick);
  }
  return category;
}

export function moveVirtualDisplaySelection({ player, entity, config, category, x, y, tick }) {
  assertEntity(entity, config);
  const session = assertSession(player, entity);
  if (!config.menuOrder.includes(category)) throw new RangeError("Unknown menu category.");
  const legacySlot = entity.getProperty(config.strProps[category]) || 1;
  const currentIndex = legacySlot > 0
    ? toSessionSelectionIndex(legacySlot, config.propertyLimit[category])
    : 0;
  const nextIndex = resolveGridMovement({
    index: currentIndex,
    itemCount: config.propertyLimit[category],
    columns: config.menuCols || 4,
    x, y,
  });
  const nextSlot = toLegacyStructureSlot(nextIndex, config.propertyLimit[category]);
  entity.setProperty(config.strProps[category], nextSlot);
  updateBuildSession(player, {
    category,
    selectionIndex: nextIndex,
  }, tick);
  return nextIndex;
}

export function setVirtualDisplayCategory({ player, entity, config, category, tick }) {
  assertEntity(entity, config);
  assertSession(player, entity);
  if (!config.menuOrder.includes(category)) throw new RangeError("Unknown menu category.");
  entity.setProperty(config.displayId + ".menu", "in_" + category);
  for (const key of config.menuOrder) entity.setProperty(config.strProps[key], 0);
  entity.setProperty(config.strProps[category], 1);
  updateBuildSession(player, { category, selectionIndex: 0 }, tick);
  return category;
}
