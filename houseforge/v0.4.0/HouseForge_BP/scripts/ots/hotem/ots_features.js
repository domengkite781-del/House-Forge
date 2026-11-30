import { world, system, BlockTypes, BlockPermutation, BlockVolume } from '@minecraft/server';
import {
  STRUCTS,
  BUILD_TICK,
  getPermFor,
  placeStructure,
  rotatePoint,
  rotateStates,
  divideStructureIntoQuadrants
} from './ots_core.js';
import { loadStructurePayload } from './main.js';
import { VANILLA_BLOCKS } from './vanilla_blocks.js';
import { VILLAGER_PRESETS } from './villager_preset.js';

// ==================== PREVIEW MODE FEATURE ====================

// Pre-compute block classification sets once at module load
const FULL_BLOCK_SET = new Set(VANILLA_BLOCKS.full_block);
const STAIR_SET = new Set(VANILLA_BLOCKS.stair);
const SLAB_SET = new Set(VANILLA_BLOCKS.slab);
const GLASS_SET = new Set(VANILLA_BLOCKS.glass);
const GLASS_PANE_SET = new Set(VANILLA_BLOCKS.glass_pane);
const WALL_SET = new Set(VANILLA_BLOCKS.wall);
const LEAVES_SET = new Set(VANILLA_BLOCKS.leaves);

function getBlockType(blockName) {
  // Remove minecraft: prefix if present
  const cleanName = blockName.replace('minecraft:', '');

  // Check against vanilla block lists
  if (FULL_BLOCK_SET.has(cleanName)) {
    return 'full_block';
  }
  if (STAIR_SET.has(cleanName)) {
    return 'stair';
  }
  if (SLAB_SET.has(cleanName)) {
    return 'slab';
  }
  if (GLASS_SET.has(cleanName)) {
    return 'glass';
  }
  if (GLASS_PANE_SET.has(cleanName)) {
    return 'glass_pane';
  }
  if (WALL_SET.has(cleanName)) {
    return 'wall';
  }
  if (LEAVES_SET.has(cleanName)) {
    return 'leaves';
  }

  // Default to non_full_block for everything else
  return 'non_full_block';
}

function createPreviewPalette(originalPalette) {
  const previewPalette = [];

  for (const block of originalPalette) {
    // Keep barrier as a real block in preview (intentional collision, e.g. decor)
    if (block.n === 'minecraft:barrier') {
      previewPalette.push({ "n": "minecraft:barrier", "s": {} });
      continue;
    }

    const blockType = getBlockType(block.n);

    switch (blockType) {
      case 'full_block':
        // Convert full blocks to custom preview block (no states needed)
        previewPalette.push({ "n": "ots_hotem:preview_block", "s": {} });
        break;
      case 'stair':
        // Convert stairs to custom preview stair with mapped states
        const stairStates = block.s || {};
        const previewStairStates = {};

        // Map weirdo_direction (legacy) to minecraft:cardinal_direction
        if (stairStates["weirdo_direction"] !== undefined) {
          const weirdoToCardinal = {
            0: "east",
            1: "west",
            2: "south",
            3: "north"
          };
          previewStairStates["minecraft:cardinal_direction"] = weirdoToCardinal[stairStates["weirdo_direction"]] || "north";
        }

        // Map upside_down_bit (legacy) to minecraft:vertical_half
        if (stairStates["upside_down_bit"] !== undefined) {
          previewStairStates["minecraft:vertical_half"] = stairStates["upside_down_bit"] ? "top" : "bottom";
        }

        previewPalette.push({ "n": "ots_hotem:preview_stair", "s": previewStairStates });
        break;
      case 'slab':
        // Convert slabs to custom preview slab with mapped states
        const slabStates = block.s || {};
        const previewSlabStates = {};

        // Map minecraft:vertical_half (both legacy and new format use same values)
        if (slabStates["minecraft:vertical_half"]) {
          previewSlabStates["minecraft:vertical_half"] = slabStates["minecraft:vertical_half"];
        }
        // Skip double slabs (minecraft:double_slab_type) as preview slab doesn't support it
        previewPalette.push({ "n": "ots_hotem:preview_slab", "s": previewSlabStates });
        break;
      case 'glass':
        // Convert glass to custom preview block (no states needed)
        previewPalette.push({ "n": "ots_hotem:preview_block", "s": {} });
        break;
      case 'glass_pane':
        // Convert glass panes to custom preview block (no states needed)
        previewPalette.push({ "n": "ots_hotem:preview_glass_pane", "s": {} });
        break;
      case 'wall':
        // Convert walls to custom preview block (no states needed)
        previewPalette.push({ "n": "ots_hotem:preview_wall", "s": {} });
        break;
      case 'leaves':
        // Convert leaves to custom preview block (no states needed)
        previewPalette.push({ "n": "ots_hotem:preview_leaves", "s": {} });
        break;
      default:
        // Convert non-full blocks to air
        previewPalette.push({ "n": "minecraft:air", "s": {} });
        break;
    }
  }

  return previewPalette;
}

function placeStructurePreview(name, dim, origin, rot = 0, onComplete = null, realBlocks = false) {
  loadStructurePayload(name).then((entry) => {
    _placeStructurePreviewLoaded(entry, name, dim, origin, rot, onComplete, realBlocks);
  }).catch((e) => {
    //world.sendMessage(`§c[!] Failed to load structure:§r ${name}`);
  });
}

function _placeStructurePreviewLoaded(entry, name, dim, origin, rot, onComplete, realBlocks = false) {
  const { meta, palette, runs } = entry;

  // realBlocks: place the original (real) blocks instead of preview placeholders (e.g. decor)
  const blockPalette = realBlocks ? palette : createPreviewPalette(palette);

  const [sizeX, sizeY, sizeZ] = meta.size;
  const marker = meta.marker;

  // Calculate offset based on marker position
  let offsetX = 0, offsetY = 0, offsetZ = 0;
  if (marker) {
    // Rotate marker position if structure is rotated
    const rotatedMarker = rotatePoint(marker[0], marker[2], rot, sizeX, sizeZ);
    offsetX = Math.floor(-rotatedMarker.x);
    offsetY = Math.floor(-marker[1]);
    offsetZ = Math.floor(-rotatedMarker.z);
  }

  // Divide structure into quadrants for performance optimization
  const baseQuadrants = divideStructureIntoQuadrants(runs, sizeX, sizeZ);

  // Generator: place preview blocks for a quadrant, yielding per work unit
  function* placePreviewQuadrantGen(quadrantRuns) {
    for (const [pid, arr] of quadrantRuns) {
      // Skip emerald block markers entirely
      if (palette[pid] && palette[pid].n === 'minecraft:emerald_block') {
        continue;
      }

      const originalBlock = palette[pid];
      const isWater = originalBlock && (originalBlock.n === 'minecraft:water' || originalBlock.n === 'minecraft:flowing_water');
      const isVillagerBlockMarker = originalBlock && originalBlock.n === 'ots_hotem:villager_block';

      if (isWater && realBlocks) continue; // preview: ปล่อยตกไป → previewPalette แมป water→air → วาง air เคลียร์ decor ที่โซนน้ำ; realBlocks (decor) คงข้ามไว้ ไม่วางน้ำจริง
      if (!isVillagerBlockMarker && pid >= blockPalette.length) continue; // Skip villager block markers

      // villager block for spawning entities, handle separately after loop
      let villagerEntityId = null;
      let villagerInitialRotation = 0;

      if (isVillagerBlockMarker) {
        const preset = VILLAGER_PRESETS[name];
        if (!preset) continue;

        const typeSlot = originalBlock.s?.['ots_hotem:villager_block.type'];
        const entityShort = preset[typeSlot];
        if (!entityShort) continue;

        villagerEntityId = `ots_hotem:${entityShort}`;
        const rotatedStates = rotateStates(originalBlock, rot);
        const finalDir = rotatedStates['minecraft:cardinal_direction'];
        const dirAngles = { north: 0, east: 90, south: 180, west: -90 };
        villagerInitialRotation = dirAngles[finalDir] ?? 0;
      }
      // =====================================================================

      const perm = isVillagerBlockMarker ? null : getPermFor(pid, blockPalette, rot, false);

      for (let i = 0; i < arr.length; i += 6) {
        // rotate corners in local space then offset
        const p0 = rotatePoint(arr[i], arr[i + 2], rot, sizeX, sizeZ);
        const p1 = rotatePoint(arr[i + 3], arr[i + 5], rot, sizeX, sizeZ);
        const x0 = Math.floor(origin.x + Math.min(p0.x, p1.x) + offsetX);
        const z0 = Math.floor(origin.z + Math.min(p0.z, p1.z) + offsetZ);
        const x1 = Math.floor(origin.x + Math.max(p0.x, p1.x) + offsetX);
        const z1 = Math.floor(origin.z + Math.max(p0.z, p1.z) + offsetZ);
        const y0 = Math.floor(origin.y + arr[i + 1] + offsetY);
        const y1 = Math.floor(origin.y + arr[i + 4] + offsetY);

        if (isVillagerBlockMarker) {
          try {
            dim.fillBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), 'minecraft:air');
            dim.spawnEntity(villagerEntityId, { x: x0 + 0.5, y: y0, z: z0 + 0.5 }, {
              initialRotation: villagerInitialRotation,
              spawnEvent: 'ots_hotem:villager_spawn'
            });
          } catch { }
          yield;
          continue;
        }

        try {
          dim.fillBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), perm);
          yield;
        } catch (e) {
          // Fallback per block if fillBlocks or permutation unsupported
          for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
            const block = dim.getBlock({ x, y, z });
            if (block) {
              try {
                block.setPermutation(perm);
              } catch (e2) { }
            }
            yield;
          }
        }
      }
    }
  }

  // Run all quadrants under a single job so Bedrock scales block placement per tick automatically
  system.runJob((function* () {
    const prevTileDrops = world.gameRules.doTileDrops;
    if (prevTileDrops) world.gameRules.doTileDrops = false;   // กันไอเทมหล่นจากบล็อกข้างเคียงที่เสีย support
    for (let q = 0; q < 4; q++) {
      if (baseQuadrants[q].length > 0) {
        yield* placePreviewQuadrantGen(baseQuadrants[q]);
      }
    }
    // คืนค่าหลังวางเสร็จ + buffer 10t ให้ block-update tick ที่มาช้ายังถูกกันไว้
    if (prevTileDrops) system.runTimeout(() => { world.gameRules.doTileDrops = true; }, 10);
    if (onComplete) onComplete();
  })());
}

// ==================== EXPAND FLOOR ====================
// The /scriptevent ots:build and ots:preview entry points moved to
// scripts/ots_commands.js as native custom commands (/ots_hotem:build,
// /ots_hotem:preview, /ots_hotem:list). placeFloorStructure stays here
// because ots_placer.js still drives it from the plot table UI.

const EXPAND_FLOOR_PARTS = ['mega_floor1', 'mega_floor2', 'mega_floor3', 'mega_floor4'];

function placeFloorStructure(name, dim, origin, rot = 0, isPreview = false, onComplete = null, chestSink = null) {
  loadStructurePayload(name).then((entry) => {
    _placeFloorStructureLoaded(entry, name, dim, origin, rot, isPreview, onComplete, chestSink);
  }).catch((e) => {
    //world.sendMessage(`§c[!] Failed to load structure:§r ${name}`);
  });
}

// Bedrock 26.40: dimension.fillBlocks ที่มี blockFilter fill ผิดบางส่วน (บล็อกหายเป็น chunk) → ทำ exclude เอง
// ไม่มีชนิดที่ต้องกันใน run → fillBlocks ทั้งก้อน (เร็ว); มี → ไล่ทีละ cell "ข้าม" cell ที่กัน
// (ไม่ overwrite cell ที่กัน → ไม่ re-trigger onPlace ของโต๊ะซ้ำ). target: string(เช่น 'minecraft:air') หรือ BlockPermutation
function* fillBlocksExceptGen(dim, from, to, target, excludeTypes) {
  const vol = new BlockVolume(from, to);
  let hasProtected = false;
  try { // getBlocks blockFilter ยังปกติใน 26.40 (เฉพาะ fillBlocks ที่เสีย)
    const found = dim.getBlocks(vol, { includeTypes: excludeTypes }, true);
    for (const _ of found.getBlockLocationIterator()) { hasProtected = true; break; }
  } catch (e) { hasProtected = false; }

  if (!hasProtected) {
    let ok = false;
    try { dim.fillBlocks(vol, target); ok = true; } catch (e) { ok = false; }
    if (ok) { yield; return; } // ok → จบ; throw (เช่น chunk ยังไม่โหลด) → ตกไป per-cell
  }

  const ex = new Set(excludeTypes);
  const isStr = typeof target === 'string';
  for (let y = from.y; y <= to.y; y++)
    for (let z = from.z; z <= to.z; z++)
      for (let x = from.x; x <= to.x; x++) {
        const b = dim.getBlock({ x, y, z });
        if (b && !ex.has(b.typeId)) { try { isStr ? b.setType(target) : b.setPermutation(target); } catch (e) { } }
        yield;
      }
}

function _placeFloorStructureLoaded(entry, name, dim, origin, rot, isPreview, onComplete, chestSink) {
  const { meta, palette, runs } = entry;
  const sizeX = meta.size[0], sizeY = meta.size[1], sizeZ = meta.size[2];
  const marker = meta.marker;

  const usePalette = isPreview ? createPreviewPalette(palette) : palette;

  let offsetX = 0, offsetY = 0, offsetZ = 0;
  if (marker) {
    const rotatedMarker = rotatePoint(marker[0], marker[2], rot, sizeX, sizeZ);
    offsetX = Math.floor(-rotatedMarker.x);
    offsetY = Math.floor(-marker[1]);
    offsetZ = Math.floor(-rotatedMarker.z);
  }

  const getBuildParticle = world.getDynamicProperty('ots_hotem:setting_build_particle') ?? true;
  const baseQuadrants = divideStructureIntoQuadrants(runs, sizeX, sizeZ);

  // Generator: place a single floor-structure quadrant, yielding per work unit
  function* placeFloorQuadrantGen(quadrantRuns) {
    for (const [pid, arr] of quadrantRuns) {
      if (pid >= usePalette.length) continue;
      if (palette[pid] && palette[pid].n === 'minecraft:emerald_block') continue;
      if (palette[pid] && palette[pid].n === 'ots_hotem:villager_block') continue;

      const isConstruction = palette[pid] && (palette[pid].n === 'ots_hotem:construction_fence' || palette[pid].n === 'ots_hotem:preview_dirt' || palette[pid].n === 'ots_hotem:preview_hard_block' || palette[pid].n === 'ots_hotem:preview_lantern');
      const isTrappedChest = palette[pid] && palette[pid].n === 'minecraft:trapped_chest';
      const isAir = !isConstruction && usePalette[pid] && usePalette[pid].n === 'minecraft:air';
      const perm = isAir ? null : getPermFor(pid, (isPreview && isConstruction) ? palette : usePalette, rot, false);

      for (let i = 0; i < arr.length; i += 6) {
        const p0 = rotatePoint(arr[i], arr[i + 2], rot, sizeX, sizeZ);
        const p1 = rotatePoint(arr[i + 3], arr[i + 5], rot, sizeX, sizeZ);
        const x0 = Math.floor(origin.x + Math.min(p0.x, p1.x) + offsetX);
        const z0 = Math.floor(origin.z + Math.min(p0.z, p1.z) + offsetZ);
        const x1 = Math.floor(origin.x + Math.max(p0.x, p1.x) + offsetX);
        const z1 = Math.floor(origin.z + Math.max(p0.z, p1.z) + offsetZ);
        const y0 = Math.floor(origin.y + arr[i + 1] + offsetY);
        const y1 = Math.floor(origin.y + arr[i + 4] + offsetY);

        if (isTrappedChest) {
          if (chestSink) {
            const rotatedStates = rotateStates(palette[pid], rot);
            chestSink.push({ x: x0, y: y0, z: z0, dir: rotatedStates["minecraft:cardinal_direction"] ?? "north" });
          }
          const b = dim.getBlock({ x: x0, y: y0, z: z0 });
          if (b) {
            if (isPreview) {
              try { b.setType('minecraft:air'); } catch (e) { }
            } else {
              const chestDir = palette[pid].s?.["minecraft:cardinal_direction"] ?? "north";
              const tempPalette = [{ "n": "ots_hotem:plot_table", "s": { "minecraft:cardinal_direction": chestDir } }];
              const plotPerm = getPermFor(0, tempPalette, rot, false);
              b.setPermutation(plotPerm);
            }
          }
          yield;
        } else if (isAir) {
          if (isPreview) {
            // 26.40: เลี่ยง fillBlocks blockFilter → เคลียร์เป็น air ยกเว้นโต๊ะ/preview block (clear above the floor)
            yield* fillBlocksExceptGen(dim, { x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }, 'minecraft:air', [
              'ots_hotem:builder_table', 'ots_hotem:plot_table',
              'ots_hotem:construction_block', 'ots_hotem:construction_fence',
              'ots_hotem:preview_dirt', 'ots_hotem:preview_hard_block', 'ots_hotem:preview_lantern'
            ]);
          }
        } else {
          // 26.40: เลี่ยง fillBlocks blockFilter → วาง solid ยกเว้น cell ที่เป็นโต๊ะ (กัน floor ทับ/ลบ builder_table & plot_table)
          yield* fillBlocksExceptGen(dim, { x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }, perm, ['ots_hotem:builder_table', 'ots_hotem:plot_table']);

          for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
            if (Math.random() < 0.015) {
              try {
                if (getBuildParticle) dim.spawnParticle('ots_hotem:consite_smoke', { x: x, y: y0 + 0.5, z: z });
              } catch (e) { }
            }
          }
        }
      }
    }
  }

  system.runJob((function* () {
    for (let q = 0; q < 4; q++) {
      yield* placeFloorQuadrantGen(baseQuadrants[q]);
    }
    if (onComplete) onComplete();
  })());
}

export { placeStructurePreview, placeFloorStructure, EXPAND_FLOOR_PARTS };