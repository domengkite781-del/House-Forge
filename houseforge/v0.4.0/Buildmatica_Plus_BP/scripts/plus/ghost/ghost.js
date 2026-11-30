import * as mc from "@minecraft/server";
import { BlockVolume, StructureSaveMode, system, world } from "@minecraft/server";
import { LEAD } from "../leader.js";
import { areaAdd, areaRemove } from "../areas.js";
import { GHOST_KEY, key } from "../config.js";
import { fromWorld, standBuild, toWorld, turn, visible } from "../geometry.js";
import { buildCache } from "../standcache.js";
import { flowLiquid } from "../placing.js";
import { isModelBuild, saveStand, standState } from "../stands.js";
import { buildOf, handItem } from "../structures.js";
import { GHOST } from "./ghost_list.js";
import { MODEL } from "./ghost_models.js";

const NEAR = 128;
const MAX_STANDS = 3;
const FULL_DELAY = 10;
const SMALL_BUILD = 6000;
const TILE = 64;
const PASTE_STEP = 150;
const RETRY_TICKS = 100;
const BOX_KEY = "bpl:gbox";
const ERASE_KEY = "bpl:gerase";
const ERASE_TICKS = 20;
const ERASE_AREA = "bplgclear";
const TAG = "bpl_ghost";
const SEE_THROUGH = /glass|leaves|ice|slime|honey|barrier|spawner|scaffold|roots|beacon|_pane|chain|bars/;
const NO_LINK = new Set(["model", "cross", "lantern", "path", "water", "carpet", "snow", "plate", "button", "torch", "trapdoor", "wallflat", "door"]);
const DIRV = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SIDES = [["n", 0, -1], ["e", 1, 0], ["s", 0, 1], ["w", -1, 0]];
const SIDE_IDX = { east: 0, west: 1, south: 2, north: 3 };
const DOOR_FACE = { south: "east", west: "south", north: "west", east: "north" };
const DOOR_CLOSED = { east: "west", south: "north", west: "east", north: "south" };
const DOOR_SWING = { east: ["north", "south"], south: ["west", "east"], west: ["south", "north"], north: ["east", "west"] };
const NAB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

const states = new Map();
const permCache = new Map();
const shellCache = new WeakMap();
let air;

export function ghostOn() {
  return true;
}

const ALIAS = { grass_block: "grass" };

function nameOf(b) {
  const name = b.p.type.id.replace("minecraft:", "");
  return ALIAS[name] || name;
}

function worldDir(a, i) {
  const [x, z] = turn(DIRV[i][0], DIRV[i][1], a.rot);
  return DIRV.findIndex(v => v[0] === Math.round(x) && v[1] === Math.round(z));
}

function doorDir(a, b) {
  const low = b.second && b.owner ? b.owner : b;
  const up = b.second ? b : (b.pair || b);
  const ls = low.p.getAllStates(), us = up.p.getAllStates();
  const face = DOOR_FACE[ls["minecraft:cardinal_direction"]] || ["east", "south", "west", "north"][(ls.direction ?? 0) & 3];
  const side = ls.open_bit ? DOOR_SWING[face][us.door_hinge_bit ? 1 : 0] : DOOR_CLOSED[face];
  return Math.max(0, worldDir(a, SIDE_IDX[side]));
}

const PAIR_OFF = { north: [1, 0], east: [0, 1], south: [-1, 0], west: [0, -1] };

function chestPair(a, b, name, st) {
  const dir = st["minecraft:cardinal_direction"];
  const off = PAIR_OFF[dir];
  if (!off) return 0;
  const w = toWorld(a, b);
  const [tx, tz] = turn(off[0], off[1], a.rot);
  const dx = Math.round(tx), dz = Math.round(tz);
  for (const [sgn, val] of [[1, 1], [-1, 2]]) {
    const n = fromWorld(a, w.x + sgn * dx, w.y, w.z + sgn * dz);
    if (n && n.p && nameOf(n) === name && n.p.getAllStates()["minecraft:cardinal_direction"] === dir) return val;
  }
  return 0;
}

function permFor(a, b) {
  const name = nameOf(b);
  const shape = GHOST[name];
  if (!shape) return null;
  let st = b.p.getAllStates();
  if (shape === "water" && (st.liquid_depth ?? 0) > 0) return null;
  const s = {};
  if (MODEL[name] !== undefined) {
    const list = MODEL[name] || [];
    let v = list.length ? list[0][1] : 0;
    if (list.length && "~pair" in list[0][0]) {
      const st2 = Object.assign({}, st);
      st2["~pair"] = name === "ender_chest" ? 0 : chestPair(a, b, name, st);
      st = st2;
    }
    for (const [want, li] of list) {
      if (Object.keys(want).every(k => st[k] === want[k] || (typeof want[k] === "number" && st[k] === !!want[k]))) {
        v = li;
        break;
      }
    }
    if (list.length) s["bmg:v"] = v;
    s["bmg:r"] = Math.max(0, [3, 0, 2, 1].indexOf(worldDir(a, 3)));
  } else if (shape === "door") {
    s["bmg:dir"] = doorDir(a, b);
    s["bmg:top"] = !!st.upper_block_bit;
  } else if (shape === "stairs") {
    s["bmg:dir"] = Math.max(0, worldDir(a, (st.weirdo_direction ?? 0) & 3));
    s["bmg:up"] = !!st.upside_down_bit;
  } else if (shape === "slab") {
    s["bmg:up"] = st["minecraft:vertical_half"] === "top";
  } else if (shape === "trapdoor") {
    s["bmg:up"] = !!st.upside_down_bit;
  } else if (shape === "wallflat") {
    const edge = { 2: 2, 3: 3, 4: 0, 5: 1 }[st.facing_direction ?? 2] ?? 2;
    s["bmg:dir"] = Math.max(0, worldDir(a, edge));
  } else if (shape === "pillar") {
    const ax = st.pillar_axis ?? "y";
    s["bmg:axis"] = ax === "y" ? 0 : ((ax === "x") !== (a.rot % 2 === 1) ? 1 : 2);
  } else if (shape === "fence" || shape === "wall" || shape === "bars") {
    const w = toWorld(a, b);
    for (const [k, dx, dz] of SIDES) {
      const n = fromWorld(a, w.x + dx, w.y, w.z + dz);
      const ns = n && n.p ? GHOST[nameOf(n)] : null;
      s["bmg:" + k] = !!ns && !NO_LINK.has(ns);
    }
  }
  const ck = name + JSON.stringify(s);
  let p = permCache.get(ck);
  if (p === undefined) {
    try {
      p = mc.BlockPermutation.resolve("bmg:" + name, s);
    } catch (e) {
      p = null;
    }
    permCache.set(ck, p);
  }
  return p;
}

function solid(a, b) {
  if (!b || !b.p || !visible(a, b)) return false;
  const name = nameOf(b);
  return GHOST[name] === "cube" && !SEE_THROUGH.test(name);
}

function shellOf(a) {
  let byLayer = shellCache.get(a.data);
  if (!byLayer) shellCache.set(a.data, byLayer = new Map());
  const lk = a.layer + "|" + (a.lm || 0);
  let set = byLayer.get(lk);
  if (set) return set;
  set = new Set();
  const map = a.data.map;
  for (const b of a.data.list) {
    if (!visible(a, b)) continue;
    if (!solid(a, b)) {
      set.add(b);
      continue;
    }
    for (const [dx, dy, dz] of NAB) {
      if (!solid(a, map.get(key(b.x + dx, b.y + dy, b.z + dz)))) {
        set.add(b);
        break;
      }
    }
  }
  byLayer.set(lk, set);
  return set;
}

function placeKey(a) {
  return [a.build.item, a.bx, a.by, a.bz, a.rot, a.layer, a.lm || 0].join("|");
}

function savedBox(stand) {
  try {
    const raw = stand.getDynamicProperty(BOX_KEY);
    return typeof raw === "string" ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveBox(stand, box) {
  try {
    stand.setDynamicProperty(BOX_KEY, box ? JSON.stringify(box) : undefined);
  } catch (e) {}
}

function locations(dim, min, max, filter) {
  const out = [];
  try {
    const list = dim.getBlocks(new BlockVolume(min, max), filter, true);
    for (const l of list.getBlockLocationIterator()) out.push(l);
  } catch (e) {
    return null;
  }
  return out;
}

function* pasteCells(dim, cells, permOf, failed) {
  let n = 0;
  for (const c of cells) {
    try {
      const blk = dim.getBlock({ x: c.x, y: c.y, z: c.z });
      if (!blk) {
        if (failed) failed.push(c);
      } else if (blk.isAir || blk.typeId.startsWith("bmg:")) {
        const perm = permOf(c);
        if (!(blk.isAir && perm.type.id === "minecraft:air")) blk.setPermutation(perm);
      }
    } catch (e) {
      if (failed) failed.push(c);
    }
    if (++n % PASTE_STEP === 0) yield;
  }
}

function* retryJob(stand, gs) {
  const cells = gs.pending || [];
  gs.pending = null;
  const failed = [];
  yield* pasteCells(stand.dimension, cells, c => c.perm, failed);
  if (failed.length) {
    gs.pending = failed;
    gs.retryAt = system.currentTick + RETRY_TICKS;
  }
}

function* ghostJob(stand, a, shell, gs) {
  const dim = stand.dimension;
  gs.pending = null;
  const pick = shell ? shellOf(a) : null;
  const cells = [];
  let n = 0;
  for (const b of a.data.list) {
    if (++n % 600 === 0) yield;
    if (!visible(a, b) || flowLiquid(b) || (pick && !pick.has(b))) continue;
    const perm = permFor(a, b);
    if (!perm) continue;
    const w = toWorld(a, b);
    cells.push({ x: w.x, y: w.y, z: w.z, perm });
  }
  let box = null;
  if (cells.length) {
    box = { dim: dim.id, min: { x: Infinity, y: Infinity, z: Infinity }, max: { x: -Infinity, y: -Infinity, z: -Infinity } };
    for (const c of cells) {
      for (const ax of ["x", "y", "z"]) {
        box.min[ax] = Math.min(box.min[ax], c[ax]);
        box.max[ax] = Math.max(box.max[ax], c[ax]);
      }
    }
    const real = locations(dim, box.min, box.max, { excludeTypes: ["minecraft:air"], excludeTags: [TAG] });
    yield;
    const busy = new Set((real || []).map(l => key(l.x, l.y, l.z)));
    const todo = cells.filter(c => !busy.has(key(c.x, c.y, c.z)));
    const failed = [];
    yield* pasteCells(dim, todo, c => c.perm, failed);
    if (failed.length) {
      gs.pending = failed;
      gs.retryAt = system.currentTick + RETRY_TICKS;
    }
  }
  const keep = new Set(cells.map(c => key(c.x, c.y, c.z)));
  yield* eraseGhosts(stand, keep, box);
  saveBox(stand, box && gs.oldBox ? merge(box, gs.oldBox) : box);
  gs.oldBox = box;
  gs.a = a;
}

function merge(p, q) {
  if (!q || q.dim !== p.dim) return p;
  return { dim: p.dim, min: { x: Math.min(p.min.x, q.min.x), y: Math.min(p.min.y, q.min.y), z: Math.min(p.min.z, q.min.z) },
    max: { x: Math.max(p.max.x, q.max.x), y: Math.max(p.max.y, q.max.y), z: Math.max(p.max.z, q.max.z) } };
}

function eraseList() {
  try {
    const raw = world.getDynamicProperty(ERASE_KEY);
    return typeof raw === "string" ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function eraseSave(list) {
  try {
    world.setDynamicProperty(ERASE_KEY, list.length ? JSON.stringify(list) : undefined);
  } catch (e) {}
}

let batchNo = 0;

function holoGone() {
  try {
    world.sendMessage("\u00a76Buildmatica Plus\u00a77: \u00a7fHologram removed.");
  } catch (e) {}
}

export function finishedBatches(before, after) {
  const open = new Set(after.map(t => t.s));
  return [...new Set(before.map(t => t.s))].filter(s => s && !open.has(s));
}

export function queueGhostErase(box, say) {
  if (!box) return;
  const list = eraseList();
  const s = say ? system.currentTick + "_" + ++batchNo : undefined;
  for (let x = Math.floor(box.min.x / TILE) * TILE; x <= box.max.x; x += TILE) {
    for (let z = Math.floor(box.min.z / TILE) * TILE; z <= box.max.z; z += TILE) {
      list.push({ dim: box.dim, s, min: { x: Math.max(x, box.min.x), y: box.min.y, z: Math.max(z, box.min.z) }, max: { x: Math.min(x + TILE - 1, box.max.x), y: box.max.y, z: Math.min(z + TILE - 1, box.max.z) } });
    }
  }
  eraseSave(list);
}

export function ghostEraseStand(stand) {
  const gs = states.get(stand.id);
  const c = buildCache.get(stand.id);
  const tb = c && ((c.rec && c.rec.tbox) || c.box);
  let box = tb ? { dim: c.dim, min: tb.min, max: tb.max } : null;
  for (const other of [savedBox(stand), gs && gs.oldBox]) {
    if (other) box = box ? merge(box, other) : other;
  }
  queueGhostErase(box, true);
  if (gs) {
    gs.pending = null;
    gs.oldBox = null;
  }
}

let eraseBusy = false;

let eraseArea = null;

function setEraseArea(t) {
  const want = t ? [t.dim, t.min.x, t.min.z, t.max.x, t.max.z].join("|") : null;
  if (want === (eraseArea && eraseArea.key)) return;
  if (eraseArea) {
    try {
      areaRemove(world.getDimension(eraseArea.dim), ERASE_AREA);
    } catch (e) {}
    eraseArea = null;
  }
  if (!t) return;
  try {
    if (areaAdd(world.getDimension(t.dim), t.min.x + " 0 " + t.min.z + " " + t.max.x + " 0 " + t.max.z, ERASE_AREA)) eraseArea = { key: want, dim: t.dim };
  } catch (e) {}
}

function* eraseQueued() {
  const list = eraseList();
  const left = [];
  let wait = null;
  if (!air) air = mc.BlockPermutation.resolve("minecraft:air");
  for (const t of list) {
    try {
      const dim = world.getDimension(t.dim);
      const q = dim.getBlocks(new BlockVolume(t.min, t.max), { includeTags: [TAG] }, false);
      const found = [...q.getBlockLocationIterator()];
      const failed = [];
      yield* pasteCells(dim, found, () => air, failed);
      if (failed.length) {
        left.push(t);
        if (!wait) wait = t;
      }
    } catch (e) {
      left.push(t);
      if (!wait) wait = t;
    }
    yield;
  }
  const now = eraseList();
  const rest = left.concat(now.slice(list.length));
  eraseSave(rest);
  setEraseArea(wait);
  for (const s of finishedBatches(list, rest)) holoGone();
}

system.runInterval(() => {
  if (!LEAD || eraseBusy) return;
  if (!eraseList().length) {
    setEraseArea(null);
    return;
  }
  eraseBusy = true;
  system.runJob((function* () {
    try {
      yield* eraseQueued();
    } catch (e) {}
    eraseBusy = false;
  })());
}, ERASE_TICKS);

function* eraseGhosts(stand, keep, newBox, say) {
  const old = savedBox(stand);
  if (!old) return;
  const dim = world.getDimension(old.dim);
  const found = locations(dim, old.min, old.max, { includeTags: [TAG] });
  yield;
  if (!found) {
    if (say) queueGhostErase(old, true);
    return;
  }
  if (!found.length) {
    if (say) holoGone();
    return;
  }
  if (!air) air = mc.BlockPermutation.resolve("minecraft:air");
  const gone = keep && old.dim === (newBox ? newBox.dim : old.dim) ? found.filter(l => !keep.has(key(l.x, l.y, l.z))) : found;
  const failed = [];
  yield* pasteCells(dim, gone, () => air, failed);
  if (failed.length) queueGhostErase(old, say);
  else if (say) holoGone();
}

function* eraseBox(box) {
  const dim = world.getDimension(box.dim);
  const found = locations(dim, box.min, box.max, { includeTags: [TAG] });
  yield;
  if (!found || !found.length) return;
  if (!air) air = mc.BlockPermutation.resolve("minecraft:air");
  yield* pasteCells(dim, found, () => air);
}

function chunkLoaded(dimId, at) {
  if (!at) return false;
  try {
    return !!world.getDimension(dimId).getBlock(at);
  } catch (e) {
    return false;
  }
}

function* clearJob(stand, gs, say) {
  gs.pending = null;
  yield* eraseGhosts(stand, null, null, say);
  saveBox(stand, null);
  gs.oldBox = null;
}

function run(stand, gs, gen) {
  gs.running = true;
  system.runJob((function* () {
    try {
      yield* gen;
    } catch (e) {
    }
    gs.running = false;
  })());
}

export function showsHologram(stand) {
  try {
    return stand.typeId === "minecraft:armor_stand" && !!handItem(stand);
  } catch (e) {
    return false;
  }
}

const SWEEP_TICKS = 200;
const SWEEP_R = 48;
const SWEEP_Y = 64;
let sweeping = false;

function liveBoxes(dimId) {
  const out = [];
  for (const [, c] of buildCache) {
    if (c.dim !== dimId || !c.box || !c.stand) continue;
    let ok = false;
    try {
      ok = c.stand.isValid && showsHologram(c.stand) && !standState(c.stand).hid;
    } catch (e) {}
    if (ok) out.push(c.box);
  }
  for (const gs of states.values()) {
    if (gs.running && gs.oldBox && gs.oldBox.dim === dimId) out.push(gs.oldBox);
  }
  return out;
}

export function strayGhosts(found, boxes) {
  return found.filter(l => !boxes.some(b => l.x >= b.min.x && l.x <= b.max.x && l.y >= b.min.y && l.y <= b.max.y && l.z >= b.min.z && l.z <= b.max.z));
}

function* sweepStray() {
  if (!air) air = mc.BlockPermutation.resolve("minecraft:air");
  for (const player of world.getPlayers()) {
    const dim = player.dimension;
    const l = player.location;
    const range = dim.heightRange;
    const found = locations(dim,
      { x: Math.floor(l.x) - SWEEP_R, y: Math.max(range.min, Math.floor(l.y) - SWEEP_Y), z: Math.floor(l.z) - SWEEP_R },
      { x: Math.floor(l.x) + SWEEP_R, y: Math.min(range.max - 1, Math.floor(l.y) + SWEEP_Y), z: Math.floor(l.z) + SWEEP_R },
      { includeTags: [TAG] });
    yield;
    if (!found || !found.length) continue;
    yield* pasteCells(dim, strayGhosts(found, liveBoxes(dim.id)), () => air);
  }
}

const SWEEP_WAIT = 600;
let sweepStart = -1;

system.runInterval(() => {
  if (!LEAD || sweeping) return;
  if (sweepStart < 0) sweepStart = system.currentTick;
  if (system.currentTick - sweepStart < SWEEP_WAIT) return;
  sweeping = true;
  system.runJob((function* () {
    try {
      yield* sweepStray();
    } catch (e) {}
    sweeping = false;
  })());
}, SWEEP_TICKS);

function candidates() {
  const players = world.getPlayers();
  const out = [];
  for (const [, c] of buildCache) {
    let ok = false;
    try {
      ok = !!c.stand && c.stand.isValid;
    } catch (e) {}
    if (!ok || !c.box) continue;
    let best = Infinity;
    for (const p of players) {
      if (p.dimension.id !== c.dim) continue;
      const l = p.location;
      const dx = Math.max(c.box.min.x - l.x, 0, l.x - c.box.max.x);
      const dz = Math.max(c.box.min.z - l.z, 0, l.z - c.box.max.z);
      best = Math.min(best, dx * dx + dz * dz);
    }
    if (best <= NEAR * NEAR) out.push({ stand: c.stand, d: best });
  }
  return out.sort((p, q) => p.d - q.d).slice(0, MAX_STANDS).map(x => x.stand);
}

system.runInterval(() => {
  if (!LEAD) return;
  const now = system.currentTick;
  const on = ghostOn();
  const want = new Set();
  if (on) {
    for (const stand of candidates()) {
      want.add(stand.id);
      let gs = states.get(stand.id);
      if (!gs) states.set(stand.id, gs = { key: "", shell: false, running: false, changeT: 0, stand, oldBox: null });
      gs.stand = stand;
      try {
        gs.at = stand.location;
      } catch (e) {}
      if (gs.running) continue;
      const holds = showsHologram(stand);
      let model = false;
      try {
        model = isModelBuild(handItem(stand));
      } catch (e) {}
      const a = holds && !model ? standBuild(stand) : null;
      let hidden = false;
      try {
        hidden = !!standState(stand).hid;
      } catch (e) {}
      if (!a && holds && !model && !hidden) {
        let pending = false;
        try {
          pending = !!buildOf(stand);
        } catch (e) {}
        if (pending) continue;
      }
      if (!a || hidden) {
        if (gs.key) {
          gs.key = "";
          run(stand, gs, clearJob(stand, gs, !holds));
        }
        continue;
      }
      const k = placeKey(a);
      if (k !== gs.key) {
        gs.key = k;
        gs.shell = true;
        gs.changeT = now;
        run(stand, gs, ghostJob(stand, a, true, gs));
      } else if (gs.pending && now >= gs.retryAt) {
        run(stand, gs, retryJob(stand, gs));
      }
    }
  }
  for (const [id, gs] of states) {
    if (want.has(id) || gs.running) continue;
    let ok = false;
    try {
      ok = gs.stand.isValid;
    } catch (e) {}
    if (ok && gs.key) {
      gs.key = "";
      run(gs.stand, gs, clearJob(gs.stand, gs));
    } else if (!ok && gs.oldBox) {
      const box = gs.oldBox;
      gs.oldBox = null;
      gs.key = "";
      queueGhostErase(box, chunkLoaded(box.dim, gs.at));
      states.delete(id);
    } else if (!gs.key || !ok) states.delete(id);
  }
}, 2);

export function ghostRefresh(stand) {
  const gs = states.get(stand.id);
  if (gs) gs.key = "";
}

export function ghostToggled() {
  for (const [, c] of buildCache) {
    let ok = false;
    try {
      ok = !!c.stand && c.stand.isValid;
    } catch (e) {}
    if (!ok) continue;
    try {
      saveStand(c.stand, standState(c.stand));
    } catch (e) {}
    if (ghostOn() || !savedBox(c.stand)) continue;
    let gs = states.get(c.stand.id);
    if (gs && gs.running) continue;
    if (!gs) states.set(c.stand.id, gs = { key: "", shell: false, running: false, changeT: 0, stand: c.stand, oldBox: null });
    gs.key = "";
    run(c.stand, gs, clearJob(c.stand, gs));
  }
}

world.afterEvents.playerBreakBlock.subscribe((ev) => {
  if (!LEAD || !ghostOn()) return;
  const l = ev.block.location, dim = ev.block.dimension;
  for (const gs of states.values()) {
    const a = gs.a;
    if (!a || gs.running || !gs.oldBox || gs.oldBox.dim !== dim.id) continue;
    const b = fromWorld(a, l.x, l.y, l.z);
    if (!b || !b.p || !visible(a, b) || flowLiquid(b)) continue;
    const perm = permFor(a, b);
    if (!perm) return;
    const put = () => {
      try {
        const blk = dim.getBlock(l);
        if (blk && blk.isAir) blk.setPermutation(perm);
        return true;
      } catch (e) {
        return false;
      }
    };
    if (!put()) system.run(put);
    return;
  }
});

export function ghostPlacements() {
  const out = [];
  for (const gs of states.values()) {
    if (!gs.a || !gs.oldBox) continue;
    let ok = false;
    try {
      ok = gs.stand.isValid;
    } catch (e) {}
    if (ok) out.push({ a: gs.a, stand: gs.stand, dim: gs.oldBox.dim });
  }
  return out;
}

