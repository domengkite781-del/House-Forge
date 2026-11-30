/**
 * HouseForge per-player virtual build session state.
 *
 * This module owns transient UI/build context only. It never creates, edits,
 * or removes world blocks and does not emulate the Bedrock Block API.
 *
 * The physical-table handlers must be migrated to this contract before
 * Builder Table / Plot Table assets can safely be removed.
 */

const sessions = new Map();

const PHASES = new Set([
  "opening", "browsing", "previewing", "selected",
  "building", "completed", "cancelled", "closing",
]);

const TERMINAL_PHASES = new Set(["completed", "cancelled", "closing"]);
const MODES = new Set(["builder", "plot"]);
const MUTABLE_FIELDS = new Set([
  "phase", "category", "page", "selectionIndex", "selectedStructure",
  "placementOrigin", "placementRotation", "displayEntityId",
  "protectedVolumeId", "cardinalDirection",
]);

const TRANSITIONS = {
  opening: new Set(["browsing", "cancelled", "closing"]),
  browsing: new Set(["browsing", "previewing", "selected", "cancelled", "closing"]),
  previewing: new Set(["browsing", "selected", "building", "cancelled", "closing"]),
  selected: new Set(["browsing", "previewing", "building", "completed", "cancelled", "closing"]),
  building: new Set(["completed", "cancelled", "closing"]),
  completed: new Set(),
  cancelled: new Set(),
  closing: new Set(),
};

function playerKey(playerOrId) {
  const id = typeof playerOrId === "string" ? playerOrId : playerOrId?.id;
  if (typeof id !== "string" || id.length === 0) {
    throw new TypeError("A valid player id is required.");
  }
  return id;
}

function copyLocation(location, label = "location") {
  if (!location || ![location.x, location.y, location.z].every(Number.isFinite)) {
    throw new TypeError(`${label} must contain finite x, y and z coordinates.`);
  }
  return {
    x: Math.floor(location.x),
    y: Math.floor(location.y),
    z: Math.floor(location.z),
  };
}

function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue);
  if (value && typeof value === "object") return { ...value };
  return value;
}

function snapshotBuildSession(session) {
  return {
    ...session,
    anchor: { ...session.anchor },
    placementOrigin: session.placementOrigin
      ? { ...session.placementOrigin }
      : undefined,
  };
}

/**
 * Create one session per player. A previous non-terminal session must be
 * explicitly closed before another can be opened for the same player.
 */
export function createBuildSession({
  player,
  dimension,
  location,
  mode = "builder",
  displayEntityId,
  cardinalDirection = "north",
  tick,
}) {
  const id = playerKey(player);
  if (!dimension || typeof dimension.id !== "string" || !dimension.id) {
    throw new TypeError("A valid Bedrock dimension is required.");
  }
  if (!MODES.has(mode)) {
    throw new TypeError('mode must be "builder" or "plot".');
  }
  if (tick !== undefined && (!Number.isFinite(tick) || tick < 0)) {
    throw new TypeError("tick must be a non-negative finite number.");
  }

  const previous = sessions.get(id);
  if (previous && !TERMINAL_PHASES.has(previous.phase)) {
    throw new Error("This player already has an active HouseForge build session.");
  }

  const session = {
    playerId: id,
    dimension,
    dimensionId: dimension.id,
    anchor: copyLocation(location, "anchor"),
    mode,
    cardinalDirection,
    displayEntityId,
    phase: "opening",
    category: undefined,
    page: 0,
    selectionIndex: 0,
    selectedStructure: undefined,
    placementOrigin: undefined,
    placementRotation: undefined,
    protectedVolumeId: undefined,
    createdAtTick: tick,
    updatedAtTick: tick,
    revision: 0,
  };

  sessions.set(id, session);
  return snapshotBuildSession(session);
}

/** Return a detached snapshot; callers cannot mutate the stored anchor. */
export function getBuildSession(playerOrId) {
  const session = sessions.get(playerKey(playerOrId));
  return session ? snapshotBuildSession(session) : undefined;
}

/**
 * Apply a validated patch. Phase changes follow the explicit lifecycle graph,
 * preventing accidental jumps from browsing directly to completion.
 */
export function updateBuildSession(playerOrId, patch, tick) {
  const id = playerKey(playerOrId);
  const session = sessions.get(id);
  if (!session) throw new Error("No active HouseForge build session exists for this player.");
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new TypeError("A session patch object is required.");
  }

  for (const key of Object.keys(patch)) {
    if (!MUTABLE_FIELDS.has(key)) {
      throw new Error(`Unsupported or immutable session field: ${key}`);
    }
  }

  if (TERMINAL_PHASES.has(session.phase)) {
    throw new Error(`Cannot update a terminal session (${session.phase}).`);
  }

  if (patch.phase !== undefined) {
    if (!PHASES.has(patch.phase)) throw new Error(`Invalid session phase: ${patch.phase}`);
    if (patch.phase !== session.phase && !TRANSITIONS[session.phase].has(patch.phase)) {
      throw new Error(`Invalid session transition: ${session.phase} -> ${patch.phase}`);
    }
  }
  if (patch.page !== undefined && (!Number.isInteger(patch.page) || patch.page < 0)) {
    throw new TypeError("page must be a non-negative integer.");
  }
  if (patch.selectionIndex !== undefined &&
      (!Number.isInteger(patch.selectionIndex) || patch.selectionIndex < 0)) {
    throw new TypeError("selectionIndex must be a non-negative integer.");
  }
  if (patch.placementOrigin !== undefined) {
    patch = { ...patch, placementOrigin: copyLocation(patch.placementOrigin, "placementOrigin") };
  }
  if (patch.cardinalDirection !== undefined &&
      typeof patch.cardinalDirection !== "string") {
    throw new TypeError("cardinalDirection must be a string.");
  }
  if (tick !== undefined && (!Number.isFinite(tick) || tick < 0)) {
    throw new TypeError("tick must be a non-negative finite number.");
  }

  for (const [key, value] of Object.entries(patch)) {
    session[key] = cloneValue(value);
  }
  if (tick !== undefined) session.updatedAtTick = tick;
  session.revision += 1;
  return snapshotBuildSession(session);
}

/**
 * Close and remove a session. The returned snapshot retains its final outcome
 * for logging/tests; no world cleanup is performed by this state-only module.
 */
export function closeBuildSession(playerOrId, outcome = "cancelled") {
  const id = playerKey(playerOrId);
  const session = sessions.get(id);
  if (!session) return undefined;
  if (outcome !== "cancelled" && outcome !== "completed") {
    throw new TypeError('outcome must be "cancelled" or "completed".');
  }
  if (!TRANSITIONS[session.phase].has(outcome) && session.phase !== outcome) {
    throw new Error(`Cannot close session from phase ${session.phase} as ${outcome}.`);
  }
  session.phase = outcome;
  session.revision += 1;
  const result = snapshotBuildSession(session);
  sessions.delete(id);
  return result;
}

export function clearBuildSession(playerOrId) {
  return sessions.delete(playerKey(playerOrId));
}

export function clearAllBuildSessions() {
  const count = sessions.size;
  sessions.clear();
  return count;
}

export function getBuildSessionCount() {
  return sessions.size;
}
