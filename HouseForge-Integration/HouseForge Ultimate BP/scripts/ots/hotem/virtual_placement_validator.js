/**
 * World-safe placement-area validation shared by physical and virtual menus.
 * All world reads are performed through the real Dimension API; this module
 * never changes blocks, entities, inventories, or protection records.
 */

function samePosition(a, b) {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

export function validatePlacementArea({
  dimension,
  geometry,
  structureData,
  displayEntity,
  BlockVolumeType,
  tableBlockIds,
  highValueBlockTypes,
  ignoreHighValueBlocks = false,
  ownPositions = [],
}) {
  if (!dimension || typeof dimension.getBlocks !== "function" ||
      typeof dimension.getBlock !== "function" ||
      typeof dimension.getEntities !== "function") {
    throw new TypeError("A live Bedrock Dimension is required.");
  }
  if (!geometry?.fromLocation || !geometry?.toLocation ||
      ![geometry.fromLocation, geometry.toLocation].every(p =>
        [p.x, p.y, p.z].every(Number.isFinite))) {
    throw new TypeError("Resolved placement geometry is required.");
  }
  if (typeof BlockVolumeType !== "function") {
    throw new TypeError("The Bedrock BlockVolume constructor is required.");
  }
  if (!Array.isArray(tableBlockIds) || !Array.isArray(highValueBlockTypes)) {
    throw new TypeError("Original table and high-value block registries are required.");
  }

  const blockVolume = new BlockVolumeType(
    { ...geometry.fromLocation },
    { ...geometry.toLocation },
  );
  const includeTypes = [
    ...tableBlockIds,
    ...highValueBlockTypes,
    "ots_hotem:preview_block",
    "minecraft:bedrock",
  ];
  const blocks = dimension.getBlocks(blockVolume, { includeTypes }, true);
  const waterBlocks = dimension.getBlocks(blockVolume, {
    includeTypes: ["minecraft:water", "minecraft:flowing_water"],
  }, true);

  const allBlockCount =
    (geometry.toLocation.x - geometry.fromLocation.x + 1) *
    (geometry.toLocation.y - geometry.fromLocation.y + 1) *
    (geometry.toLocation.z - geometry.fromLocation.z + 1);

  let waterCount = 0;
  for (const _ of waterBlocks.getBlockLocationIterator()) waterCount += 1;

  const isPlayerPlacedPlot = structureData?.plot === true &&
    displayEntity?.hasTag?.("ots_hotem:player_placed") === true;
  const shouldScanBlocks = structureData?.plot !== true || isPlayerPlacedPlot;

  if (shouldScanBlocks) {
    for (const location of blocks.getBlockLocationIterator()) {
      const foundBlock = dimension.getBlock(location);
      if (!foundBlock) continue;
      if (ownPositions.some(position => samePosition(position, foundBlock.location))) continue;

      if (highValueBlockTypes.includes(foundBlock.typeId) && !ignoreHighValueBlocks) {
        return Object.freeze({ ok: false, reason: "high_value_block", allBlockCount, waterCount });
      }
      if (tableBlockIds.includes(foundBlock.typeId)) {
        return Object.freeze({ ok: false, reason: "table_in_build_area", allBlockCount, waterCount });
      }
      if (foundBlock.typeId === "ots_hotem:preview_block" ||
          foundBlock.typeId === "minecraft:bedrock") {
        return Object.freeze({ ok: false, reason: "blocked_location", allBlockCount, waterCount });
      }
    }

    if (waterCount > allBlockCount / 10) {
      return Object.freeze({ ok: false, reason: "too_much_water", allBlockCount, waterCount });
    }
  }

  const entityVolume = {
    x: geometry.toLocation.x - geometry.fromLocation.x,
    y: geometry.toLocation.y - geometry.fromLocation.y,
    z: geometry.toLocation.z - geometry.fromLocation.z,
  };
  const entities = dimension.getEntities({
    excludeFamilies: ["mob", "monster", "ots_villager", "ots_hotem"],
    excludeTypes: ["minecraft:player", "minecraft:item", "minecraft:xp_orb"],
    location: { ...geometry.fromLocation },
    volume: entityVolume,
  });
  if (entities.length > 10) {
    return Object.freeze({
      ok: false, reason: "too_many_custom_entities",
      allBlockCount, waterCount, customEntityCount: entities.length,
    });
  }

  return Object.freeze({
    ok: true,
    reason: null,
    allBlockCount,
    waterCount,
    customEntityCount: entities.length,
    blockVolume,
    entityVolume: Object.freeze(entityVolume),
  });
}
