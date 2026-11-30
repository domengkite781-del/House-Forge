import { areaAdd, areaRemove } from "./areas.js";
import { saveStand, standState } from "./stands.js";
import { blocksOf, buildOf, handCache, handItem } from "./structures.js";
import { GROUPS, PARTS, infoReady } from "./info.js";
import { system, world } from "@minecraft/server";
import { turn } from "./geometry.js";
import { LEAD } from "./leader.js";
import { AUTO_PARTS_KEY } from "./config.js";

export const VIEW_R = 80;
export const partChecked = new Map();

export function autoCenter(stand) {
  try {
    const st = standState(stand);
    const item = handItem(stand) || st.b || "";
    if (!infoReady) return;
    if (item && PARTS[item] && partChecked.get(stand.id) !== item) {
      const pb = buildOf(stand);
      const pd = pb ? blocksOf(pb) : null;
      if (pd) {
        partChecked.set(stand.id, item);
        spawnParts(stand, item, pd);
      }
    }
    if (st.ci === item) return;
    const first = st.ci === undefined;
    if (first && !(item && PARTS[item])) {
      st.ci = item;
      saveStand(stand, st);
      return;
    }
    if (!item) {
      st.ci = "";
      saveStand(stand, st);
      return;
    }
    const build = buildOf(stand);
    const data = build ? blocksOf(build) : null;
    if (!data) return;
    st.ci = item;
    const z = data.size;
    if (!st.c && !PARTS[item] && Math.sqrt(z.x * z.x + z.y * z.y + z.z * z.z) > VIEW_R) st.c = true;
    saveStand(stand, st);
    if (PARTS[item]) spawnParts(stand, item, data, first);
  } catch (e) {}
}

export const PEND_KEY = "bpl:pend";
export let pendStands = null;
export let partSync = false;

export function pendList() {
  if (pendStands) return pendStands;
  try {
    const raw = world.getDynamicProperty(PEND_KEY);
    pendStands = typeof raw === "string" ? JSON.parse(raw) : [];
  } catch (e) {
    pendStands = [];
  }
  return pendStands;
}

export function pendSave() {
  try {
    world.setDynamicProperty(PEND_KEY, pendStands && pendStands.length ? JSON.stringify(pendStands) : undefined);
  } catch (e) {}
}

export function partSpot(base, from, to, rot) {
  const [dx, dz] = turn(to.at[0] - from.at[0], to.at[2] - from.at[2], rot);
  return { x: Math.floor(base.x) + dx + 0.5, y: Math.floor(base.y + 0.001) + to.at[1] - from.at[1], z: Math.floor(base.z) + dz + 0.5 };
}

export function partLayer(st, from, to, top) {
  if (st.ly < 0) return { ly: -1, hid: null };
  const ly = st.ly + from.at[1] - to.at[1];
  if (ly >= 0 && ly <= top) return { ly, hid: false };
  const lm = st.lm || 0;
  if (ly > top) return { ly: top, hid: lm !== 1 };
  return { ly: 0, hid: lm !== 2 };
}

export function groundUnder(dim, pos) {
  try {
    const b = dim.getBlock({ x: Math.floor(pos.x), y: Math.floor(pos.y + 0.001) - 1, z: Math.floor(pos.z) });
    if (b && (b.isAir || b.isLiquid)) b.setType("minecraft:grass_block");
  } catch (e) {}
}

export function siblingsOf(dim, g, near, rot) {
  const out = new Map();
  let list = [];
  try {
    list = dim.getEntities({ type: "minecraft:armor_stand" });
  } catch (e) {}
  let from = null, base = null, r = 0;
  if (near) {
    const ni = handItem(near) || standState(near).b;
    from = ni && PARTS[ni];
    base = near.location;
    r = rot ?? standState(near).rot;
  }
  for (const e of list) {
    const it = handItem(e) || standState(e).b;
    if (!it || !PARTS[it] || PARTS[it].g !== g || out.has(it)) continue;
    if (from) {
      if (e.id === near.id) {
        out.set(it, e);
        continue;
      }
      const at = partSpot(base, from, PARTS[it], r);
      const l = e.location;
      if (Math.abs(l.x - at.x) > 2.5 || Math.abs(l.z - at.z) > 2.5 || Math.abs(l.y - at.y) > 3) continue;
    }
    out.set(it, e);
  }
  return out;
}

export function partSettings(st, from, to, top) {
  const L = partLayer(st, from, to, top);
  const out = { rot: st.rot, mx: st.mx, mz: st.mz, y: st.y, c: st.c, op: st.op, opv: st.opv, grid: st.grid, ah: st.ah, lm: st.lm, ly: L.ly };
  if (L.hid !== null) out.hid = L.hid;
  if (st.own) out.own = st.own;
  return out;
}

export function autoPartsOn() {
  try {
    return world.getDynamicProperty(AUTO_PARTS_KEY) !== false;
  } catch (e) {
    return true;
  }
}

export function spawnParts(stand, item, data, first) {
  if (!autoPartsOn()) return;
  const me = PARTS[item];
  const group = me && GROUPS[me.g];
  if (!group || group.length < 2) return;
  const dim = stand.dimension;
  const st = standState(stand);
  const have = siblingsOf(dim, me.g, stand);
  let yaw = 0;
  try {
    yaw = stand.getRotation().y;
  } catch (e) {}
  const base = stand.location;
  const top = data.size.y - 1;
  groundUnder(dim, base);
  const list = pendList();
  for (let i = list.length - 1; i >= 0; i--) if (list[i].g === me.g) list.splice(i, 1);
  let x1 = Infinity, z1 = Infinity, x2 = -Infinity, z2 = -Infinity, added = 0;
  for (const p of group) {
    const at = partSpot(base, me, p, st.rot);
    x1 = Math.min(x1, at.x);
    z1 = Math.min(z1, at.z);
    x2 = Math.max(x2, at.x);
    z2 = Math.max(z2, at.z);
    if (p.item === item || have.has(p.item)) continue;
    list.push({ dim: dim.id, x: at.x, y: at.y, z: at.z, item: p.item, g: me.g, yaw, st: partSettings(st, me, p, top) });
    added++;
  }
  pendSave();
  placePending();
}


export function placePending() {
  const list = pendList();
  if (!list.length) return;
  let changed = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const r = list[i];
    let dim, blk;
    try {
      dim = world.getDimension(r.dim);
      blk = dim.getBlock({ x: Math.floor(r.x), y: Math.floor(r.y), z: Math.floor(r.z) });
    } catch (e) {}
    if (!blk) {
      if (!r.area && dim && list.filter(x => x.area).length < 2) {
        const name = "bplp_" + Math.floor(Math.random() * 1e6);
        if (areaAdd(dim, "circle " + Math.floor(r.x) + " " + Math.floor(r.y) + " " + Math.floor(r.z) + " 0", name)) {
          r.area = name;
          changed = true;
        }
      }
      continue;
    }
    list.splice(i, 1);
    changed = true;
    if (r.area) areaRemove(dim, r.area);
    try {
      const near = dim.getEntities({ type: "minecraft:armor_stand", location: { x: r.x, y: r.y, z: r.z }, maxDistance: 1.5 });
      if (near.some(e => handItem(e) === r.item)) continue;
      groundUnder(dim, r);
      const e = dim.spawnEntity("minecraft:armor_stand", { x: r.x, y: r.y, z: r.z });
      try {
        e.setRotation({ x: 0, y: r.yaw });
      } catch (err) {}
      e.runCommand("replaceitem entity @s slot.weapon.mainhand 0 " + r.item);
      handCache.set(e.id, { item: r.item, t: system.currentTick });
      const nst = standState(e);
      Object.assign(nst, r.st, { b: r.item, ci: r.item, gift: null });
      partSync = true;
      try {
        saveStand(e, nst);
      } finally {
        partSync = false;
      }
    } catch (e) {}
  }
  if (changed) {
    pendSave();
  }
}

system.runInterval(() => {
  if (LEAD) placePending();
}, 40);

export function syncParts(stand, st) {
  if (partSync) return;
  let item;
  try {
    item = handItem(stand) || st.b;
  } catch (e) {
    return;
  }
  const me = item && PARTS[item];
  if (!me) return;
  const key = [st.rot, st.mx, st.mz, st.y, st.c, st.op, st.grid, st.ah, st.ly, st.lm].join(",");
  if (st.ps === key) return;
  const turned = st.psr !== undefined && st.psr !== st.rot;
  const oldRot = turned ? st.psr : st.rot;
  st.ps = key;
  st.psr = st.rot;
  partSync = true;
  try {
    const build = buildOf(stand);
    const data = build ? blocksOf(build) : null;
    const top = data ? data.size.y - 1 : 1023;
    const dim = stand.dimension;
    for (const [it, s] of siblingsOf(dim, me.g, stand, turned ? oldRot : st.rot)) {
      if (s.id === stand.id) continue;
      const to = PARTS[it];
      const ns = standState(s);
      Object.assign(ns, partSettings(st, me, to, top), { ps: key, psr: st.rot });
      if (turned) {
        const at = partSpot(stand.location, me, to, st.rot);
        groundUnder(dim, at);
        try {
          s.teleport(at);
        } catch (e) {}
      }
      saveStand(s, ns);
    }
  } catch (e) {
  } finally {
    partSync = false;
  }
}
