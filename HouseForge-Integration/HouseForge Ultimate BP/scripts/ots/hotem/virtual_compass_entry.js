/**
 * Compass-to-virtual-menu entry adapter.
 *
 * This is the testable boundary for the future Bedrock item-use subscription.
 * The host event handler supplies the real player, used item, dimension and
 * the original TABLE_CONFIG entries. This module deliberately does not
 * subscribe to world events or register item components by itself.
 */
import { openVirtualMenuRuntime } from "./virtual_menu_runtime.js";

export const HOUSEFORGE_COMPASS_ID = "houseforge:houseforge_compass";

function requirePlayer(player) {
  if (!player || typeof player.id !== "string" || !player.id ||
      !player.location || !Number.isFinite(player.location.x) ||
      !Number.isFinite(player.location.y) || !Number.isFinite(player.location.z) ||
      !player.dimension || typeof player.dimension.id !== "string") {
    throw new TypeError("A live Bedrock player with location and dimension is required.");
  }
}

function directionFromRotation(rotation) {
  const yaw = Number(rotation?.y);
  if (!Number.isFinite(yaw)) return "south";
  const normalized = ((yaw % 360) + 360) % 360;
  const quadrant = Math.round(normalized / 90) % 4;
  return ["south", "west", "north", "east"][quadrant];
}

function forwardAnchor(player, distance = 3) {
  if (!Number.isFinite(distance) || distance < 1 || distance > 8) {
    throw new RangeError("Compass anchor distance must be between 1 and 8 blocks.");
  }
  const yaw = Number(player.getRotation?.().y ?? player.rotation?.y ?? 0);
  const radians = yaw * Math.PI / 180;
  // Bedrock yaw 0 faces +Z; positive yaw turns toward -X.
  const dx = -Math.sin(radians);
  const dz = Math.cos(radians);
  return {
    x: Math.floor(player.location.x + dx * distance),
    y: Math.floor(player.location.y),
    z: Math.floor(player.location.z + dz * distance),
  };
}

/**
 * Open the original Builder or Plot menu from the unified compass.
 *
 * @param {object} args
 * @param {object} args.player Real Bedrock Player from itemUse.
 * @param {object} args.itemStack Real used ItemStack.
 * @param {object} args.configs Original TABLE_CONFIG map keyed by block id.
 * @param {number} [args.anchorDistance=3]
 * @param {"builder"|"plot"} [args.mode] Explicit mode override from the player's Compass setting.
 * @param {number} [args.tick]
 * @param {function} [args.openRuntime=openVirtualMenuRuntime]
 * @returns {object|undefined} Runtime result, or undefined for unrelated items.
 */
export function openHouseForgeFromCompass({
  player,
  itemStack,
  configs,
  anchorDistance = 3,
  tick,
  mode: requestedMode,
  openRuntime = openVirtualMenuRuntime,
}) {
  if (itemStack?.typeId !== HOUSEFORGE_COMPASS_ID) return undefined;
  requirePlayer(player);
  if (!configs || typeof configs !== "object") {
    throw new TypeError("Original House Builder TABLE_CONFIG entries are required.");
  }
  if (typeof openRuntime !== "function") {
    throw new TypeError("openRuntime must be a function.");
  }

  const storedMode = itemStack.getDynamicProperty?.("houseforge:mode");
  const mode = requestedMode === "plot" || (requestedMode !== "builder" && storedMode === "plot")
    ? "plot"
    : "builder";
  const configKey = mode === "plot"
    ? "ots_hotem:plot_table"
    : "ots_hotem:builder_table";
  const config = configs[configKey];
  if (!config) throw new Error("Missing original menu configuration: " + configKey);

  const rotation = player.getRotation?.() ?? player.rotation ?? { y: 0 };
  return openRuntime({
    player,
    dimension: player.dimension,
    anchor: forwardAnchor(player, anchorDistance),
    mode,
    config,
    cardinalDirection: directionFromRotation(rotation),
    tick,
  });
}

export { directionFromRotation, forwardAnchor };
