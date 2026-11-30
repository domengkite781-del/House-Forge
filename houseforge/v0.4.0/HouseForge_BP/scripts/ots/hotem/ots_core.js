import { world, system, BlockTypes, BlockPermutation, BlockVolume } from '@minecraft/server';
import { STRUCTS, loadStructurePayload } from './main.js';
import { blockFloatTypes } from './vanilla_blocks.js';

// ==================== CONFIGURATION SETTINGS ====================
const BUILD_TICK = {
  delay: 1, // default: 3
};

// Minecraft Script API Direction enum mapping
const DIRECTION_STRINGS = {
  NORTH: 'north', SOUTH: 'south', EAST: 'east', WEST: 'west', UP: 'up', DOWN: 'down'
};

const DIRECTION_NUMERIC = {
  DOWN: 0, UP: 1, NORTH: 2, SOUTH: 3, WEST: 4, EAST: 5
};

// Clockwise rotation sequence for cardinal directions
const CARDINAL_ROTATION_ORDER = [
  DIRECTION_STRINGS.NORTH,
  DIRECTION_STRINGS.WEST,
  DIRECTION_STRINGS.SOUTH,
  DIRECTION_STRINGS.EAST
];

const NUMERIC_ROTATION_ORDER = [
  DIRECTION_NUMERIC.NORTH,
  DIRECTION_NUMERIC.WEST,
  DIRECTION_NUMERIC.SOUTH,
  DIRECTION_NUMERIC.EAST
];

function rotateCardinalDirection(direction, rotationSteps) {
  if (!direction) return direction;

  // Handle string directions
  if (typeof direction === 'string') {
    if (direction === DIRECTION_STRINGS.UP || direction === DIRECTION_STRINGS.DOWN) {
      return direction; // Up/Down don't rotate
    }

    const index = CARDINAL_ROTATION_ORDER.indexOf(direction);
    if (index === -1) return direction;

    const newIndex = (index + rotationSteps) % 4;
    return CARDINAL_ROTATION_ORDER[newIndex];
  }

  // Handle numeric directions
  if (typeof direction === 'number') {
    if (direction === DIRECTION_NUMERIC.UP || direction === DIRECTION_NUMERIC.DOWN) {
      return direction; // Up/Down don't rotate
    }

    const index = NUMERIC_ROTATION_ORDER.indexOf(direction);
    if (index === -1) return direction;

    const newIndex = (index + rotationSteps) % 4;
    return NUMERIC_ROTATION_ORDER[newIndex];
  }

  return direction;
}

function rotatePoint(x, z, rotationDegrees, sizeX, sizeZ) {
  // Based on StructureRotation enumeration: None, Rotate90, Rotate180, Rotate270
  // Rotation is clockwise around Y-axis
  switch (rotationDegrees) {
    case 90:  // Rotate90
      return { x: z, y: 0, z: sizeX - 1 - x };
    case 180: // Rotate180
      return { x: sizeX - 1 - x, y: 0, z: sizeZ - 1 - z };
    case 270: // Rotate270
      return { x: sizeZ - 1 - z, y: 0, z: x };
    default:  // None
      return { x, y: 0, z };
  }
}

function rotateDirection16(direction, rotationSteps) {
  // 16-step rotations for banners, signs etc. (22.5 degrees per step)
  // 4 steps = 90 degrees
  const normalizedSteps = ((rotationSteps % 4) + 4) % 4;
  return ((direction + normalizedSteps * 4) % 16);
}

function rotatePillarAxis(axis, rotationSteps) {
  if (!axis || axis === 'y') return axis; // Y-axis doesn't rotate

  // Only rotate on 90/270 degree rotations (odd number of steps)
  if (rotationSteps % 2 === 0) return axis;

  // Swap X and Z axes
  if (axis === 'x') return 'z';
  if (axis === 'z') return 'x';
  return axis;
}

function rotateStates(p, rotationDegrees) {
  const rotationSteps = Math.floor((rotationDegrees / 90) % 4);
  if (rotationSteps === 0) return p.s || {};

  const states = Object.assign({}, p.s || {});
  const blockType = p.n || '';

  // ==================== STRING CARDINAL / FACING DIRECTIONS ====================

  // minecraft:cardinal_direction (String: north, south, east, west)
  // Used by: most newer blocks with horizontal facing (furnaces, carved pumpkins, etc.)
  if (states['minecraft:cardinal_direction']) {
    states['minecraft:cardinal_direction'] = rotateCardinalDirection(states['minecraft:cardinal_direction'], rotationSteps);
  }

  // cardinal_direction without prefix (String: north, south, east, west)
  if (typeof states['cardinal_direction'] === 'string') {
    states['cardinal_direction'] = rotateCardinalDirection(states['cardinal_direction'], rotationSteps);
  }

  // minecraft:facing_direction (String: north, south, east, west, up, down)
  // Used by: pistons, observers, end_rod, shulker_box, etc.
  if (states['minecraft:facing_direction']) {
    states['minecraft:facing_direction'] = rotateCardinalDirection(states['minecraft:facing_direction'], rotationSteps);
  }

  // facing_direction (String or Numeric)
  // String: (down, up, north, south, east, west) - buttons, dispensers, droppers, etc.
  // Numeric: (0=down, 1=up, 2=north, 3=south, 4=west, 5=east) - legacy format
  if (states['facing_direction'] !== undefined) {
    states['facing_direction'] = rotateCardinalDirection(states['facing_direction'], rotationSteps);
  }

  // minecraft:block_face (String: down, up, north, south, east, west)
  // Used by: newer blocks indicating which face they were placed on
  if (typeof states['minecraft:block_face'] === 'string') {
    states['minecraft:block_face'] = rotateCardinalDirection(states['minecraft:block_face'], rotationSteps);
  }

  // block_face without prefix (String: down, up, north, south, east, west)
  if (typeof states['block_face'] === 'string') {
    states['block_face'] = rotateCardinalDirection(states['block_face'], rotationSteps);
  }

  // ==================== DIRECTION (Integer 0-3) ====================
  // Used by: doors, fence gates, trapdoors, anvils, beds, bells, campfires, carved pumpkins,
  //          cocoa, chemistry tables, end portal frames, lecterns, looms, comparators, repeaters,
  //          trip wire hooks, etc.

  if (typeof states['direction'] === 'number') {
    if (blockType.includes('trapdoor')) {
      // Trapdoors use: 0=north, 1=south, 2=east, 3=west
      const trapdoorMap = [2, 3, 5, 4]; // Convert to Direction enum values (N->2, S->3, E->5, W->4)
      const trapdoorRevMap = [null, null, 0, 1, 3, 2]; // Convert back (2->0:N, 3->1:S, 4->3:W, 5->2:E)
      const standardDir = trapdoorMap[states['direction']];
      if (standardDir !== undefined) {
        const rotatedDir = rotateCardinalDirection(standardDir, rotationSteps);
        states['direction'] = trapdoorRevMap[rotatedDir] ?? states['direction'];
      }
    } else {
      // Standard direction mapping: 0=south, 1=west, 2=north, 3=east
      // Used by: doors, fence gates, anvils, beds, bells, campfires, carved pumpkins,
      //          cocoa, end portal frames, lecterns, looms, comparators, repeaters, trip wire hooks
      const standardMap = [3, 4, 2, 5]; // Convert to Direction enum values (S->3, W->4, N->2, E->5)
      const standardRevMap = [null, null, 2, 0, 1, 3]; // Convert back (2->2:N, 3->0:S, 4->1:W, 5->3:E)
      const standardDir = standardMap[states['direction']];
      if (standardDir !== undefined) {
        const rotatedDir = rotateCardinalDirection(standardDir, rotationSteps);
        states['direction'] = standardRevMap[rotatedDir] ?? states['direction'];
      }
    }
  }

  // ==================== WEIRDO_DIRECTION (Integer 0-3) ====================
  // Used by: stairs (all types), trapdoors (all types)

  if (typeof states['weirdo_direction'] === 'number') {
    if (blockType.includes('stairs')) {
      // Stairs use: 0=east, 1=west, 2=south, 3=north
      const stairsMap = [5, 4, 3, 2]; // Convert to Direction enum values (E->5, W->4, S->3, N->2)
      const stairsRevMap = [null, null, 3, 2, 1, 0]; // Convert back (2->3:N, 3->2:S, 4->1:W, 5->0:E)
      const standardDir = stairsMap[states['weirdo_direction']];
      if (standardDir !== undefined) {
        const rotatedDir = rotateCardinalDirection(standardDir, rotationSteps);
        states['weirdo_direction'] = stairsRevMap[rotatedDir] ?? states['weirdo_direction'];
      }
    } else {
      // Standard weirdo_direction: 0=north, 1=east, 2=south, 3=west
      // Used by: trapdoors with weirdo_direction
      const weirdoMap = [2, 5, 3, 4]; // Convert to Direction enum values (N->2, E->5, S->3, W->4)
      const weirdoRevMap = [null, null, 0, 2, 3, 1]; // Convert back (2->0:N, 3->2:S, 4->3:W, 5->1:E)
      const standardDir = weirdoMap[states['weirdo_direction']];
      if (standardDir !== undefined) {
        const rotatedDir = rotateCardinalDirection(standardDir, rotationSteps);
        states['weirdo_direction'] = weirdoRevMap[rotatedDir] ?? states['weirdo_direction'];
      }
    }
  }

  // ==================== TORCH FACING DIRECTION ====================
  // torch_facing_direction (String: unknown, west, east, north, south, top)
  // Used by: torch, soul_torch, redstone_torch, colored_torch, underwater_torch, unlit_redstone_torch
  if (typeof states['torch_facing_direction'] === 'string') {
    const dir = states['torch_facing_direction'];
    if (dir === 'north' || dir === 'south' || dir === 'east' || dir === 'west') {
      states['torch_facing_direction'] = rotateCardinalDirection(dir, rotationSteps);
    }
    // "top" and "unknown" don't rotate
  }

  // ==================== LEVER DIRECTION ====================
  // lever_direction (String: down_east_west, east, west, south, north, up_north_south, up_east_west, down_north_south)
  // Used by: lever
  if (typeof states['lever_direction'] === 'string') {
    const dir = states['lever_direction'];
    // Simple cardinal directions rotate normally
    if (dir === 'east' || dir === 'west' || dir === 'south' || dir === 'north') {
      states['lever_direction'] = rotateCardinalDirection(dir, rotationSteps);
    } else if (rotationSteps % 2 === 1) {
      // Compound directions: axis swaps on 90°/270° rotations
      const leverAxisSwap = {
        'down_east_west': 'down_north_south',
        'down_north_south': 'down_east_west',
        'up_north_south': 'up_east_west',
        'up_east_west': 'up_north_south'
      };
      if (leverAxisSwap[dir]) {
        states['lever_direction'] = leverAxisSwap[dir];
      }
    }
  }

  // orientation (String: "<cardinal>_up" / "up_<cardinal>" / "down_<cardinal>")
  // Used by: crafter. Rotate the cardinal token, keep the up/down token.
  if (typeof states['orientation'] === 'string' && states['orientation'].includes('_')) {
    states['orientation'] = states['orientation'].split('_')
      .map(tok => (tok === 'north' || tok === 'south' || tok === 'east' || tok === 'west')
        ? rotateCardinalDirection(tok, rotationSteps) : tok)
      .join('_');
  }

  // ==================== 16-STEP DIRECTIONS ====================

  // ground_sign_direction (Integer: 0-15, 22.5° per step)
  // Used by: all standing signs (oak, spruce, birch, jungle, acacia, dark_oak, mangrove, crimson, warped, bamboo, cherry)
  if (typeof states['ground_sign_direction'] === 'number') {
    states['ground_sign_direction'] = rotateDirection16(states['ground_sign_direction'], rotationSteps);
  }

  // rotation (Integer: 0-15)
  // Used by: jigsaw blocks, skulls, heads
  if (typeof states['rotation'] === 'number') {
    states['rotation'] = rotateDirection16(states['rotation'], rotationSteps);
  }

  // ==================== AXIS ROTATION ====================

  // pillar_axis (String: x, y, z)
  // Used by: basalt, bone_block, chain, logs (all types), stems (crimson/warped), hyphae, polished_basalt,
  //          muddy_mangrove_roots, stripped variants, purpur_pillar, quartz_pillar, deepslate
  if (states['pillar_axis']) {
    states['pillar_axis'] = rotatePillarAxis(states['pillar_axis'], rotationSteps);
  }

  // portal_axis (String: unknown, x, z)
  // Used by: portal (nether portal blocks)
  if (states['portal_axis']) {
    states['portal_axis'] = rotatePillarAxis(states['portal_axis'], rotationSteps);
  }

  // ==================== CORAL DIRECTIONS ====================

  // coral_fan_direction (Integer: 0, 1) — axis-based, only 2 values
  // Used by: coral_fan, coral_fan_dead
  // 0 = east-west alignment, 1 = north-south alignment
  // On 90°/270° (odd steps): swap axis
  if (typeof states['coral_fan_direction'] === 'number') {
    if (rotationSteps % 2 === 1) {
      states['coral_fan_direction'] = states['coral_fan_direction'] === 0 ? 1 : 0;
    }
  }

  // coral_direction (Integer: 0-3)
  // Used by: coral_fan_hang, coral_fan_hang2, coral_fan_hang3
  // Mapping: 0=south, 1=west, 2=north, 3=east (same as standard direction)
  if (typeof states['coral_direction'] === 'number') {
    const coralDirMap = [3, 4, 2, 5]; // Convert to Direction enum (S->3, W->4, N->2, E->5)
    const coralDirRevMap = [null, null, 2, 0, 1, 3]; // Convert back (2->2:N, 3->0:S, 4->1:W, 5->3:E)
    const standardDir = coralDirMap[states['coral_direction']];
    if (standardDir !== undefined) {
      const rotatedDir = rotateCardinalDirection(standardDir, rotationSteps);
      states['coral_direction'] = coralDirRevMap[rotatedDir] ?? states['coral_direction'];
    }
  }

  // ==================== BITMASK DIRECTIONS ====================

  // vine_direction_bits (Integer: 0-15, 4-bit bitmask)
  // Used by: vine
  // Bit 0 = south, Bit 1 = west, Bit 2 = north, Bit 3 = east
  // Bit order S(0)->W(1)->N(2)->E(3) follows rotation order, so right-rotate by steps
  if (typeof states['vine_direction_bits'] === 'number') {
    const bits = states['vine_direction_bits'] & 0xF;
    const k = rotationSteps;
    let newBits = 0;
    for (let i = 0; i < 4; i++) {
      if (bits & (1 << ((i + k) % 4))) newBits |= (1 << i);
    }
    states['vine_direction_bits'] = newBits;
  }

  // multi_face_direction_bits (Integer: 0-63, 6-bit bitmask)
  // Used by: glow_lichen, sculk_vein
  // Bit 0 = down, Bit 1 = up, Bit 2 = north, Bit 3 = south, Bit 4 = west, Bit 5 = east
  // Only rotate horizontal faces (bits 2-5), keep vertical (bits 0-1)
  if (typeof states['multi_face_direction_bits'] === 'number') {
    const bits = states['multi_face_direction_bits'];
    const verticalBits = bits & 0x3; // down + up (bits 0-1)

    // Extract horizontal faces in cardinal rotation order [N, W, S, E]
    const cardinalBitPos = [2, 4, 3, 5]; // bit positions: N=2, W=4, S=3, E=5
    const oldCardinal = cardinalBitPos.map(pos => (bits >> pos) & 1);

    let newHorizontalBits = 0;
    for (let i = 0; i < 4; i++) {
      const src = ((i - rotationSteps) % 4 + 4) % 4;
      if (oldCardinal[src]) {
        newHorizontalBits |= (1 << cardinalBitPos[i]);
      }
    }
    states['multi_face_direction_bits'] = verticalBits | newHorizontalBits;
  }

  // ==================== HUGE MUSHROOM BITS ====================
  // huge_mushroom_bits (Integer: 0-15)
  // Used by: brown_mushroom_block, red_mushroom_block
  // Values 1-9 represent directional cap faces (top-down grid):
  //   7(SW) 8(S) 9(SE)     N
  //   4(W)  5(C) 6(E)      ↑
  //   1(NW) 2(N) 3(NE)
  // Values 0, 10-15 are non-directional (all pores, stem, all cap)
  if (typeof states['huge_mushroom_bits'] === 'number') {
    const val = states['huge_mushroom_bits'];
    if (val >= 1 && val <= 9 && val !== 5) {
      // Each array: [after 1 step, after 2 steps, after 3 steps]
      // Rotation: N→W, W→S, S→E, E→N
      const mushroomRotation = {
        1: [7, 9, 3],  // NW → SW → SE → NE
        2: [4, 8, 6],  // N  → W  → S  → E
        3: [1, 7, 9],  // NE → NW → SW → SE
        4: [8, 6, 2],  // W  → S  → E  → N
        6: [2, 4, 8],  // E  → N  → W  → S
        7: [9, 3, 1],  // SW → SE → NE → NW
        8: [6, 2, 4],  // S  → E  → N  → W
        9: [3, 1, 7],  // SE → NE → NW → SW
      };
      if (mushroomRotation[val]) {
        states['huge_mushroom_bits'] = mushroomRotation[val][rotationSteps - 1];
      }
    }
    // val 0, 5, 10-15: center/stem/all-cap — no rotation needed
  }

  // ==================== AUTO-CONNECTING BLOCK CLEANUP ====================

  // Rotate rail_direction so rails keep their shape under structure rotation.
  // Single 90° step map in N->W->S->E order (matches rotateCardinalDirection).
  // Used by: rail (0-9), powered_rail/detector_rail/activator_rail (0-5).
  if (blockType.includes('rail') && typeof states['rail_direction'] === 'number') {
    const RAIL_STEP = [1, 0, 4, 5, 3, 2, 9, 6, 7, 8];
    const steps = ((rotationSteps % 4) + 4) % 4;
    let rd = states['rail_direction'];
    for (let s = 0; s < steps; s++) rd = RAIL_STEP[rd] ?? rd;
    states['rail_direction'] = rd;
  }

  // Remove wall connection states so they recalculate based on neighbors
  // Used by: all wall variants (cobblestone, blackstone, deepslate, etc.)
  for (const key of Object.keys(states)) {
    if (key.startsWith('wall_connection_type_') || key === 'wall_post_bit') {
      delete states[key];
    }
  }

  // ==================== CATCH-ALL ====================
  // Handle any remaining string properties with cardinal direction values
  // that weren't explicitly handled above (safety net for unknown/future states)
  const handledStringStates = new Set([
    'minecraft:cardinal_direction', 'cardinal_direction',
    'minecraft:facing_direction', 'facing_direction',
    'minecraft:block_face', 'block_face',
    'torch_facing_direction',
    'lever_direction',
    'pillar_axis', 'portal_axis',
    'orientation'
  ]);

  for (const [key, value] of Object.entries(states)) {
    if (typeof value === 'string' &&
      (value === 'north' || value === 'south' || value === 'east' || value === 'west') &&
      !handledStringStates.has(key)) {
      states[key] = rotateCardinalDirection(value, rotationSteps);
    }
  }

  return states;
}

// 26.50: states the game computes from neighbors (names from mojang-blocks.json)
// panes/bars/fences/trip_wire → minecraft:connection_*, stairs → minecraft:corner, walls → wall_connection_type_*
const AUTO_CONNECT_STATES = ['minecraft:connection_north', 'minecraft:corner', 'wall_connection_type_north'];

const PERM_CACHE = new WeakMap();
function getPermFor(pid, paletteParam, rot, waterlogged = false) {
  const steps = (((rot / 90) | 0) % 4 + 4) % 4;
  const ckey = steps + '|' + (waterlogged ? '1' : '0') + '|' + pid;
  let cache = PERM_CACHE.get(paletteParam); if (!cache) { cache = new Map(); PERM_CACHE.set(paletteParam, cache); }
  if (cache.has(ckey)) return cache.get(ckey);
  const p = paletteParam[pid]; // Use the parameter, not global variable
  const rotated = rotateStates(p, rot);
  let perm;
  try { perm = BlockPermutation.resolve(p.n, rotated); } catch (e) {
    const t = BlockTypes.get(p.n);
    if (!t) throw new Error('Unknown block type: ' + p.n);
    perm = t.createDefaultBlockPermutation();
    for (const [k, v] of Object.entries(rotated)) { try { perm = perm.withState(k, v); } catch { } }
  }
  if (waterlogged) {
    try { perm = perm.withState('waterlogged', true); } catch { try { perm = perm.withState('waterlogged_bit', true); } catch { } }
  }
  cache.set(ckey, perm); return perm;
}

function resolveWaterPerm(waterStates) {
  try { return BlockPermutation.resolve('minecraft:water', waterStates); } catch { }
  const t = BlockTypes.get('minecraft:water');
  if (t) {
    let wp = t.createDefaultBlockPermutation();
    for (const [k, v] of Object.entries(waterStates)) { try { wp = wp.withState(k, v); } catch { } }
    return wp;
  }
  return null;
}

// Divide structure placement into 4 quadrants for performance optimization
function divideStructureIntoQuadrants(runs, sizeX, sizeZ) {
  const quadrants = [[], [], [], []]; // [Q1-Red, Q2-Yellow, Q3-Green, Q4-Blue]
  const halfX = Math.floor(sizeX / 2);
  const halfZ = Math.floor(sizeZ / 2);

  for (const [pid, arr] of runs) {
    const q1_runs = [], q2_runs = [], q3_runs = [], q4_runs = [];

    for (let i = 0; i < arr.length; i += 6) {
      const x0 = arr[i], z0 = arr[i + 2];
      const x1 = arr[i + 3], z1 = arr[i + 5];

      // Determine which quadrant(s) this run belongs to
      const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
      const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);

      // Check intersection with each quadrant
      // Q1 (Red): Front-Right [0 to halfX, 0 to halfZ]
      if (minX < halfX && minZ < halfZ) {
        const clampedRun = [
          Math.max(minX, 0), arr[i + 1], Math.max(minZ, 0),
          Math.min(maxX, halfX - 1), arr[i + 4], Math.min(maxZ, halfZ - 1)
        ];
        if (clampedRun[0] <= clampedRun[3] && clampedRun[2] <= clampedRun[5]) {
          q1_runs.push(...clampedRun);
        }
      }

      // Q2 (Yellow): Back-Right [halfX to sizeX, 0 to halfZ]
      if (maxX >= halfX && minZ < halfZ) {
        const clampedRun = [
          Math.max(minX, halfX), arr[i + 1], Math.max(minZ, 0),
          Math.min(maxX, sizeX - 1), arr[i + 4], Math.min(maxZ, halfZ - 1)
        ];
        if (clampedRun[0] <= clampedRun[3] && clampedRun[2] <= clampedRun[5]) {
          q2_runs.push(...clampedRun);
        }
      }

      // Q3 (Green): Front-Left [0 to halfX, halfZ to sizeZ]
      if (minX < halfX && maxZ >= halfZ) {
        const clampedRun = [
          Math.max(minX, 0), arr[i + 1], Math.max(minZ, halfZ),
          Math.min(maxX, halfX - 1), arr[i + 4], Math.min(maxZ, sizeZ - 1)
        ];
        if (clampedRun[0] <= clampedRun[3] && clampedRun[2] <= clampedRun[5]) {
          q3_runs.push(...clampedRun);
        }
      }

      // Q4 (Blue): Back-Left [halfX to sizeX, halfZ to sizeZ]
      if (maxX >= halfX && maxZ >= halfZ) {
        const clampedRun = [
          Math.max(minX, halfX), arr[i + 1], Math.max(minZ, halfZ),
          Math.min(maxX, sizeX - 1), arr[i + 4], Math.min(maxZ, sizeZ - 1)
        ];
        if (clampedRun[0] <= clampedRun[3] && clampedRun[2] <= clampedRun[5]) {
          q4_runs.push(...clampedRun);
        }
      }
    }

    // Add runs to respective quadrants if they contain data
    if (q1_runs.length > 0) quadrants[0].push([pid, new Int32Array(q1_runs)]);
    if (q2_runs.length > 0) quadrants[1].push([pid, new Int32Array(q2_runs)]);
    if (q3_runs.length > 0) quadrants[2].push([pid, new Int32Array(q3_runs)]);
    if (q4_runs.length > 0) quadrants[3].push([pid, new Int32Array(q4_runs)]);
  }

  return quadrants;
}

// Generator: place blocks for a single quadrant, yielding to system.runJob after each work unit
function* placeQuadrantGen(quadrantRuns, dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode) {
  const getBuildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') ?? 1;
  const getBuildParticle = world.getDynamicProperty('ots_hotem:setting_build_particle') ?? true;

  const doorAt = new Map(); // key "x,y,z" -> { perm, isUpper }
  const bannerAt = new Map(); // key "x,y,z" -> perm

  for (const [pid, arr] of quadrantRuns) {
    if (palette[pid] && palette[pid].n === 'minecraft:emerald_block') {
      continue; // Skip emerald blocks (markers)
    }
    if (mode === 'layer' && palette[pid] && blockFloatTypes.includes(palette[pid].n)) {
      continue; // Skip float blocks in layer mode (doors, lanterns, banners, etc.)
    }

    const isBed = palette[pid] && palette[pid].n === 'minecraft:bed';
    const isDoor = palette[pid] && palette[pid].n.endsWith('_door');
    const isBanner = palette[pid] && (palette[pid].n === 'minecraft:standing_banner' || palette[pid].n === 'minecraft:wall_banner');
    const isPistonArm = palette[pid] && (palette[pid].n === 'minecraft:piston_arm_collision' || palette[pid].n === 'minecraft:sticky_piston_arm_collision');
    const isVillagerBlockMarker = palette[pid] && palette[pid].n === 'ots_hotem:villager_block';

    if (isBed && palette[pid].s && palette[pid].s.head_piece_bit === false) {
      continue; // Skip bed foot
    }
    if (isPistonArm) {
      continue; // Skip piston arms (they are invisible and can cause suffocation if placed)
    }

    let perm = (isBed || isVillagerBlockMarker) ? null : getPermFor(pid, palette, rot, false);

    // Leaves decay fix block state
    if (perm && palette[pid].n.includes('leaves')) {
      try { perm = perm.withState('persistent_bit', true); } catch { }
      try { perm = perm.withState('update_bit', false); } catch { }
    }

    // Fix pass: auto-connecting block was already placed and connected by the layer pass — re-placing resets it to the palette default
    const keepPlaced = mode === 'fix' && perm && AUTO_CONNECT_STATES.some(k => k in perm.getAllStates());

    // For beds/doors: use runCommand setblock with rotated states (setPermutation is bugged for these)
    let cmdRotatedStates = null;
    if (isBed) {
      cmdRotatedStates = rotateStates(palette[pid], rot);
    }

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

      if (isBed) {
        // Place beds via runCommand setblock with rotated block states
        for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          try {
            dim.runCommand(`setblock ${x} ${y} ${z} minecraft:bed["direction"=${cmdRotatedStates.direction}, "head_piece_bit"=${cmdRotatedStates.head_piece_bit}, "occupied_bit"=${cmdRotatedStates.occupied_bit}]`);
          } catch { }
          yield;
        }
      } else if (isDoor) {
        const isUpper = palette[pid].s?.upper_block_bit === true;
        for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          doorAt.set(`${x},${y},${z}`, { perm, isUpper });
        }
      } else if (isBanner) {
        for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          bannerAt.set(`${x},${y},${z}`, perm);
        }
      } else if (isVillagerBlockMarker) {
        try {
          dim.fillBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), 'minecraft:air');
        } catch { }
        yield;
      } else if (keepPlaced) {
        for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          try {
            const b = dim.getBlock({ x, y, z });
            if (b && b.typeId !== palette[pid].n) b.setPermutation(perm); // only fill cells the layer pass missed
          } catch { }
          yield;
        }
      } else {
        try {
          dim.fillBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), perm);

          if (mode === 'layer' && palette[pid] && palette[pid].n !== 'minecraft:air') {
            if (Math.random() < (0.3 / getBuildSpeed)) {
              if (getBuildParticle) dim.spawnParticle('ots_hotem:consite_smoke', { x: x0, y: y0, z: z0 });
            }
            if (Math.random() < (0.3 / getBuildSpeed)) {
              if (getBuildParticle) dim.spawnParticle('ots_hotem:consite_smoke', { x: x1, y: y1, z: z1 });
            }
          }

          yield;
        } catch (e) {
          // Fallback per block if fillBlocks or permutation unsupported
          for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
            const b = dim.getBlock({ x, y, z });
            b?.setPermutation(perm);
            yield;
          }
        }
      }
    }
  }

  // Atomic door pass A: each (bottom, top) pair placed without yield between halves
  for (const [key, info] of doorAt) {
    if (info.isUpper) continue;
    const [xs, ys, zs] = key.split(',');
    const x = +xs, y = +ys, z = +zs;
    const topInfo = doorAt.get(`${x},${y + 1},${z}`);
    try {
      dim.getBlock({ x, y, z })?.setPermutation(info.perm);
      if (topInfo) dim.getBlock({ x, y: y + 1, z })?.setPermutation(topInfo.perm);
    } catch { }
    yield;
  }

  // Pass B: orphan upper halves (no matching bottom in this structure)
  for (const [key, info] of doorAt) {
    if (!info.isUpper) continue;
    const [xs, ys, zs] = key.split(',');
    const x = +xs, y = +ys, z = +zs;
    if (doorAt.has(`${x},${y - 1},${z}`)) continue;
    try { dim.getBlock({ x, y, z })?.setPermutation(info.perm); } catch { }
    yield;
  }

  // Banner pass: place after all non-banner blocks so the adjacent support is stable.
  for (const [key, perm] of bannerAt) {
    const [xs, ys, zs] = key.split(',');
    const x = +xs, y = +ys, z = +zs;
    try { dim.getBlock({ x, y, z })?.setPermutation(perm); } catch { }
    yield;
  }
}

// Generator: place overlay blocks for a single quadrant
function* placeQuadrantOverlayGen(quadrantRuns, dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode) {
  for (const [pid, arr] of quadrantRuns) {
    const p = palette[pid];
    if (mode === 'layer' && p && blockFloatTypes.includes(p.n)) {
      continue; // Skip float blocks in layer mode
    }
    const isWater = p && p.n === 'minecraft:water';
    const perm = isWater ? null : getPermFor(pid, palette, rot, false);
    for (let i = 0; i < arr.length; i += 6) {
      const p0 = rotatePoint(arr[i], arr[i + 2], rot, sizeX, sizeZ);
      const p1 = rotatePoint(arr[i + 3], arr[i + 5], rot, sizeX, sizeZ);
      const x0 = Math.floor(origin.x + Math.min(p0.x, p1.x) + offsetX);
      const z0 = Math.floor(origin.z + Math.min(p0.z, p1.z) + offsetZ);
      const x1 = Math.floor(origin.x + Math.max(p0.x, p1.x) + offsetX);
      const z1 = Math.floor(origin.z + Math.max(p0.z, p1.z) + offsetZ);
      const y0 = Math.floor(origin.y + arr[i + 1] + offsetY);
      const y1 = Math.floor(origin.y + arr[i + 4] + offsetY);
      if (isWater) {
        const wperm = resolveWaterPerm(p.s || {});
        for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          const b = dim.getBlock({ x, y, z });
          if (!b || !wperm) { yield; continue; }
          const tid = b.typeId;
          if (tid === 'minecraft:air' || tid === 'minecraft:cave_air' || tid === 'minecraft:void_air') {
            // Empty position: just place water
            try { b.setPermutation(wperm); } catch { }
          } else {
            // Block exists (e.g. slab from placeQuadrant): water -> slab approach
            // Save existing block, place water first (sets liquid layer), then re-place block
            const savedPerm = b.permutation;
            try {
              b.setPermutation(wperm);
              const b2 = dim.getBlock({ x, y, z });
              if (b2) b2.setPermutation(savedPerm);
            } catch { }
          }
          yield;
        }
      } else {
        try {
          dim.fillBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), perm);
          yield;
        } catch {
          for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
            dim.getBlock({ x, y, z })?.setPermutation(perm);
            yield;
          }
        }
      }
    }
  }
}

// Filter runs to only include blocks at a specific Y layer
function filterRunsByLayer(runs, targetY) {
  const result = [];
  for (const [pid, arr] of runs) {
    const layerRuns = [];
    for (let i = 0; i < arr.length; i += 6) {
      const y0 = arr[i + 1], y1 = arr[i + 4];
      if (targetY >= Math.min(y0, y1) && targetY <= Math.max(y0, y1)) {
        layerRuns.push(arr[i], targetY, arr[i + 2], arr[i + 3], targetY, arr[i + 5]);
      }
    }
    if (layerRuns.length > 0) {
      result.push([pid, new Int32Array(layerRuns)]);
    }
  }
  return result;
}

function placeStructure(name, dim, origin, rot = 0, mode = 'normal', goldOrigin = null, onComplete = null) {
  // Load payload lazily — only the structure actually being placed is parsed
  loadStructurePayload(name).then((entry) => {
    _placeStructureLoaded(entry, name, dim, origin, rot, mode, goldOrigin, onComplete);
  }).catch((e) => {
    //world.sendMessage(`§c[!] Failed to load structure:§r ${name}`);
  });
}

function _placeStructureLoaded(entry, name, dim, origin, rot, mode, goldOrigin, onComplete) {
  const { meta, palette, runs, overlay } = entry;
  const sizeX = meta.size[0], sizeY = meta.size[1], sizeZ = meta.size[2];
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

  if (mode === 'layer') {
    // Layer mode: one layer per phase; inter-layer delay preserved for animation UX
    let y = 0;
    function nextLayer() {
      const buildSpeed = world.getDynamicProperty('ots_hotem:setting_build_speed') ?? 1;
      if (y >= sizeY) {
        //world.sendMessage("§6Build Complete");
        //world.sendMessage("§6> Fixing blocks");
        // Fix pass runs as normal mode (single runJob over all quadrants)
        system.runTimeout(() => placeStructure(name, dim, origin, rot, 'fix', goldOrigin, onComplete), 20); // 1s delay for fix floating block
        return;
      }

      const baseLayer = filterRunsByLayer(runs, y);
      const overlayLayer = filterRunsByLayer(overlay, y);
      y++;

      system.runJob((function* () {
        if (baseLayer.length > 0) {
          yield* placeQuadrantGen(baseLayer, dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
        }
        if (overlayLayer.length > 0) {
          yield* placeQuadrantOverlayGen(overlayLayer, dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
        }
        system.runTimeout(nextLayer, (BUILD_TICK.delay * 4) / buildSpeed);
      })());
    }
    nextLayer();
  } else {
    // Normal mode: divide into 4 quadrants, run all under a single runJob so Bedrock scales work per tick
    const baseQuadrants = divideStructureIntoQuadrants(runs, sizeX, sizeZ);
    const overlayQuadrants = divideStructureIntoQuadrants(overlay, sizeX, sizeZ);

    system.runJob((function* () {
      for (let q = 0; q < 4; q++) {
        if (baseQuadrants[q].length > 0) {
          yield* placeQuadrantGen(baseQuadrants[q], dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
        }
        if (overlayQuadrants[q].length > 0) {
          yield* placeQuadrantOverlayGen(overlayQuadrants[q], dim, origin, rot, offsetX, offsetY, offsetZ, sizeX, sizeZ, palette, mode);
        }
      }
      //world.sendMessage("§6Build Complete");
      if (onComplete) onComplete();
    })());
  }
}

// Export core functions for use by features
export {
  STRUCTS,
  BUILD_TICK,
  getPermFor,
  placeStructure,
  rotatePoint,
  rotateStates,
  divideStructureIntoQuadrants
};