/**
 * Pure selection/preview geometry copied from the original House Builder
 * handleSelect flow. It consumes an explicit virtual anchor and never
 * requires or fabricates a Bedrock Block.
 */
const DIRECTIONS = new Set(["north", "south", "east", "west"]);

function finitePosition(position, label) {
  if (!position || ![position.x, position.y, position.z].every(Number.isFinite)) {
    throw new TypeError(label + " must contain finite x/y/z coordinates.");
  }
}

export function resolveVirtualSelectionGeometry({
  anchor,
  structureData,
  config,
  rotation,
  blockDirection,
  rotatePoint,
  megaLotHalf = 50,
}) {
  finitePosition(anchor, "anchor");
  if (!structureData?.meta?.size || structureData.meta.size.length !== 3 ||
      !structureData.meta.size.every(value => Number.isFinite(value) && value > 0)) {
    throw new TypeError("Structure metadata must include positive X/Y/Z dimensions.");
  }
  if (!config || typeof config.hasConnect !== "boolean") {
    throw new TypeError("Original House Builder table configuration is required.");
  }
  if (![0, 90, 180, 270].includes(rotation) || !DIRECTIONS.has(blockDirection)) {
    throw new TypeError("A valid original cardinal direction and rotation are required.");
  }
  if (typeof rotatePoint !== "function") {
    throw new TypeError("The original rotatePoint helper is required.");
  }
  if (!Number.isFinite(megaLotHalf) || megaLotHalf < 0) {
    throw new TypeError("megaLotHalf must be a non-negative number.");
  }

  const [sizeX, sizeY, sizeZ] = structureData.meta.size;
  let offsetX = 0, offsetY = 0, offsetZ = 0;
  if (structureData.meta.marker) {
    const marker = structureData.meta.marker;
    if (!Array.isArray(marker) || marker.length !== 3 || !marker.every(Number.isFinite)) {
      throw new TypeError("Structure marker must contain finite X/Y/Z offsets.");
    }
    const rotatedMarker = rotatePoint(marker[0], marker[2], rotation, sizeX, sizeZ);
    offsetX = -rotatedMarker.x;
    offsetY = -marker[1];
    offsetZ = -rotatedMarker.z;
  }

  const rotatedSizeX = rotation === 90 || rotation === 270 ? sizeZ : sizeX;
  const rotatedSizeZ = rotation === 90 || rotation === 270 ? sizeX : sizeZ;
  const rawFrom = {
    x: anchor.x + offsetX,
    y: anchor.y + offsetY,
    z: anchor.z + offsetZ,
  };
  const rawTo = {
    x: rawFrom.x + rotatedSizeX,
    y: rawFrom.y + sizeY,
    z: rawFrom.z + rotatedSizeZ,
  };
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

  const centerHouse = Math.floor(
    structureData.plot ? sizeZ / 2 :
      structureData.single ? sizeX / 2 : sizeZ / 2
  );
  const directionOffsets = {
    north: { x: 0, z: centerHouse },
    south: { x: 0, z: -centerHouse },
    east: { x: -centerHouse, z: 0 },
    west: { x: centerHouse, z: 0 },
  };
  const offset = directionOffsets[blockDirection];
  const goldOrigin = {
    x: anchor.x + 0.5 + offset.x,
    y: anchor.y - 1,
    z: anchor.z + 0.5 + offset.z,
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
  if (structureData.mega === true) {
    fromLocation = {
      x: goldOrigin.x - megaLotHalf,
      y: goldOrigin.y,
      z: goldOrigin.z - megaLotHalf,
    };
    toLocation = {
      x: goldOrigin.x + megaLotHalf,
      y: goldOrigin.y + sizeY,
      z: goldOrigin.z + megaLotHalf,
    };
  }

  const ownPositions = [{ x: anchor.x, y: anchor.y, z: anchor.z }];
  if (config.hasConnect) {
    const directionMap = {
      north: { right: [1, 0], left: [-1, 0] },
      south: { right: [-1, 0], left: [1, 0] },
      east: { right: [0, 1], left: [0, -1] },
      west: { right: [0, -1], left: [0, 1] },
    };
    for (const side of ["right", "left"]) {
      const [dx, dz] = directionMap[blockDirection][side];
      ownPositions.push({ x: anchor.x + dx, y: anchor.y, z: anchor.z + dz });
    }
  }

  return Object.freeze({
    size: Object.freeze([sizeX, sizeY, sizeZ]),
    rotatedSize: Object.freeze([rotatedSizeX, sizeY, rotatedSizeZ]),
    rotation,
    blockDirection,
    fullFromLocation: Object.freeze(fullFromLocation),
    fullToLocation: Object.freeze(fullToLocation),
    fromLocation: Object.freeze(fromLocation),
    toLocation: Object.freeze(toLocation),
    goldOrigin: Object.freeze(goldOrigin),
    ownPositions: Object.freeze(ownPositions.map(position => Object.freeze(position))),
    centerHouse,
    isMega: structureData.mega === true,
  });
}
