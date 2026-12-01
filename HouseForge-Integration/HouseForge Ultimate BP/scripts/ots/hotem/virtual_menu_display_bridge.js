/**
 * Synchronizes the original animated display entity with a virtual player
 * session. This keeps the original entity property contract while removing
 * the need to read category/selection state from a physical table block.
 */
import { getBuildSession, updateBuildSession } from "./virtual_session_store.js";
import { resolveVirtualSelectedStructure } from "./virtual_selection_resolver.js";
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
    columns: 4,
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

/**
 * Apply one edge-triggered joystick update using the original input thresholds,
 * axis convention, and per-category grid dimensions. The caller owns the
 * interval/tick clock; this function owns only menu/entity/session state.
 */
export function applyVirtualJoystickMovement({
  player, entity, config, movement, lastMovementState = { x: 0, y: 0 },
  currentTick, lastInputTime = 0, delay = 1, tick = currentTick,
}) {
  assertEntity(entity, config);
  assertSession(player, entity);
  if (!movement || !Number.isFinite(movement.x) || !Number.isFinite(movement.y)) {
    throw new TypeError("A finite Bedrock movement vector is required.");
  }
  if (![currentTick, lastInputTime, delay].every(Number.isFinite) || delay < 0) {
    throw new TypeError("Joystick timing values must be finite and delay non-negative.");
  }
  const threshold = 0.5;
  const x = Math.abs(movement.x) >= threshold ? (movement.x > 0 ? -1 : 1) : 0;
  const y = Math.abs(movement.y) >= threshold ? (movement.y > 0 ? 1 : -1) : 0;
  const changed = x !== lastMovementState.x || y !== lastMovementState.y;
  if (!changed || currentTick - lastInputTime < delay) {
    return Object.freeze({ shouldUpdate: false, movement: { x, y } });
  }

  const menu = entity.getProperty(config.displayId + ".menu");
  if (config.menuOrder.includes(menu)) {
    moveVirtualDisplayMenu({ player, entity, config, x, y, tick });
  } else if (typeof menu === "string" && menu.startsWith("in_") &&
      menu !== "in_confirm" && menu !== "in_cancel") {
    const category = menu.slice(3);
    moveVirtualDisplaySelection({ player, entity, config, category, x, y, tick });
  } else if ((menu === "build" || menu === "cancel" || menu === "done" || menu === "remove") && x !== 0 && y === 0) {
    const pairs = { build: "cancel", cancel: "build", done: "remove", remove: "done" };
    entity.setProperty(config.displayId + ".menu", pairs[menu]);
  } else if (config.blockId === "ots_hotem:builder_table" &&
      (menu === "in_confirm" || menu === "in_cancel") && x !== 0 && y === 0) {
    const next = menu === "in_confirm" ? "in_cancel" : "in_confirm";
    entity.setProperty(config.displayId + ".menu", next);
  }

  return Object.freeze({ shouldUpdate: true, movement: { x, y } });
}

/** Reproduce the original category-enter / mega-confirm / select decision. */
export function applyVirtualAccept({ player, entity, config, structureSlots, tick }) {
  assertEntity(entity, config);
  const session = assertSession(player, entity);
  const menu = entity.getProperty(config.displayId + ".menu");

  if (menu === "done" && session.phase === "building") {
    return Object.freeze({ action: "build_in_progress" });
  }
  if (menu === "build") return Object.freeze({ action: "build_structure" });
  if (menu === "cancel") return Object.freeze({ action: "cancel_structure" });
  if (menu === "done") return Object.freeze({ action: "complete_structure" });
  if (menu === "remove") return Object.freeze({ action: "remove_structure" });

  if (config.menuOrder.includes(menu)) {
    for (const category of config.menuOrder) entity.setProperty(config.strProps[category], 0);
    entity.setProperty(config.strProps[menu], 1);
    entity.setProperty(config.displayId + ".menu", "in_" + menu);
    updateBuildSession(player, { category: menu, selectionIndex: 0 }, tick);
    return Object.freeze({ action: "enter_category", category: menu });
  }

  if (menu === "in_cancel") {
    entity.setProperty(config.displayId + ".menu", "in_mega");
    updateBuildSession(player, { category: "mega" }, tick);
    return Object.freeze({ action: "back_to_mega", category: "mega" });
  }

  if (menu === "in_confirm") {
    const selection = resolveVirtualSelectedStructure({ player, entity, config, structureSlots });
    if (selection.ok) updateBuildSession(player, {
      phase: "previewing", category: selection.category,
      selectionIndex: selection.selectionIndex, selectedStructure: selection.structureId,
    }, tick);
    return Object.freeze({ action: selection.ok ? "confirm_structure" : "invalid_selection", selection });
  }

  if (typeof menu === "string" && menu.startsWith("in_")) {
    const category = menu.slice(3);
    if (!config.menuOrder.includes(category)) {
      return Object.freeze({ action: "invalid_menu" });
    }
    if (config.blockId === "ots_hotem:builder_table" && category === "mega") {
      entity.setProperty(config.displayId + ".menu", "in_confirm");
      return Object.freeze({ action: "confirm_mega" });
    }
    const selection = resolveVirtualSelectedStructure({ player, entity, config, structureSlots });
    if (selection.ok) updateBuildSession(player, {
      phase: "previewing", category: selection.category,
      selectionIndex: selection.selectionIndex, selectedStructure: selection.structureId,
    }, tick);
    return Object.freeze({ action: selection.ok ? "select_structure" : "invalid_selection", selection });
  }
  return Object.freeze({ action: "no_action" });
}

/** Reproduce the original Back behavior without raycasting for a table block. */
export function applyVirtualBack({ player, entity, config, tick }) {
  assertEntity(entity, config);
  assertSession(player, entity);
  const menu = entity.getProperty(config.displayId + ".menu");
  if (typeof menu !== "string" || !menu.startsWith("in_")) {
    return Object.freeze({ changed: false, menu });
  }
  if (config.blockId === "ots_hotem:builder_table" &&
      (menu === "in_confirm" || menu === "in_cancel")) {
    entity.setProperty(config.displayId + ".menu", "in_mega");
    updateBuildSession(player, { category: "mega" }, tick);
    return Object.freeze({ changed: true, menu: "in_mega" });
  }
  const category = menu.slice(3);
  if (!config.menuOrder.includes(category)) {
    return Object.freeze({ changed: false, menu });
  }
  entity.setProperty(config.displayId + ".menu", category);
  updateBuildSession(player, { category }, tick);
  return Object.freeze({ changed: true, menu: category });
}
