/**
 * Pure placement geometry shared by the physical and future virtual placement
 * paths. Coordinates preserve the original House Builder marker, rotation,
 * buffer, and mega-lot calculations; no blocks or entities are mutated.
 */

function vector(location, label = "anchor") {
  if (!location || ![location.x, location.y, location.z].every(Number.isFinite)) {
    throw new TypeError(label + " must contain finite x, y and z coordinates.");
  }
  return { x: Math.floor(location.x), y: Math.floor(location.y), z: Math.floor(location.z) };
}

function positiveSize(size) {
  if (!Array.isArray(size) || size.length !== 3 ||
      !size.every(value => Number.isInteger(value) && value > 0)) {
    throw new TypeError("Structure meta.size must contain three positive integers.");
  }
  return size;
}

export function rotateStructurePoint(x, z, rotation, sizeX, sizeZ) {
  switch (rotation) {
    case 90: return { x: z, y: 0, z: sizeX - 1 - x };
    case 180: return { x: sizeX - 1 - x, y: 0, z: sizeZ - 1 - z };
    case 270: return { x: sizeZ - 1 - z, y: 0, z: x };
    case 0: return { x, y: 0, z };
    default: throw new RangeError("rotation must be 0, 90, 180, or 270 degrees.");
  }
}

/**
 * Resolve the exact geometry used by the original handleSelect calculations.
 * megaLotHalf is supplied from EXPAND_FLOOR_PARTS[0] metadata for mega houses.
 */
export function resolveVirtualPlacementGeometry({
  anchor, structureData, rotation, cardinalDirection, megaLotHalf,
}) {
  const location = vector(anchor);
  if (!structureData?.meta) throw new TypeError("Structure metadata is required.");
  const [sizeX, sizeY, sizeZ] = positiveSize(structureData.meta.size);
  if (![0, 90, 180, 270].includes(rotation)) {
    throw new RangeError("rotation must be 0, 90, 180, or 270 degrees.");
  }
  const directions = ["north", "south", "east", "west"];
  if (!directions.includes(cardinalDirection)) {
    throw new RangeError("A valid cardinal direction is required.");
  }

  let offsetX = 0, offsetY = 0, offsetZ = 0;
  if (structureData.meta.marker) {
    const marker = structureData.meta.marker;
    if (!Array.isArray(marker) || marker.length !== 3 || !marker.every(Number.isFinite)) {
      throw new TypeError("Structure marker must contain three finite coordinates.");
    }
    const rotated = rotateStructurePoint(marker[0], marker[2], rotation, sizeX, sizeZ);
    offsetX = -rotated.x;
    offsetY = -marker[1];
    offsetZ = -rotated.z;
  }

  const rotatedSizeX = rotation === 90 || rotation === 270 ? sizeZ : sizeX;
  const rotatedSizeZ = rotation === 90 || rotation === 270 ? sizeX : sizeZ;
  const rawFrom = { x: location.x + offsetX, y: location.y + offsetY, z: location.z + offsetZ };
  const rawTo = { x: rawFrom.x + rotatedSizeX, y: rawFrom.y + sizeY, z: rawFrom.z + rotatedSizeZ };
  const fullFromLocation = {
    x: Math.min(rawFrom.x, rawTo.x),
    y: Math.min(rawFrom.y, rawTo.y),
    z: Math.min(rawFrom.z, rawTo.z),
  };
  const fullToLocation = {
    x: Math.max(rawFrom.x, rawTo.x),
    y: Math.max(rawFrom.y, rawTo.y),
    z: Math.max(rawFrom.z, rawTo.z),
  };

  const isMega = structureData.mega === true;
  if (isMega && (!Number.isInteger(megaLotHalf) || megaLotHalf < 1)) {
    throw new TypeError("megaLotHalf must be supplied for mega structures.");
  }
  const centerHouse = Math.floor(
    structureData.plot ? sizeZ / 2 : structureData.single ? sizeX / 2 : sizeZ / 2
  );
  const directionOffsets = {
    north: { x: 0, z: centerHouse },
    south: { x: 0, z: -centerHouse },
    east: { x: -centerHouse, z: 0 },
    west: { x: centerHouse, z: 0 },
  };
  const directionOffset = directionOffsets[cardinalDirection];
  const goldOrigin = {
    x: location.x + 0.5 + directionOffset.x,
    y: location.y - 1,
    z: location.z + 0.5 + directionOffset.z,
  };

  const buffer = structureData.single ? 1 : 0;
  let fromLocation = {
    x: fullFromLocation.x + buffer,
    y: fullFromLocation.y,
    z: fullFromLocation.z + buffer,
  };
  let toLocation = {
    x: fullToLocation.x - 1 - buffer,
    y: fullToLocation.y,
    z: fullToLocation.z - 1 - buffer,
  };
  if (isMega) {
    fromLocation = {
      x: goldOrigin.x - megaLotHalf, y: goldOrigin.y, z: goldOrigin.z - megaLotHalf,
    };
    toLocation = {
      x: goldOrigin.x + megaLotHalf, y: goldOrigin.y + sizeY, z: goldOrigin.z + megaLotHalf,
    };
  }

  return Object.freeze({
    location: Object.freeze(location),
    size: Object.freeze({ x: sizeX, y: sizeY, z: sizeZ }),
    rotatedSize: Object.freeze({ x: rotatedSizeX, y: sizeY, z: rotatedSizeZ }),
    rotation,
    cardinalDirection,
    center: Object.freeze({ x: location.x + 0.5, y: location.y + 0.5, z: location.z + 0.5 }),
    fullFromLocation: Object.freeze(fullFromLocation),
    fullToLocation: Object.freeze(fullToLocation),
    fromLocation: Object.freeze(fromLocation),
    toLocation: Object.freeze(toLocation),
    goldOrigin: Object.freeze(goldOrigin),
    centerHouse,
    buffer,
    isMega,
  });
}
