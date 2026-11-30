import { EquipmentSlot, ItemTypes, system, world } from "@minecraft/server";
import { BUILD_NS, CHESTS, SKIP, cache, key, loading } from "./config.js";
import { buildCode, standState } from "./stands.js";
import { STRUCT } from "./info.js";

export function* readStructure(build) {
  const srcs = [{ s: world.structureManager.get(build.id), o: { x: 0, y: 0, z: 0 } }];
  if (srcs.some(t => !t.s)) {
    cache.set(build.id, null);
    return;
  }
  const size = srcs[0].s.size;
  const { x: sx, y: sy, z: sz } = size;
  const list = [];
  for (const { s, o } of srcs) {
    const ps = s.size;
    for (let y = 0; y < ps.y; y++) {
      for (let x = 0; x < ps.x; x++) {
        for (let z = 0; z < ps.z; z++) {
          const p = s.getBlockPermutation({ x, y, z });
          if (p && !SKIP.has(p.type.id)) list.push({ x: x + o.x, y: y + o.y, z: z + o.z, p });
        }
        yield;
      }
    }
  }
  const map = new Map();
  for (const b of list) map.set(key(b.x, b.y, b.z), b);
  for (const b of list) {
    const st = b.p.getAllStates();
    if (st["upper_block_bit"] === true || st["head_piece_bit"] === true) {
      b.second = true;
      continue;
    }
    let other;
    if (st["upper_block_bit"] === false) {
      other = map.get(key(b.x, b.y + 1, b.z));
    } else if (st["head_piece_bit"] === false) {
      other = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dz]) => map.get(key(b.x + dx, b.y, b.z + dz)))
        .find(n => n && n.p.type.id === b.p.type.id && n.p.getAllStates()["head_piece_bit"] === true);
    }
    if (other && other.p.type.id === b.p.type.id) {
      b.pair = other;
      other.owner = b;
    }
  }
  for (const b of list) {
    if (!CHESTS.has(b.p.type.id) || b.pair || b.second) continue;
    const face = b.p.getAllStates()["minecraft:cardinal_direction"];
    const steps = face === "north" || face === "south" ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
    for (const [dx, dz] of steps) {
      const n = map.get(key(b.x + dx, b.y, b.z + dz));
      if (!n || n.pair || n.second || n.p.type.id !== b.p.type.id) continue;
      if (n.p.getAllStates()["minecraft:cardinal_direction"] !== face) continue;
      b.pair = n;
      b.pairCost = 2;
      n.owner = b;
      n.second = true;
      break;
    }
  }
  for (const b of list) {
    if (b.second && !b.owner) b.second = false;
  }
  const pu = sx / 2 + 0.5;
  let pv = sz / 2 + 0.5;
  if ((sx - sz) % 2) pv += 0.5;
  cache.set(build.id, { size, list, map, pu, pv, cx: Math.floor(pu), cz: Math.floor(pv) });
}

export function blocksOf(build) {
  if (cache.has(build.id)) return cache.get(build.id);
  if (!loading.has(build.id)) {
    loading.add(build.id);
    system.runJob(readStructure(build));
  }
  return null;
}

export function equipped(stand, slot) {
  try {
    const eq = stand.getComponent("minecraft:equippable");
    if (eq) return eq.getEquipment(slot)?.typeId ?? null;
  } catch (e) {}
  return undefined;
}

export const known = new Map();
export const knownAt = new Map();

export function structureId(item) {
  if (STRUCT[item]) return STRUCT[item];
  return BUILD_NS + item.replace(/^minecraft:/, "").replace(":", ".");
}

export let candidates = null;
export let scanning = false;

export function* scanItems() {
  const found = [];
  for (const t of ItemTypes.getAll()) {
    try {
      if (world.structureManager.get(structureId(t.id))) found.push(t.id);
    } catch (e) {}
    yield;
  }
  for (const id of found) known.set(id, true);
  candidates = found;
}

export function addCandidate(id) {
  known.delete(id);
  if (candidates && !candidates.includes(id)) candidates.push(id);
}

export function startScan() {
  if (scanning) return;
  scanning = true;
  system.runJob(scanItems());
}

export const handCache = new Map();
export const HAND_TICKS = 10;
const HAND_GRACE = 400;
let handStart = -1;

export function handLoading() {
  return !candidates || handStart < 0 || system.currentTick - handStart < HAND_GRACE;
}

export function handItem(stand) {
  const id = equipped(stand, EquipmentSlot.Mainhand);
  if (id !== undefined) return id;
  if (!candidates) {
    startScan();
    return null;
  }
  const now = system.currentTick;
  const c = handCache.get(stand.id);
  if (c && now - c.t < HAND_TICKS) return c.item;
  let item = null;
  for (const id of candidates) {
    try {
      const r = stand.runCommand("testfor @s[hasitem={item=" + id + ",location=slot.weapon.mainhand}]");
      if (r.successCount > 0) {
        item = id;
        break;
      }
    } catch (e) {}
  }
  if (handStart < 0) handStart = now;
  if (!item && now - handStart < HAND_GRACE) {
    try {
      const code = stand.getProperty("bmp:b");
      if (code) item = candidates.find(id => buildCode(id) === code) || null;
    } catch (e) {}
  }
  handCache.set(stand.id, { item, t: now });
  return item;
}

export function buildOf(stand) {
  const item = handItem(stand) || standState(stand).b || null;
  if (!item) return null;
  if (!known.has(item) || (known.get(item) === false && system.currentTick - (knownAt.get(item) || 0) > 100)) {
    let ok = false;
    try {
      ok = !!world.structureManager.get(structureId(item));
    } catch (e) {}
    known.set(item, ok);
    knownAt.set(item, system.currentTick);
  }
  return known.get(item) ? { id: structureId(item), item } : null;
}
