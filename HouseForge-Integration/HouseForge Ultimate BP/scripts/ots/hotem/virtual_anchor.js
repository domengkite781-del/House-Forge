/**
 * HouseForge virtual anchor foundation.
 *
 * Provides a block-shaped context for the original House Builder handlers without
 * placing or replacing any world block. This module deliberately does not spawn
 * entities or open the UI; callers own those lifecycle steps.
 *
 * IMPORTANT: the original handlers must be migrated to use this context before
 * physical Builder/Plot Tables can be removed from the pack.
 */

const sessions = new Map();

const STATE_KEYS = [
  "ots_hotem:builder_table.state",
  "ots_hotem:plot_table.state",
  "ots_hotem:builder_table.connect",
  "minecraft:cardinal_direction",
  "ots_hotem:builder_table.size_x",
  "ots_hotem:builder_table.size_z",
  "ots_hotem:plot_table.size_x",
  "ots_hotem:plot_table.size_z",
];

function copyLocation(location) {
  return {
    x: Math.floor(location.x),
    y: Math.floor(location.y),
    z: Math.floor(location.z),
  };
}

function centerOf(location) {
  return {
    x: location.x + 0.5,
    y: location.y + 0.5,
    z: location.z + 0.5,
  };
}

/**
 * Creates a non-world-mutating block facade for a menu/build session.
 * The supplied displayEntity should be the existing Builder/Plot display entity.
 */
export function createVirtualAnchor({
  player,
  dimension,
  location,
  blockId = "ots_hotem:builder_table",
  displayEntity,
  cardinalDirection = "north",
}) {
  if (!player || !dimension || !location || !displayEntity) {
    throw new Error("Virtual anchor requires player, dimension, location and displayEntity.");
  }

  const key = player.id;
  const states = Object.create(null);
  const configStateKey = blockId === "ots_hotem:plot_table"
    ? "ots_hotem:plot_table.state"
    : "ots_hotem:builder_table.state";

  states[configStateKey] = "default";
  states["minecraft:cardinal_direction"] = cardinalDirection;
  states["ots_hotem:builder_table.connect"] = "center";
  states["ots_hotem:builder_table.size_x"] = 1;
  states["ots_hotem:builder_table.size_z"] = 1;
  states["ots_hotem:plot_table.size_x"] = 1;
  states["ots_hotem:plot_table.size_z"] = 1;

  const anchorLocation = copyLocation(location);
  let valid = true;

  const permutation = {
    getState(stateName) {
      return Object.prototype.hasOwnProperty.call(states, stateName)
        ? states[stateName]
        : undefined;
    },
    getAllStates() {
      return { ...states };
    },
  };

  const anchor = {
    get typeId() {
      return blockId;
    },
    get location() {
      return { ...anchorLocation };
    },
    get dimension() {
      return dimension;
    },
    get isValid() {
      return valid;
    },
    get permutation() {
      return permutation;
    },
    center() {
      return centerOf(anchorLocation);
    },
    setPermutation(nextPermutation) {
      if (!nextPermutation) return;
      for (const stateName of STATE_KEYS) {
        try {
          const value = nextPermutation.getState(stateName);
          if (value !== undefined) states[stateName] = value;
        } catch {
          // A permutation does not define every custom state; keep the session value.
        }
      }
    },
    setType(typeId) {
      // Physical table cleanup becomes a virtual state transition.
      // Never write to the world from this facade.
      if (typeId === "minecraft:air") {
        states[configStateKey] = "default";
      }
    },
    setVirtualState(stateName, value) {
      states[stateName] = value;
    },
    getDisplayEntity() {
      return displayEntity;
    },
    invalidate() {
      valid = false;
    },
  };

  const session = {
    playerId: key,
    player,
    dimension,
    location: anchorLocation,
    blockId,
    displayEntity,
    anchor,
    createdAtTick: undefined,
  };

  sessions.set(key, session);
  return session;
}

export function getVirtualSession(player) {
  if (!player) return undefined;
  const session = sessions.get(player.id);
  if (!session || !session.anchor.isValid) return undefined;
  return session;
}

export function clearVirtualSession(playerOrId) {
  const key = typeof playerOrId === "string" ? playerOrId : playerOrId?.id;
  if (!key) return false;
  const session = sessions.get(key);
  if (session) session.anchor.invalidate();
  return sessions.delete(key);
}

export function clearAllVirtualSessions() {
  for (const session of sessions.values()) session.anchor.invalidate();
  sessions.clear();
}
