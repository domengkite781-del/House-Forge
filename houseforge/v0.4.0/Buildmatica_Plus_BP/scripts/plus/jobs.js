import { canEdit, lockText } from "./access.js";
import { areaAdd, areaRemove } from "./areas.js";
import { standBuild, toWorld, visible } from "./geometry.js";
import { airAt, countItem, flowLiquid, isDecor, isLiquid, lastBuild, saveUndoSpot, tryPlace, undoSpot } from "./placing.js";
import { StructureSaveMode, system, world } from "@minecraft/server";
import { sameBlock, saveStand, standState } from "./stands.js";
import { BUDGET_MS, INSTANT_PER_TICK, SCAN_STEP, tries } from "./config.js";
import { camOff, camOn, fade, jobs, nearestStand } from "./camera.js";
import { handItem } from "./structures.js";
import { BLOCK_ICONS, BLOCK_NAMES, PARTS } from "./info.js";
import { siblingsOf } from "./parts.js";
import { boxOf } from "./standcache.js";
import { holdArea, jobEnd, jobEndKind, jobEndStand, wholeScan } from "./progress.js";
import { summonPuff } from "./placer.js";
import { tightBox } from "./standcache.js";
import { showToast } from "./ui/hud.js";
import { addReport, clearReport, getReport, openReport } from "./report.js";
import { buildName, itemName, menuError, openMenu, placesFree } from "./menu.js";
import { wholeBox } from "./autobuild.js";
import { SOUNDS, SOUND_OF } from "../sounds.js";

export function worldPos(a, b) {
  const w = toWorld(a, b);
  return { x: w.x + 0.5, y: w.y + 0.5, z: w.z + 0.5 };
}

export function centerOf(a, blocks) {
  let x = 0, y = 0, z = 0, minY = Infinity, maxY = -Infinity;
  for (const b of blocks) {
    const w = worldPos(a, b);
    x += w.x;
    y += w.y;
    z += w.z;
    minY = Math.min(minY, w.y);
    maxY = Math.max(maxY, w.y);
  }
  const n = blocks.length || 1;
  return { x: x / n, y: y / n, z: z / n, minY, maxY };
}

export function groupParts(blocks, data, cell) {
  const cells = new Map();
  for (const b of blocks) {
    const k = Math.floor(b.x / cell) + "," + Math.floor(b.z / cell);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(b);
  }
  const cx = data.size.x / 2, cz = data.size.z / 2;
  const parts = [...cells.values()].map(p => {
    let mx = 0, mz = 0;
    for (const b of p) {
      mx += b.x;
      mz += b.z;
    }
    mx /= p.length;
    mz /= p.length;
    p.sort((u, v) => u.y - v.y || ((u.x + u.z) - (v.x + v.z)));
    return { blocks: p, ang: Math.atan2(mz - cz, mx - cx), mid: Math.hypot(mx - cx, mz - cz) < cell * 0.5, mx, mz };
  });
  return parts.filter(p => !p.mid).sort((p, q) => p.ang - q.ang).concat(parts.filter(p => p.mid));
}

export function mergeSmall(parts, min, reach) {
  const big = parts.filter(p => p.blocks.length >= min);
  if (!big.length) return parts;
  for (const p of parts) {
    if (p.blocks.length >= min) continue;
    let best = big[0], bd = Infinity;
    for (const q of big) {
      const d = Math.hypot(q.mx - p.mx, q.mz - p.mz);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    if (bd > reach) {
      big.push(p);
      continue;
    }
    best.blocks.push(...p.blocks);
    best.blocks.sort((u, v) => u.y - v.y || ((u.x + u.z) - (v.x + v.z)));
  }
  return big;
}

export function* sectionsOf(data) {
  const sx = data.size.x, sy = data.size.y, sz = data.size.z;
  const at = (x, y, z) => (y * sz + z) * sx + x;
  const solid = new Uint8Array(sx * sy * sz);
  for (const b of data.list) solid[at(b.x, b.y, b.z)] = 1;
  const list = data.list.filter(b => !b.second);
  const minY = list.reduce((m, b) => Math.min(m, b.y), Infinity);
  const ground = list.filter(b => b.y === minY && !isDecor(b));
  const groundSet = new Set(ground.map(b => b.x + "," + b.z));
  const edge = b => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !groundSet.has((b.x + dx) + "," + (b.z + dz)));
  const outline = ground.filter(edge).sort((p, q) => Math.atan2(p.z - sz / 2, p.x - sx / 2) - Math.atan2(q.z - sz / 2, q.x - sx / 2));
  const floor = ground.filter(b => !edge(b)).sort((p, q) => (p.x + p.z) - (q.x + q.z));

  const shell = new Uint8Array(sx * sy * sz);
  const rowX = new Int32Array(sy * sz * 2).fill(-1);
  const rowZ = new Int32Array(sy * sx * 2).fill(-1);
  const top = new Int32Array(sx * sz).fill(-1);
  for (let y = 0; y < sy; y++) {
    yield;
    for (let z = 0; z < sz; z++) {
      let f = -1, l = -1;
      for (let x = 0; x < sx; x++) if (solid[at(x, y, z)]) {
        if (f < 0) f = x;
        l = x;
      }
      if (f >= 0) {
        shell[at(f, y, z)] = 1;
        shell[at(l, y, z)] = 1;
      }
      rowX[(y * sz + z) * 2] = f;
      rowX[(y * sz + z) * 2 + 1] = l;
    }
    for (let x = 0; x < sx; x++) {
      let f = -1, l = -1;
      for (let z = 0; z < sz; z++) if (solid[at(x, y, z)]) {
        if (f < 0) f = z;
        l = z;
      }
      if (f >= 0) {
        shell[at(x, y, f)] = 1;
        shell[at(x, y, l)] = 1;
      }
      rowZ[(y * sx + x) * 2] = f;
      rowZ[(y * sx + x) * 2 + 1] = l;
    }
  }
  for (let x = 0; x < sx; x++) {
    if (x % 8 === 0) yield;
    for (let z = 0; z < sz; z++) {
      for (let y = sy - 1; y >= 0; y--) if (solid[at(x, y, z)]) {
        shell[at(x, y, z)] = 1;
        top[z * sx + x] = y;
        break;
      }
    }
  }
  const rest = list.filter(b => b.y !== minY || isDecor(b));
  const isShell = b => shell[at(b.x, b.y, b.z)] || (b.pair && shell[at(b.pair.x, b.pair.y, b.pair.z)]);
  const big = Math.max(sx, sz);
  const cell = big <= 14 ? big + 1 : Math.max(7, Math.ceil(big / 3.2));
  const parts = mergeSmall(groupParts(rest.filter(b => !isDecor(b) && isShell(b)), data, cell), 40, cell * 0.8);
  const decorOut = mergeSmall(groupParts(rest.filter(b => isDecor(b) && isShell(b)), data, cell), 20, cell * 0.8);
  const innerCell = big <= 14 ? big + 1 : Math.max(10, Math.ceil(big / 2.4));
  const byFloor = (blocks, min) => {
    const bands = new Map();
    for (const b of blocks) {
      const k = Math.floor((b.y - minY - 1) / 5);
      if (!bands.has(k)) bands.set(k, []);
      bands.get(k).push(b);
    }
    const out = [];
    for (const k of [...bands.keys()].sort((p, q) => p - q)) out.push(...mergeSmall(groupParts(bands.get(k), data, innerCell), min, innerCell * 0.8));
    return out;
  };
  yield;
  const inner = byFloor(rest.filter(b => !isDecor(b) && !isShell(b)), 150);
  const decorIn = byFloor(rest.filter(b => isDecor(b) && !isShell(b)), 20);
  yield;

  const spots = [];
  for (let y = 1; y < sy; y++) {
    yield;
    for (let z = 1; z < sz - 1; z++) {
      for (let x = 1; x < sx - 1; x++) {
        if (solid[at(x, y, z)] || !solid[at(x, y - 1, z)]) continue;
        if (y + 1 < sy && solid[at(x, y + 1, z)]) continue;
        if (top[z * sx + x] <= y) continue;
        const rx = (y * sz + z) * 2, rz = (y * sx + x) * 2;
        if (!(rowX[rx] < x && rowX[rx + 1] > x && rowZ[rz] < z && rowZ[rz + 1] > z)) continue;
        spots.push({ x, y, z });
      }
    }
  }
  for (const p of inner.concat(decorIn)) {
    yield;
    const minPY = p.blocks.reduce((m, b) => Math.min(m, b.y), Infinity);
    let best = null, bestS = Infinity;
    for (const sp of spots) {
      const d = Math.hypot(sp.x - p.mx, sp.z - p.mz);
      const dy = sp.y - minPY;
      const s = Math.abs(d - 3.5) + (dy < 0 || dy > 1 ? 8 + Math.abs(dy) * 2 : dy) + (d < 1.5 ? 5 : 0);
      if (s < bestS) {
        bestS = s;
        best = sp;
      }
    }
    p.inner = true;
    p.eye = bestS < 12 ? best : null;
  }
  return { ground: outline.concat(floor), parts, inner, decor: decorOut.concat(decorIn) };
}

export function standFor(job) {
  let stand;
  try {
    stand = world.getEntity(job.standId);
  } catch (e) {}
  if (!stand || !stand.isValid) return null;
  const a = standBuild(stand);
  return a ? Object.assign({}, a, { layer: job.layer ?? -1 }) : null;
}

export function missing(player, a, b) {
  try {
    const pos = toWorld(a, b);
    if (!player.dimension.getBlock(pos)) return true;
    return !!airAt(player.dimension, pos, b.p);
  } catch (e) {
    return true;
  }
}

export const status = new Map();

export function* scanStatus(player, a, standId) {
  let miss = 0, placed = 0, n = 0;
  for (const b of a.data.list) {
    if (b.second) continue;
    try {
      const w = player.dimension.getBlock(toWorld(a, b));
      if (w && sameBlock(w.typeId, b.p.type.id)) placed++;
      else if (airAt(player.dimension, toWorld(a, b), b.p)) miss++;
    } catch (e) {}
    if (++n % SCAN_STEP === 0) yield;
  }
  status.set(standId, { done: miss === 0, placed: placed > 0, pct: n ? Math.floor((placed / n) * 100) : 0, t: system.currentTick });
}

export function statusOf(player, stand, a) {
  const st = status.get(stand.id);
  if (!st || system.currentTick - st.t > 100) {
    if (!st || !st.busy) {
      status.set(stand.id, Object.assign({}, st || { done: false, placed: false }, { busy: true, t: st ? st.t : 0 }));
      system.runJob(scanStatus(player, a, stand.id));
    }
  }
  return status.get(stand.id);
}

export const preparing = new Set();

export const partChain = new Map();

export function startJob(player, kind, only) {
  if (!only) clearReport(player);
  const stand = only || nearestStand(player);
  if (!stand) return "No build near you. Stand close to an armor stand that shows a build.";
  if (!canEdit(player, stand)) return lockText(stand);
  if (!only) {
    partChain.delete(player.id);
    const item = handItem(stand) || standState(stand).b;
    const me = item && PARTS[item];
    if (me && (kind === "instant" || kind === "layers")) {
      const ids = [...siblingsOf(stand.dimension, me.g, stand).entries()].filter(([, s]) => s.id !== stand.id).sort((x, y) => PARTS[x[0]].no - PARTS[y[0]].no).map(([, s]) => s.id);
      if (ids.length) partChain.set(player.id, { kind, ids });
    }
  }
  const a = standBuild(stand);
  if (!a) return "The build is still loading. Try again in a moment.";
  if (preparing.has(player.id)) return "Getting the build ready. One moment.";
  stopJob(player, true);
  preparing.add(player.id);
  system.runJob(prepareJob(player, kind, stand, a));
  return null;
}

export function tell(player, msg) {
  try {
    player.sendMessage(msg);
  } catch (e) {}
}

export function* orderBlocks(list, undo) {
  const groups = [[], [], []];
  let n = 0;
  for (const b of list) {
    groups[isLiquid(b) ? 2 : isDecor(b) ? 1 : 0].push(b);
    if (++n % 2000 === 0) yield;
  }
  for (const g of groups) {
    g.sort(undo ? (p, q) => q.y - p.y : (p, q) => p.y - q.y);
    yield;
  }
  return undo ? groups[2].concat(groups[1], groups[0]) : groups[0].concat(groups[1], groups[2]);
}

export function spotKey(o, dimId) {
  return [o.item ?? o.build.item, o.bx, o.by, o.bz, o.rot, dimId ?? o.dim].join("|");
}

export function snapMeta(player) {
  try {
    const raw = world.getDynamicProperty("bpl:snap:" + player.id);
    return typeof raw === "string" ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function snapSet(player, meta) {
  try {
    world.setDynamicProperty("bpl:snap:" + player.id, meta ? JSON.stringify(meta) : undefined);
  } catch (e) {}
}

export function standSnap(id) {
  try {
    const raw = world.getDynamicProperty("bpl:snapst:" + id);
    return typeof raw === "string" ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function standSnapSet(id, meta) {
  try {
    world.setDynamicProperty("bpl:snapst:" + id, meta ? JSON.stringify(meta) : undefined);
  } catch (e) {}
}

export function snapDrop(meta) {
  if (!meta || !meta.tiles) return;
  for (const t of meta.tiles) {
    try {
      world.structureManager.delete(t.n);
    } catch (e) {}
  }
}

export function* snapTake(player, a) {
  const dim = player.dimension;
  const key = spotKey(a, dim.id);
  const sid = a.stand.id;
  const old = standSnap(sid);
  if (old && old.key === key) return;
  if (old) {
    snapDrop(old);
    standSnapSet(sid, null);
  }
  const box = boxOf(a);
  const tag = sid.replace(/[^0-9a-zA-Z]/g, "").slice(-10);
  holdArea(dim, "snap" + tag, box);
  for (let t = 0; t < 200; t++) {
    let ok = true;
    for (const c of [[box.min.x, box.min.z], [box.max.x, box.min.z], [box.min.x, box.max.z], [box.max.x, box.max.z]]) {
      try {
        if (!dim.getBlock({ x: c[0], y: box.min.y, z: c[1] })) ok = false;
      } catch (e) {
        ok = false;
      }
    }
    if (ok) break;
    yield;
  }
  const tiles = [];
  let i = 0;
  for (let tx = box.min.x; tx <= box.max.x; tx += 64) {
    for (let tz = box.min.z; tz <= box.max.z; tz += 64) {
      const n = "bplundo:" + tag + "_" + i++;
      const from = { x: tx, y: box.min.y, z: tz };
      const to = { x: Math.min(tx + 63, box.max.x), y: box.max.y, z: Math.min(tz + 63, box.max.z) };
      try {
        world.structureManager.delete(n);
      } catch (e) {}
      try {
        world.structureManager.createFromWorld(n, dim, from, to, { saveMode: StructureSaveMode.World, includeEntities: false, includeBlocks: true });
        tiles.push({ n, x: from.x, y: from.y, z: from.z });
      } catch (e) {
        snapDrop({ tiles });
        return;
      }
      yield;
    }
  }
  standSnapSet(sid, { key, dim: dim.id, tiles, box });
}

export function* prepareJob(player, kind, stand, a) {
  try {
    const full = Object.assign({}, a, { layer: -1 });
    const one = (kind === "instant" || kind === "layers") && a.layer >= 0;
    const all = yield* orderBlocks(a.data.list.filter(b => !b.second && !flowLiquid(b) && (!one || visible(a, b))), false);
    yield;
    const need = new Set(), here = [];
    let n = 0, x1 = Infinity, z1 = Infinity, x2 = -Infinity, z2 = -Infinity;
    const direct = (kind === "instant" || kind === "layers") && !one && placesFree(player);
    if (direct) {
      for (const b of all) need.add(b);
      const wb = wholeBox(full);
      x1 = wb.x0;
      x2 = wb.x1;
      z1 = wb.z0;
      z2 = wb.z1;
    }
    for (const b of direct ? [] : all) {
      const w = toWorld(full, b);
      x1 = Math.min(x1, w.x);
      z1 = Math.min(z1, w.z);
      x2 = Math.max(x2, w.x);
      z2 = Math.max(z2, w.z);
      try {
        const blk = player.dimension.getBlock(w);
        if (blk && sameBlock(blk.typeId, b.p.type.id)) here.push(b);
        else if (airAt(player.dimension, w, b.p)) need.add(b);
      } catch (e) {}
      if (++n % SCAN_STEP === 0) yield;
    }
    if (!player.isValid) return;
    if (!one) status.set(stand.id, { done: need.size === 0, placed: here.length > 0, t: system.currentTick });
    let list = all;
    if (kind === "layers") {
      list = all.slice().sort((p, q) => p.y - q.y);
      yield;
    }
    if (kind === "undo") {
      if (!here.length) return tell(player, "There is nothing to remove here.");
      list = yield* orderBlocks(here, true);
    } else if (!need.size) return tell(player, one ? "This layer is already done." : "This build is already done.");
    const job = { kind, standId: stand.id, t: 0, sound: 0, all: list, i: 0, passes: 0, passMiss: [], layer: one ? a.layer : -1 };
    if (kind !== "undo") {
      yield* snapTake(player, a);
      if (!player.isValid) return;
      const prev = undoSpot(player);
      const same = prev && prev.item === a.build.item && prev.bx === a.bx && prev.by === a.by && prev.bz === a.bz && prev.rot === a.rot && prev.dim === player.dimension.id;
      if (!same) lastBuild.delete(player.id);
      saveUndoSpot(player, a);
    }
    if (kind === "cine") {
      const s = yield* sectionsOf(a.data);
      const todo = blocks => {
        const want = blocks.filter(b => need.has(b));
        return want.filter(b => !isLiquid(b)).concat(want.filter(isLiquid));
      };
      job.queue = todo(s.ground);
      job.parts = s.parts.concat(s.inner, s.decor).map(p => Object.assign(p, { blocks: todo(p.blocks) })).filter(p => p.blocks.length);
      yield;
      if (!player.isValid) return;
      job.cam = true;
      job.phase = "plan";
      job.part = -1;
      job.yaw = (player.getRotation().y + 90) * Math.PI / 180 + Math.PI;
      camOn(player, job);
      fade(player, 0.5);
    }
    job.area = "bmp_" + player.id.replace(/[^0-9a-zA-Z]/g, "").slice(-8);
    areaRemove(player.dimension, job.area);
    try {
      if (!areaAdd(player.dimension, x1 + " 0 " + z1 + " " + x2 + " 0 " + z2, job.area)) throw new Error("area");
    } catch (e) {}
    jobs.set(player.id, job);
  } finally {
    preparing.delete(player.id);
  }
}

export function stopJob(player, quiet) {
  const job = jobs.get(player.id);
  if (!job) return;
  jobEnd.set(player.id, system.currentTick);
  jobEndKind.set(player.id, job.kind);
  if (job.standId) jobEndStand.set(player.id, job.standId);
  for (const e of wholeScan.values()) {
    e.t = -1000;
    if (e.running) e.again = true;
  }
  jobs.delete(player.id);
  if (job.cam) camOff(player, job);
  if (job.area) {
    areaRemove(player.dimension, job.area);
  }
}

export function shortList(player, blocks) {
  const want = new Map();
  for (const b of blocks) {
    let id;
    try {
      id = b.p.getItemStack(1)?.typeId;
    } catch (e) {}
    if (!id) continue;
    want.set(id, (want.get(id) || 0) + (b.pairCost ?? 1));
  }
  const out = [];
  for (const [id, n] of want) {
    const have = countItem(player, id);
    if (have < n) out.push({ id, more: n - have, n, have });
  }
  return out.sort((p, q) => q.more - p.more);
}

export function shortText(list, max) {
  const lines = list.slice(0, max).map(s => itemName(s.id) + ": " + s.more + " more (you have " + s.have + ")");
  if (list.length > max) lines.push("...and " + (list.length - max) + " more kinds");
  return lines.join("\n");
}

export const needCache = new Map();

export function blockLabel(id) {
  return (BLOCK_NAMES && BLOCK_NAMES[id]) || itemName(id);
}

export const ITEM_ART = {
  "minecraft:wheat_seeds": "textures/items/seeds_wheat",
  "minecraft:beetroot_seeds": "textures/items/seeds_beetroot",
  "minecraft:melon_seeds": "textures/items/seeds_melon",
  "minecraft:pumpkin_seeds": "textures/items/seeds_pumpkin",
  "minecraft:torchflower_seeds": "textures/items/torchflower_seeds",
  "minecraft:pitcher_pod": "textures/items/pitcher_pod",
  "minecraft:carrot": "textures/items/carrot",
  "minecraft:potato": "textures/items/potato",
  "minecraft:redstone": "textures/items/redstone_dust",
  "minecraft:sugar_cane": "textures/items/reeds",
  "minecraft:cocoa_beans": "textures/items/dye_powder_brown",
  "minecraft:sweet_berries": "textures/items/sweet_berries",
  "minecraft:glow_berries": "textures/items/glow_berries",
  "minecraft:nether_wart": "textures/items/nether_wart",
  "minecraft:string": "textures/items/string",
  "minecraft:kelp": "textures/items/kelp",
  "minecraft:bamboo": "textures/items/bamboo",
  "minecraft:flower_pot": "textures/items/flower_pot",
  "minecraft:cake": "textures/items/cake",
  "minecraft:repeater": "textures/items/repeater",
  "minecraft:comparator": "textures/items/comparator",
  "minecraft:hopper": "textures/items/hopper",
  "minecraft:cauldron": "textures/items/cauldron",
  "minecraft:brewing_stand": "textures/items/brewing_stand",
  "minecraft:campfire": "textures/items/campfire",
  "minecraft:soul_campfire": "textures/items/soul_campfire",
  "minecraft:bell": "textures/items/villagebell",
  "minecraft:lantern": "textures/items/lantern",
  "minecraft:soul_lantern": "textures/items/soul_lantern",
  "minecraft:chain": "textures/items/chain",
  "minecraft:iron_door": "textures/items/door_iron",
  "minecraft:wooden_door": "textures/items/door_wood",
  "minecraft:oak_door": "textures/items/door_wood"
};

export function blockArt(id) {
  return (BLOCK_ICONS && BLOCK_ICONS[id]) || ITEM_ART[id] || "textures/items/" + id.replace(/^minecraft:/, "");
}

export function* needScan(player, a, done) {
  const dim = player.dimension;
  const tot = new Map(), todo = new Map();
  let n = 0, cells = 0, left = 0;
  for (const b of a.data.list) {
    if (b.second) continue;
    let id;
    try {
      id = b.p.getItemStack(1)?.typeId;
    } catch (e) {}
    const w = b.pairCost ?? 1;
    if (id) tot.set(id, (tot.get(id) || 0) + w);
    cells++;
    try {
      const blk = dim.getBlock(toWorld(a, b));
      if (!blk || !sameBlock(blk.typeId, b.p.type.id)) {
        left++;
        if (id) todo.set(id, (todo.get(id) || 0) + w);
      }
    } catch (e) {}
    if (++n % SCAN_STEP === 0) yield;
  }
  const rows = [...tot].map(([id, total]) => {
    const td = todo.get(id) || 0;
    const have = countItem(player, id);
    return { id, total, todo: td, have, need: Math.max(0, td - have) };
  }).sort((p, q) => q.todo - p.todo || q.total - p.total);
  done({ rows, cells, left, item: a.build.item });
}

export function openNeed(player) {
  const stand = nearestStand(player);
  const a = stand ? standBuild(stand) : null;
  if (!a) return openMenu(player, "No build near you. Stand close to an armor stand that shows a build.");
  system.runJob(needScan(player, Object.assign({}, a, { layer: -1 }), res => {
    if (!player.isValid) return;
    needCache.set(player.id, res);
    openMenu(player, undefined, "need").catch(menuError);
  }));
}

function blockBuildName(a) {
  return buildName(a.build.item);
}

export function puffBuild(player, a) {
  try {
    const t = tightBox(a);
    summonPuff(player, player.dimension, t.min, { x: t.max.x - t.min.x + 1, y: t.max.y - t.min.y + 1, z: t.max.z - t.min.z + 1 });
  } catch (e) {}
}

export function instantToast(player, job) {
  const chain = partChain.get(player.id);
  if (chain && chain.ids.length) return;
  job.toasted = true;
  try {
    showToast(player, "ok", "Build complete!", "Every block is in place");
    player.playSound("random.levelup", { volume: 0.6, pitch: 1 });
  } catch (e) {}
}

export function finished(player, job, a) {
  const miss = job.lastMiss || [];
  const left = miss.length;
  try {
    const built = world.getEntity(job.standId);
    if (built && built.isValid) {
      const bst = standState(built);
      if (!bst.nm) {
        bst.nm = true;
        saveStand(built, bst);
      }
    }
  } catch (e) {}
  if (!left && job.layer < 0) {
    if (job.kind === "instant" && !job.puffed) puffBuild(player, a);
    try {
      const stand = world.getEntity(job.standId);
      if (stand && stand.isValid) {
        const sst = standState(stand);
        sst.hid = true;
        sst.built = true;
        sst.arm = 1;
        saveStand(stand, sst);
      }
    } catch (e) {}
  }
  status.set(job.standId, { done: left === 0, placed: true, t: system.currentTick });
  if (left) addReport(player, job, a, miss, partChain.get(player.id), blockBuildName(a));
  let missText = "", missId;
  if (left) {
    const kinds = new Map();
    for (const b of miss) kinds.set(b.p.type.id, (kinds.get(b.p.type.id) || 0) + 1);
    const ranked = [...kinds.entries()].sort((p, q) => q[1] - p[1]);
    if (ranked.length) {
      missId = ranked[0][0];
      const one = "Missing: " + blockLabel(missId) + " x" + ranked[0][1] + (ranked.length > 1 ? " +" + (ranked.length - 1) : "");
      missText = one.length <= 31 ? one : "Missing: " + left + (left === 1 ? " block" : " blocks");
    }
    if (!placesFree(player)) {
      const short = shortList(player, miss);
      if (short.length) tell(player, "§eMissing blocks:§r\n" + shortText(short, 8));
    }
  }
  stopJob(player);
  const chain = partChain.get(player.id);
  if (chain && chain.ids.length) {
    system.runTimeout(() => {
      const c = partChain.get(player.id);
      if (c !== chain || jobs.has(player.id)) return;
      while (c.ids.length) {
        const next = world.getEntity(c.ids.shift());
        if (next && next.isValid && !startJob(player, c.kind, next)) return;
      }
      partChain.delete(player.id);
    }, 10);
    return;
  }
  partChain.delete(player.id);
  system.runTimeout(() => {
    try {
      if (!player.isValid) return;
      if (getReport(player)) {
        player.playSound("random.orb", { volume: 0.6, pitch: 1 });
        openReport(player);
        return;
      }
      if (!left && job.toasted) return;
      showToast(player, left ? "left" : job.layer >= 0 ? "layer" : "ok",
        left ? (job.layer >= 0 ? "Layer finished" : "Build finished") : (job.layer >= 0 ? "Layer complete!" : "Build complete!"),
        left ? missText || "Missing: " + left + (left === 1 ? " block" : " blocks") : (job.layer >= 0 ? "Layer " + (job.layer + 1) + " is in place" : "Every block is in place"), left ? missId : undefined);
      if (left) player.playSound("random.orb", { volume: 0.6, pitch: 1 });
      else if (job.layer < 0) player.playSound("random.levelup", { volume: 0.6, pitch: 1 });
    } catch (e) {}
  }, job.cam ? 14 : 2);
}

export function placeSome(player, a, list, from, count, job, quiet) {
  const free = placesFree(player);
  const until = Date.now() + BUDGET_MS;
  let i = from, placed = 0;
  while (i < list.length && placed < count && Date.now() < until) {
    if (tryPlace(player, free, a, list[i], true)) {
      placed++;
      if (!quiet && system.currentTick !== job.sound) {
        job.sound = system.currentTick;
        asmr(player, list[i].p);
      }
    }
    i++;
  }
  return i;
}

export function asmr(player, p) {
  if (jobs.get(player.id)?.kind === "instant" || (!jobs.has(player.id) && jobEndKind.get(player.id) === "instant" && system.currentTick - (jobEnd.get(player.id) ?? -1000) < 40)) return;
  const type = SOUND_OF[p.type.id.replace("minecraft:", "")] ?? "stone";
  const snd = SOUNDS[type] ?? SOUNDS.stone;
  if (!snd) return;
  try {
    player.playSound(snd[0], { volume: snd[1] * 0.75, pitch: snd[2] * (0.9 + Math.random() * 0.2) });
  } catch (e) {}
}

export function finishPass(player, a, job) {
  const free = placesFree(player);
  const until = Date.now() + BUDGET_MS;
  let left = INSTANT_PER_TICK;
  if (!job.passMiss) job.passMiss = [];
  while (job.i < job.all.length && left-- > 0 && Date.now() < until) {
    const b = job.all[job.i++];
    if (tryPlace(player, free, a, b, true)) {
      if (system.currentTick !== job.sound) {
        job.sound = system.currentTick;
        asmr(player, b.p);
      }
    } else if (missing(player, a, b)) job.passMiss.push(b);
  }
  if (job.i < job.all.length) return false;
  job.passes++;
  job.i = 0;
  tries.clear();
  const remain = job.passMiss.length;
  job.lastMiss = job.passMiss;
  job.passMiss = [];
  const stuck = job.lastLeft !== undefined && remain >= job.lastLeft;
  job.lastLeft = remain;
  return remain === 0 || stuck || job.passes >= 8;
}

export function placedHere(player, a, b) {
  try {
    const w = player.dimension.getBlock(toWorld(a, b));
    return !!w && sameBlock(w.typeId, b.p.type.id);
  } catch (e) {
    return false;
  }
}

export function giveBack(player, b) {
  if (placesFree(player) || isLiquid(b)) return;
  try {
    const item = b.p.getItemStack(1);
    if (!item) return;
    const left = player.getComponent("minecraft:inventory")?.container?.addItem(item);
    if (left) player.dimension.spawnItem(left, player.location);
  } catch (e) {}
}
