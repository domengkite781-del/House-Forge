/**
 * Typed, table-free runtime context for the original House Builder menu.
 *
 * This is deliberately not a Block facade. It binds a real player, active
 * virtual session, existing display entity, and immutable menu configuration.
 * The original UI/placement handlers can consume these explicit values while
 * all world mutations remain calls against the real Dimension/Entity APIs.
 */

const DIRECTION_ROTATION = Object.freeze({ north: 180, east: 90, south: 0, west: 270 });

const ACTIVE_PHASES = new Set([
  "opening", "browsing", "previewing", "selected", "building", "completed",
]);

function finiteVector(value, label) {
  if (!value || ![value.x, value.y, value.z].every(Number.isFinite)) {
    throw new TypeError(label + " must contain finite x, y and z values.");
  }
  return { x: value.x, y: value.y, z: value.z };
}

function positiveInteger(value, label) {
  if (!Number.isInteger(value) || value < 1) {
    throw new TypeError(label + " must be a positive integer.");
  }
  return value;
}

/**
 * Create the explicit context expected by the table-free UI migration.
 * config is the existing House Builder menu config, not a physical block.
 */
export function createVirtualMenuContext({ player, session, config, displayEntity, mascotEntity }) {
  if (!player || typeof player.id !== "string" || !player.id) {
    throw new TypeError("A valid Bedrock player is required.");
  }
  if (!session || typeof session.playerId !== "string" || !session.playerId) {
    throw new TypeError("A valid virtual session is required.");
  }
  if (session.playerId !== player.id) {
    throw new Error("Virtual session belongs to a different player.");
  }
  if (!ACTIVE_PHASES.has(session.phase)) {
    throw new Error("Virtual menu context requires an active session phase.");
  }
  if (!session.dimension || typeof session.dimension.id !== "string" ||
      !session.dimension.id) {
    throw new TypeError("Session dimension is invalid.");
  }
  if (typeof session.dimensionId === "string" &&
      session.dimensionId !== session.dimension.id) {
    throw new Error("Session dimension id does not match its dimension object.");
  }
  if (!config || typeof config.displayId !== "string" ||
      !Array.isArray(config.menuOrder) || !config.menuOrder.length ||
      !config.strProps || typeof config.strProps !== "object") {
    throw new TypeError("House Builder menu configuration is incomplete.");
  }
  if (session.mode !== "builder" && session.mode !== "plot") {
    throw new TypeError("Session mode must be builder or plot.");
  }
  if (!displayEntity || typeof displayEntity.id !== "string" ||
      displayEntity.typeId !== config.displayId) {
    throw new Error("The display entity does not match this menu configuration.");
  }
  if (session.displayEntityId && session.displayEntityId !== displayEntity.id) {
    throw new Error("Display entity does not belong to this virtual session.");
  }
  if (displayEntity.dimension?.id &&
      displayEntity.dimension.id !== session.dimension.id) {
    throw new Error("Display entity is in a different dimension from the session.");
  }

  const anchor = finiteVector(session.anchor, "session.anchor");
  const location = Object.freeze({
    x: Math.floor(anchor.x),
    y: Math.floor(anchor.y),
    z: Math.floor(anchor.z),
  });
  const center = Object.freeze({
    x: location.x + 0.5,
    y: location.y + 0.5,
    z: location.z + 0.5,
  });

  const menuOrder = Object.freeze([...config.menuOrder]);
  const propertyLimit = Object.freeze({ ...config.propertyLimit });
  const strProps = Object.freeze({ ...config.strProps });
  const menuCols = positiveInteger(config.menuCols ?? menuOrder.length, "menuCols");

  for (const category of menuOrder) {
    if (!Number.isInteger(propertyLimit[category]) || propertyLimit[category] < 1) {
      throw new TypeError("Missing or invalid structure count for category: " + category);
    }
    if (typeof strProps[category] !== "string" || !strProps[category]) {
      throw new TypeError("Missing entity property for category: " + category);
    }
  }

  return Object.freeze({
    playerId: player.id,
    mode: session.mode,
    phase: session.phase,
    dimension: session.dimension,
    displayEntity,
    mascotEntity,
    displayEntityId: displayEntity.id,
    displayId: config.displayId,
    blockId: config.blockId,
    hasConnect: config.hasConnect === true,
    location,
    center,
    direction: session.cardinalDirection ?? "north",
    rotation: DIRECTION_ROTATION[session.cardinalDirection ?? "north"],
    isVirtual: true,
    ownPositions: Object.freeze([{ ...location }]),
    menuOrder,
    propertyLimit,
    strProps,
    menuCols,
    getLocation() { return { ...location }; },
    getCenter() { return { ...center }; },
    offset(dx = 0, dy = 0, dz = 0) {
      if (![dx, dy, dz].every(Number.isFinite)) {
        throw new TypeError("Anchor offsets must be finite numbers.");
      }
      return { x: location.x + dx, y: location.y + dy, z: location.z + dz };
    },
    bounds(sizeX, sizeY, sizeZ) {
      for (const [value, label] of [[sizeX, "sizeX"], [sizeY, "sizeY"], [sizeZ, "sizeZ"]]) {
        positiveInteger(value, label);
      }
      return {
        from: { ...location },
        to: { x: location.x + sizeX, y: location.y + sizeY, z: location.z + sizeZ },
      };
    },
  });
}
