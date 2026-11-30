import { standBuild, toWorld } from "./geometry.js";
import { system, world } from "@minecraft/server";
import { dropArea, layerCells } from "./progress.js";
import { autoCenter } from "./parts.js";
import { dirtyDims, sameBlock, saveStand, standState, syncStand } from "./stands.js";
import { blocksOf, buildOf, structureId } from "./structures.js";
import { setting } from "./modes.js";
import { SKIP_DECOR_KEY, flowLiquid, layerSkip } from "./placing.js";
import { tell } from "./jobs.js";
import { buildName } from "./menu.js";
import { LEAD } from "./leader.js";

export const FAR_KEY = "bpl:far";
export const buildCache = new Map();
export const standScan = new Map();
const SCAN_IDLE = 200;
const SCAN_DIRTY = 5;

function noteStand(ev) {
  try {
    const e = ev.entity;
    if (e.typeId === "minecraft:armor_stand" || e.typeId === "bmg:anchor") dirtyDims.add(e.dimension.id);
  } catch (err) {}
}

world.afterEvents.entitySpawn.subscribe(noteStand);
world.afterEvents.entityLoad.subscribe(noteStand);
export let farDirty = false;
export let farSavedAt = 0;

export function boxOf(a) {
  const sx = a.data.size.x, sy = a.data.size.y, sz = a.data.size.z;
  const min = { x: Infinity, y: a.by, z: Infinity }, max = { x: -Infinity, y: a.by + sy - 1, z: -Infinity };
  for (const [x, z] of [[0, 0], [sx - 1, 0], [0, sz - 1], [sx - 1, sz - 1]]) {
    const w = toWorld(a, { x, y: 0, z });
    min.x = Math.min(min.x, w.x);
    min.z = Math.min(min.z, w.z);
    max.x = Math.max(max.x, w.x);
    max.z = Math.max(max.z, w.z);
  }
  return { min, max };
}

export function nearBox(l, box, m) {
  return l.x >= box.min.x - m && l.x <= box.max.x + 1 + m && l.z >= box.min.z - m && l.z <= box.max.z + 1 + m && l.y >= box.min.y - m && l.y <= box.max.y + 1 + m;
}

export function farLoad() {
  try {
    const raw = world.getDynamicProperty(FAR_KEY);
    if (typeof raw !== "string") return;
    const all = JSON.parse(raw);
    for (const id of Object.keys(all)) {
      const r = all[id];
      if (r && r.item && r.box) buildCache.set(id, { rec: r, box: r.box, dim: r.dim, at: r.at, a: null, stand: null, pendLy: typeof r.layer === "number" && r.layer >= 0 ? r.layer : undefined });
    }
  } catch (e) {}
}

export function farSave() {
  if (!farDirty || system.currentTick - farSavedAt < 100) return;
  farDirty = false;
  farSavedAt = system.currentTick;
  const all = {};
  for (const [id, c] of buildCache) all[id] = c.rec;
  try {
    world.setDynamicProperty(FAR_KEY, JSON.stringify(all));
  } catch (e) {}
}

system.run(farLoad);

const tightCache = new WeakMap();

export function tightBox(a) {
  let t = tightCache.get(a.data);
  if (!t) {
    t = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
    for (const b of a.data.list) {
      if (b.x < t.x0) t.x0 = b.x;
      if (b.y < t.y0) t.y0 = b.y;
      if (b.z < t.z0) t.z0 = b.z;
      if (b.x > t.x1) t.x1 = b.x;
      if (b.y > t.y1) t.y1 = b.y;
      if (b.z > t.z1) t.z1 = b.z;
    }
    tightCache.set(a.data, t);
  }
  if (t.x0 === Infinity) return boxOf(a);
  const min = { x: Infinity, y: a.by + t.y0, z: Infinity }, max = { x: -Infinity, y: a.by + t.y1, z: -Infinity };
  for (const [x, z] of [[t.x0, t.z0], [t.x1, t.z0], [t.x0, t.z1], [t.x1, t.z1]]) {
    const w = toWorld(a, { x, y: 0, z });
    min.x = Math.min(min.x, w.x);
    min.z = Math.min(min.z, w.z);
    max.x = Math.max(max.x, w.x);
    max.z = Math.max(max.z, w.z);
  }
  return { min, max };
}

function noteIdentity(stand, a) {
  const st = standState(stand);
  const sig = a.build.id + "|" + a.data.size.x + "," + a.data.size.y + "," + a.data.size.z + "|" + a.data.list.length;
  if (st.sig === sig) return;
  const changed = st.sig !== undefined;
  st.sig = sig;
  if (changed) {
    st.hid = false;
    st.built = false;
    st.arm = 0;
    st.lyDone = false;
    st.nm = false;
    st.ly = -1;
    const l = stand.location;
    world.sendMessage("\u00a76Buildmatica Plus\u00a77: \u00a7fThe build on the stand at " + Math.floor(l.x) + " " + Math.floor(l.y) + " " + Math.floor(l.z) + " is now " + buildName(a.build.item) + ".");
  }
  saveStand(stand, st);
}

export function cacheBuild(stand, a, dim) {
  noteIdentity(stand, a);
  const sl = stand.location;
  const box = boxOf(a);
  const sst = standState(stand);
  const rec = { own: sst.own, built: sst.built === undefined ? sst.hid === true : sst.built === true, item: a.build.item, bx: a.bx, by: a.by, bz: a.bz, rot: a.rot, layer: a.layer, lm: a.lm, dim: dim.id, box, tbox: tightBox(a), at: { x: Math.floor(sl.x), y: Math.floor(sl.y), z: Math.floor(sl.z) } };
  const old = buildCache.get(stand.id);
  if (!old || JSON.stringify(old.rec) !== JSON.stringify(rec)) farDirty = true;
  buildCache.set(stand.id, { rec, box, dim: dim.id, at: rec.at, a, stand });
}

export function dropBuild(id) {
  if (buildCache.delete(id)) {
    farDirty = true;
    farSavedAt = -1000;
    system.run(farSave);
  }
  dropArea(id);
}

world.afterEvents.entityRemove.subscribe(ev => {
  dropBuild(ev.removedEntityId);
});


export function scanStands(dim) {
  const last = standScan.get(dim.id);
  if (last !== undefined && system.currentTick - last < (dirtyDims.has(dim.id) ? SCAN_DIRTY : SCAN_IDLE)) return;
  standScan.set(dim.id, system.currentTick);
  dirtyDims.delete(dim.id);
  const seen = new Set();
  for (const type of ["minecraft:armor_stand", "bmg:anchor"]) {
    let list = [];
    try {
      list = dim.getEntities({ type });
    } catch (e) {}
    for (const stand of list) {
      autoCenter(stand);
      const pend = buildCache.get(stand.id);
      if (pend && pend.pendLy !== undefined) {
        try {
          const pst = standState(stand);
          if (pst.ly >= 0 && pend.pendLy !== pst.ly) {
            pst.ly = pend.pendLy;
            saveStand(stand, pst);
          }
        } catch (e) {}
        pend.pendLy = undefined;
      }
      const a = standBuild(stand);
      if (a) {
        cacheBuild(stand, a, dim);
        seen.add(stand.id);
        try {
          syncStand(stand, standState(stand), a.data);
        } catch (e) {}
      } else if (buildOf(stand) === null) dropBuild(stand.id);
    }
  }
  for (const [id, c] of buildCache) {
    if (c.dim !== dim.id || seen.has(id)) continue;
    let loaded = false;
    try {
      loaded = !!dim.getBlock(c.at);
    } catch (e) {}
    if (loaded) dropBuild(id);
  }
  farSave();
}

world.afterEvents.playerInteractWithEntity.subscribe(ev => {
  if (!LEAD) return;
  const stand = ev.target;
  if (!stand || stand.typeId !== "minecraft:armor_stand") return;
  const dim = ev.player.dimension;
  const id = stand.id;
  const before = buildCache.get(id)?.rec?.item;
  let tries = 0;
  const job = system.runInterval(() => {
    standScan.delete(dim.id);
    try {
      scanStands(dim);
    } catch (e) {}
    const now = buildCache.get(id)?.rec?.item;
    if (++tries >= 12 || (now && now !== before)) system.clearRun(job);
  }, 2);
});

export function standHere(player, margin = 2) {
  const dim = player.dimension, l = player.location;
  scanStands(dim);
  let best = null, bestD = Infinity;
  for (const [, c] of buildCache) {
    if (c.dim !== dim.id || !c.stand || !nearBox(l, c.box, margin)) continue;
    let ok = false;
    try {
      ok = c.stand.isValid;
    } catch (e) {}
    if (!ok) continue;
    const cx = (c.box.min.x + c.box.max.x) / 2 - l.x, cz = (c.box.min.z + c.box.max.z) / 2 - l.z;
    const d = cx * cx + cz * cz;
    if (d < bestD) {
      bestD = d;
      best = c.stand;
    }
  }
  return best;
}

export function farHere(player) {
  const dim = player.dimension, l = player.location;
  for (const [, c] of buildCache) {
    if (c.dim !== dim.id || !nearBox(l, c.box, 2)) continue;
    let ok = false;
    try {
      ok = !!c.stand && c.stand.isValid;
    } catch (e) {}
    if (!ok) return c;
  }
  return null;
}

export function farLayer(player, c) {
  const a = farBuild(c);
  if (!a || a.layer < 0) return;
  const top = a.data.size.y - 1;
  const down = a.lm === 2;
  if (down ? a.layer <= 0 : a.layer >= top) return;
  const skip = setting(player, SKIP_DECOR_KEY, true) === true;
  for (const b of layerCells(a.data, a.layer)) {
    if (flowLiquid(b) || (skip && layerSkip(b.p.type.id))) continue;
    const w = player.dimension.getBlock(toWorld(a, b));
    if (!w || !sameBlock(w.typeId, b.p.type.id)) return;
  }
  const from = a.layer;
  a.layer += down ? -1 : 1;
  c.rec.layer = a.layer;
  c.pendLy = a.layer;
  farDirty = true;
  farSave();
  tell(player, "\u00a76Buildmatica Plus\u00a77: \u00a7fLayer \u00a7e" + (from + 1) + " \u00a77> \u00a7a" + (a.layer + 1));
}

export function farBuild(c) {
  if (c.a) return c.a;
  const r = c.rec;
  const data = blocksOf({ id: structureId(r.item), item: r.item });
  if (!data) return null;
  c.a = { own: r.own, data, build: { id: structureId(r.item), item: r.item }, bx: r.bx, by: r.by, bz: r.bz, rot: r.rot, layer: r.layer, lm: r.lm };
  return c.a;
}

export function activeBuilds(player) {
  const dim = player.dimension, l = player.location;
  scanStands(dim);
  const out = [];
  for (const [id, c] of buildCache) {
    if (c.dim !== dim.id || !nearBox(l, c.box, 8)) continue;
    let a = null;
    if (c.stand) {
      let ok = false;
      try {
        ok = c.stand.isValid;
      } catch (e) {}
      if (ok) {
        a = standBuild(c.stand);
        if (a) cacheBuild(c.stand, a, dim);
      } else {
        c.stand = null;
        c.a = null;
      }
    }
    if (!a) a = farBuild(c);
    if (a) out.push(a);
  }
  return out;
}
