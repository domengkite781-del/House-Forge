/**
 * HouseForge virtual anchor context.
 *
 * A data-only coordinate context for migrating House Builder away from
 * physical table blocks. It intentionally does NOT emulate a Bedrock Block,
 * expose setType/setPermutation, or mutate the world.
 *
 * Handlers should accept this context explicitly and replace each table-block
 * dependency with the corresponding coordinate/config/session field.
 */

function copyVector(value, label) {
  if (!value || ![value.x, value.y, value.z].every(Number.isFinite)) {
    throw new TypeError(`${label} must have finite x, y and z values.`);
  }
  return { x: value.x, y: value.y, z: value.z };
}

function floorVector(value) {
  return {
    x: Math.floor(value.x),
    y: Math.floor(value.y),
    z: Math.floor(value.z),
  };
}

export function createVirtualAnchorContext({ session, displayEntity, config }) {
  if (!session || typeof session.playerId !== "string" || !session.playerId) {
    throw new TypeError("A valid HouseForge build session is required.");
  }
  if (!session.dimension || typeof session.dimension.id !== "string") {
    throw new TypeError("The session must include a valid dimension.");
  }
  if (!session.anchor) {
    throw new TypeError("The session must include an anchor coordinate.");
  }
  if (!displayEntity || typeof displayEntity.id !== "string") {
    throw new TypeError("A valid display entity is required.");
  }
  if (!config || typeof config.blockId !== "string" ||
      typeof config.displayId !== "string") {
    throw new TypeError("A valid House Builder table configuration is required.");
  }
  if (displayEntity.typeId !== config.displayId) {
    throw new Error("Display entity type does not match the selected menu configuration.");
  }

  const anchor = floorVector(copyVector(session.anchor, "session.anchor"));
  const dimension = session.dimension;
  const mode = session.mode;

  if (mode !== "builder" && mode !== "plot") {
    throw new TypeError('Session mode must be "builder" or "plot".');
  }

  const location = Object.freeze({ ...anchor });
  const center = Object.freeze({
    x: anchor.x + 0.5,
    y: anchor.y + 0.5,
    z: anchor.z + 0.5,
  });

  return Object.freeze({
    playerId: session.playerId,
    mode,
    blockId: config.blockId,
    displayId: config.displayId,
    dimension,
    displayEntity,
    displayEntityId: displayEntity.id,
    location,
    center,
    direction: session.cardinalDirection ?? "north",
    getLocation() {
      return { ...location };
    },
    getCenter() {
      return { ...center };
    },
    offset(dx = 0, dy = 0, dz = 0) {
      if (![dx, dy, dz].every(Number.isFinite)) {
        throw new TypeError("Anchor offsets must be finite numbers.");
      }
      return {
        x: location.x + dx,
        y: location.y + dy,
        z: location.z + dz,
      };
    },
    bounds(sizeX, sizeY, sizeZ) {
      if (![sizeX, sizeY, sizeZ].every(
        n => Number.isInteger(n) && n > 0
      )) {
        throw new TypeError("Bounds sizes must be positive integers.");
      }
      return {
        from: { ...location },
        to: {
          x: location.x + sizeX,
          y: location.y + sizeY,
          z: location.z + sizeZ,
        },
      };
    },
  });
}
