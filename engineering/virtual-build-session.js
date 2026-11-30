/**
 * HouseForge Ultimate — virtual build-session foundation
 *
 * This module deliberately does not pretend to be a Minecraft Block.
 * It stores the durable per-player context that the House Builder migration
 * must use instead of reading a physical Builder/Plot Table.
 *
 * Integration status: foundation only. Existing ots_placer handlers still
 * require migration before this can replace physical tables.
 */

const sessions = new Map();

const DEFAULT_STATE = Object.freeze({
  phase: "menu",
  selectedCategory: null,
  selectedSlot: 0,
  selectedStructure: null,
  buildEntityId: null,
  displayEntityId: null,
  plotOrigin: null,
  facing: "north",
  tableKind: "builder",
  startedAt: 0,
});

function copyLocation(location) {
  if (!location || !Number.isFinite(location.x) ||
      !Number.isFinite(location.y) || !Number.isFinite(location.z)) {
    throw new TypeError("A valid world location is required for a build session.");
  }
  return { x: location.x, y: location.y, z: location.z };
}

function cloneState(state) {
  return {
    ...state,
    anchor: state.anchor ? { ...state.anchor } : null,
    plotOrigin: state.plotOrigin ? { ...state.plotOrigin } : null,
  };
}

/**
 * Start or replace a player's virtual build session.
 * anchor is a coordinate/context record, not a placed world block.
 */
export function beginVirtualBuildSession(player, options = {}) {
  if (!player?.id) throw new TypeError("A valid player is required.");
  const anchor = copyLocation(options.anchor ?? player.location);
  const tableKind = options.tableKind === "plot" ? "plot" : "builder";

  const state = {
    ...DEFAULT_STATE,
    playerId: player.id,
    dimensionId: player.dimension?.id ?? "minecraft:overworld",
    anchor,
    plotOrigin: options.plotOrigin ? copyLocation(options.plotOrigin) : anchor,
    facing: options.facing ?? "north",
    tableKind,
    startedAt: Date.now(),
  };

  sessions.set(player.id, state);
  return cloneState(state);
}

export function getVirtualBuildSession(playerOrId) {
  const id = typeof playerOrId === "string" ? playerOrId : playerOrId?.id;
  const state = id ? sessions.get(id) : undefined;
  return state ? cloneState(state) : undefined;
}

/** Update only session data; never mutate Minecraft world blocks here. */
export function updateVirtualBuildSession(playerOrId, patch = {}) {
  const id = typeof playerOrId === "string" ? playerOrId : playerOrId?.id;
  const current = id ? sessions.get(id) : undefined;
  if (!current) return undefined;

  const next = { ...current, ...patch };
  if (patch.anchor) next.anchor = copyLocation(patch.anchor);
  if (patch.plotOrigin) next.plotOrigin = copyLocation(patch.plotOrigin);
  if (next.playerId !== current.playerId) {
    throw new Error("A virtual session cannot change owners.");
  }

  sessions.set(id, next);
  return cloneState(next);
}

/** Resolve the world position formerly supplied by block.center(). */
export function getVirtualAnchorCenter(playerOrId, yOffset = 0) {
  const session = getVirtualBuildSession(playerOrId);
  if (!session) return undefined;
  return {
    x: session.anchor.x + 0.5,
    y: session.anchor.y + 0.5 + yOffset,
    z: session.anchor.z + 0.5,
  };
}

export function endVirtualBuildSession(playerOrId) {
  const id = typeof playerOrId === "string" ? playerOrId : playerOrId?.id;
  if (!id) return false;
  return sessions.delete(id);
}

/** Remove stale sessions after player leave/reload cleanup. */
export function clearVirtualBuildSessions() {
  sessions.clear();
}
