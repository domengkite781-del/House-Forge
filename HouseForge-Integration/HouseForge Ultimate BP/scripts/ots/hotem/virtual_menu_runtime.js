/**
 * Table-free entry runtime for the original House Builder display UI.
 *
 * Spawns the existing display entity at a virtual player anchor, creates an
 * isolated per-player session, and returns a typed context for the original
 * menu handlers. No physical Block object is created or emulated.
 *
 * World interaction is injected through the real Bedrock Dimension API so
 * this module remains unit-testable without a Minecraft runtime.
 */

import {
  createBuildSession,
  getBuildSession,
  updateBuildSession,
  closeBuildSession,
} from "./virtual_session_store.js";
import { createVirtualMenuContext } from "./virtual_menu_context.js";
import { initializeVirtualDisplay } from "./virtual_menu_display_bridge.js";

function requireFunction(value, label) {
  if (typeof value !== "function") throw new TypeError(label + " must be a function.");
}

function validateConfig(config) {
  if (!config || typeof config.displayId !== "string" ||
      !Array.isArray(config.menuOrder) || !config.menuOrder.length ||
      !config.strProps || typeof config.strProps !== "object" ||
      !config.propertyLimit || typeof config.propertyLimit !== "object") {
    throw new TypeError("A complete House Builder menu configuration is required.");
  }
  if (config.menuOrder.some(category => typeof category !== "string" || !category)) {
    throw new TypeError("Menu categories must be non-empty strings.");
  }
  for (const category of config.menuOrder) {
    if (!Number.isInteger(config.propertyLimit[category]) ||
        config.propertyLimit[category] < 1 ||
        typeof config.strProps[category] !== "string") {
      throw new TypeError("Menu category configuration is incomplete: " + category);
    }
  }
}

function directionOrDefault(direction) {
  return ["north", "south", "east", "west"].includes(direction) ? direction : "north";
}

/**
 * @param {object} options
 * @param {object} options.player Real Bedrock Player.
 * @param {object} options.dimension Real Bedrock Dimension.
 * @param {object} options.anchor World position where the display should live.
 * @param {"builder"|"plot"} options.mode Selects the original menu family.
 * @param {object} options.config Existing TABLE_CONFIG entry.
 * @param {number} [options.tick] system.currentTick.
 * @param {string} [options.cardinalDirection] Direction used by existing placement logic.
 * @param {function} [options.onDisplaySpawned] Optional initializer for the real display entity.
 * @returns {{session: object, context: object, displayEntity: object}}
 */
export function openVirtualMenuRuntime({
  player,
  dimension,
  anchor,
  mode = "builder",
  config,
  tick,
  cardinalDirection = "north",
  onDisplaySpawned,
}) {
  validateConfig(config);
  if (!player || typeof player.id !== "string" || !player.id) {
    throw new TypeError("A valid Bedrock player is required.");
  }
  if (!dimension || typeof dimension.id !== "string" || !dimension.id) {
    throw new TypeError("A valid Bedrock dimension is required.");
  }
  requireFunction(dimension.spawnEntity?.bind(dimension), "dimension.spawnEntity");
  if (!anchor || ![anchor.x, anchor.y, anchor.z].every(Number.isFinite)) {
    throw new TypeError("A finite virtual anchor coordinate is required.");
  }
  if (mode !== "builder" && mode !== "plot") {
    throw new TypeError('mode must be "builder" or "plot".');
  }
  if (onDisplaySpawned !== undefined) requireFunction(onDisplaySpawned, "onDisplaySpawned");

  const existing = getBuildSession(player);
  if (existing) {
    throw new Error("An active HouseForge session already exists for this player.");
  }

  const spawnLocation = {
    x: Math.floor(anchor.x) + 0.5,
    y: Math.floor(anchor.y),
    z: Math.floor(anchor.z) + 0.5,
  };
  let displayEntity;
  let mascotEntity;
  let sessionCreated = false;

  try {
    displayEntity = dimension.spawnEntity(config.displayId, spawnLocation);
    if (!displayEntity || typeof displayEntity.id !== "string" ||
        displayEntity.typeId !== config.displayId ||
        typeof displayEntity.setProperty !== "function" ||
        typeof displayEntity.addTag !== "function" ||
        typeof displayEntity.remove !== "function") {
      throw new Error("The display entity could not be spawned with the expected runtime API.");
    }

    // Original display entities despawn outside their matching table unless
    // explicitly marked as a HouseForge virtual-session display.
    displayEntity.addTag("houseforge:virtual");
    if (mode === "plot") displayEntity.addTag("ots_hotem:player_placed");
    const initialMenu = initializeVirtualDisplay(displayEntity, config);
    const facingRotation = { north: 180, east: -90, south: 0, west: 90 }[directionOrDefault(cardinalDirection)] ?? 0;
    const mascotType = mode === "plot" ? "ots_hotem:allay" : "ots_hotem:chicken";
    const mascotEvent = mode === "plot" ? "ots_hotem:allay_table" : "ots_hotem:chicken_table";
    mascotEntity = dimension.spawnEntity(mascotType, {
      x: spawnLocation.x,
      y: spawnLocation.y + (mode === "plot" ? 0.999 : 0.85),
      z: spawnLocation.z,
    }, { initialRotation: facingRotation, spawnEvent: mascotEvent });
    mascotEntity.nameTag = "[ Select Structure ]";
    mascotEntity.addTag("houseforge:virtual_mascot");
    displayEntity.setDynamicProperty("houseforge:mascot_id", mascotEntity.id);

    if (onDisplaySpawned) onDisplaySpawned(displayEntity, config);

    const session = createBuildSession({
      player,
      dimension,
      location: spawnLocation,
      mode,
      displayEntityId: displayEntity.id,
      cardinalDirection: directionOrDefault(cardinalDirection),
      tick,
    });
    sessionCreated = true;

    const boundSession = updateBuildSession(player, {
      phase: "browsing",
      category: initialMenu,
      selectionIndex: 0,
      displayEntityId: displayEntity.id,
    }, tick);

    const context = createVirtualMenuContext({
      player,
      session: boundSession,
      config,
      displayEntity,
      mascotEntity,
    });

    return Object.freeze({
      session: boundSession,
      context,
      displayEntity,
      mascotEntity,
    });
  } catch (error) {
    if (sessionCreated) closeBuildSession(player, "cancelled");
    if (mascotEntity?.isValid) {
      try { mascotEntity.remove(); } catch { /* preserve original error */ }
    }
    if (displayEntity?.isValid) {
      try { displayEntity.remove(); } catch { /* preserve original error */ }
    }
    throw error;
  }
}

/**
 * Ends the camera/input interaction while retaining the display entity and
 * build session. The original selection/build/cancel/done handlers still
 * depend on this entity after the menu closes, so it must not be removed here.
 */
export function endVirtualMenuInteraction(player, displayEntity) {
  if (!player || typeof player.id !== "string" || !player.id) {
    throw new TypeError("A valid player is required.");
  }
  const session = getBuildSession(player);
  if (!session) return false;
  if (!displayEntity || displayEntity.id !== session.displayEntityId) {
    throw new Error("Display entity does not belong to this player's active session.");
  }
  displayEntity.setProperty(displayEntity.typeId + ".interact", false);
  return true;
}

/**
 * Final teardown for a caller that has already completed all world cleanup.
 * Keep this separate from endVirtualMenuInteraction so preview/build handlers
 * can continue using the original display entity until their work is done.
 */
export function finalizeVirtualMenuRuntime(player, displayEntity, outcome = "cancelled") {
  if (!player || typeof player.id !== "string" || !player.id) {
    throw new TypeError("A valid player is required.");
  }
  const session = getBuildSession(player);
  if (!session) return undefined;
  if (!displayEntity || displayEntity.id !== session.displayEntityId) {
    throw new Error("Display entity does not belong to this player's active session.");
  }
  if (outcome !== "cancelled" && outcome !== "completed") {
    throw new TypeError('outcome must be "cancelled" or "completed".');
  }
  const closed = closeBuildSession(player, outcome);
  if (displayEntity.isValid) displayEntity.remove();
  return closed;
}

/**
 * Re-open an existing virtual session after a preview/selection step.
 * This deliberately reuses the original display entity and never spawns a
 * second UI entity or resets the selected/build lifecycle.
 */
export function resumeVirtualMenuRuntime({ player, config }) {
  validateConfig(config);
  if (!player || typeof player.id !== "string" || !player.dimension?.id) {
    throw new TypeError("A valid Bedrock player is required.");
  }
  const session = getBuildSession(player);
  if (!session) return undefined;
  if (session.mode !== (config.blockId === "ots_hotem:plot_table" ? "plot" : "builder")) {
    throw new Error("The active HouseForge session belongs to the other Compass mode.");
  }
  if (typeof player.dimension.getEntities !== "function") {
    throw new TypeError("The active dimension must support entity lookup.");
  }
  const matches = player.dimension.getEntities({
    location: session.anchor,
    maxDistance: 2,
    type: config.displayId,
  });
  const displayEntity = matches.find(entity =>
    entity?.isValid && entity.id === session.displayEntityId &&
    entity.typeId === config.displayId
  );
  if (!displayEntity) {
    throw new Error("The active HouseForge display entity could not be found.");
  }
  const mascotType = session.mode === "plot" ? "ots_hotem:allay" : "ots_hotem:chicken";
  let mascotEntity = player.dimension.getEntities({
    location: session.anchor, maxDistance: 2, type: mascotType,
  }).find(entity => entity?.isValid &&
    entity.id === displayEntity.getDynamicProperty?.("houseforge:mascot_id") &&
    entity.hasTag?.("houseforge:virtual_mascot"));
  if (!mascotEntity) {
    const facingRotation = { north: 180, east: -90, south: 0, west: 90 }[session.cardinalDirection] ?? 0;
    mascotEntity = player.dimension.spawnEntity(mascotType, {
      x: session.anchor.x + 0.5,
      y: session.anchor.y + (session.mode === "plot" ? 0.999 : 0.85),
      z: session.anchor.z + 0.5,
    }, {
      initialRotation: facingRotation,
      spawnEvent: session.mode === "plot" ? "ots_hotem:allay_table" : "ots_hotem:chicken_table",
    });
    mascotEntity.nameTag = "[ Select Structure ]";
    mascotEntity.addTag("houseforge:virtual_mascot");
    displayEntity.setDynamicProperty("houseforge:mascot_id", mascotEntity.id);
  }
  const context = createVirtualMenuContext({
    player,
    session,
    config,
    displayEntity,
    mascotEntity,
  });
  return Object.freeze({ session, context, displayEntity, mascotEntity, resumed: true });
}
