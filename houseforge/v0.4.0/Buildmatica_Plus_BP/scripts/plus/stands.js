import { blocksOf, buildOf, equipped, handItem, handLoading } from "./structures.js";
import { BUILD_MODEL, infoReady } from "./info.js";
import { EquipmentSlot, system, world } from "@minecraft/server";
import { HELMETS, STAND_KEY, stands } from "./config.js";
import { turn } from "./geometry.js";
import { syncParts } from "./parts.js";
import { LEAD } from "./leader.js";

export function hasHelmet(stand) {
  const id = equipped(stand, EquipmentSlot.Head);
  if (id !== undefined) return HELMETS.has(id);
  for (const h of HELMETS) {
    try {
      const r = stand.runCommand("testfor @s[hasitem={item=" + h.slice(10) + ",location=slot.armor.head}]");
      if (r.successCount > 0) return true;
    } catch (e) {}
  }
  return false;
}

export function farStand(player) {
  let best = null, bestD = Infinity;
  try {
    for (const stand of player.dimension.getEntities({ type: "minecraft:armor_stand" })) {
      if (!buildOf(stand)) continue;
      const own = standState(stand).own;
      if (own && own !== player.id) continue;
      const dx = stand.location.x - player.location.x, dz = stand.location.z - player.location.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = { stand, dx, dz };
      }
    }
  } catch (e) {}
  if (!best) return null;
  const dirs = ["south", "south-west", "west", "north-west", "north", "north-east", "east", "south-east"];
  const ang = Math.atan2(-best.dx, best.dz) * 180 / Math.PI;
  return { stand: best.stand, dist: Math.round(Math.sqrt(bestD)), dir: dirs[((Math.round(ang / 45) % 8) + 8) % 8] };
}

export function farBuildText(player) {
  const f = farStand(player);
  return f ? "No build near you. Your nearest build is " + f.dist + " blocks " + f.dir + "." : "No build near you.";
}

export function standsNear(dim, location, maxDistance) {
  const out = [];
  for (const type of ["minecraft:armor_stand", "bmg:anchor"]) {
    try {
      out.push(...dim.getEntities({ type, location, maxDistance }));
    } catch (e) {}
  }
  return out;
}

export function makeAnchor(player) {
  const l = player.location;
  return player.dimension.spawnEntity("bmg:anchor", { x: Math.floor(l.x) + 0.5, y: Math.floor(l.y + 0.01), z: Math.floor(l.z) + 0.5 });
}

export const STAND_DEF = { rot: 0, mx: 0, mz: 0, y: 0, ly: -1, lm: 0, c: false, b: "", op: 8, opv: 2, grid: true, ah: true, hid: false };
export const OPACITY = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export function buildCode(item) {
  if (!item) return 0;
  let h = 0x811c9dc5;
  for (let i = 0; i < item.length; i++) {
    h ^= item.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h % 999983) + 1;
}

export const SAME_AS = {
  "minecraft:dirt": ["minecraft:grass_block", "minecraft:mycelium"],
  "minecraft:grass_block": ["minecraft:dirt"],
  "minecraft:grass_path": ["minecraft:dirt"],
  "minecraft:dirt_path": ["minecraft:dirt"],
  "minecraft:farmland": ["minecraft:dirt"],
  "minecraft:mycelium": ["minecraft:dirt"],
  "minecraft:podzol": ["minecraft:dirt"],
  "minecraft:water": ["minecraft:flowing_water"],
  "minecraft:flowing_water": ["minecraft:water"],
  "minecraft:lava": ["minecraft:flowing_lava"],
  "minecraft:flowing_lava": ["minecraft:lava"]
};

for (const n of ["furnace", "blast_furnace", "smoker", "redstone_lamp", "redstone_ore", "deepslate_redstone_ore"]) {
  const off = "minecraft:" + n, on = "minecraft:lit_" + n;
  SAME_AS[off] = (SAME_AS[off] || []).concat(on);
  SAME_AS[on] = (SAME_AS[on] || []).concat(off);
}

export function sameBlock(have, want) {
  return have === want || (SAME_AS[want] ? SAME_AS[want].includes(have) : false);
}

export function tagGet(ent, key) {
  try {
    const pre = key + "=";
    const t = ent.getTags().find(x => x.startsWith(pre));
    return t === undefined ? undefined : JSON.parse(t.slice(pre.length));
  } catch (e) {
    return undefined;
  }
}

export function tagSet(ent, key, val) {
  try {
    const pre = key + "=";
    for (const t of ent.getTags()) if (t.startsWith(pre)) ent.removeTag(t);
    if (val !== undefined && val !== null) ent.addTag(pre + JSON.stringify(val));
  } catch (e) {}
}

export function standState(stand) {
  let st = stands.get(stand.id);
  if (!st) {
    st = Object.assign({}, STAND_DEF);
    const shared = tagGet(stand, STAND_KEY);
    if (shared && typeof shared === "object") Object.assign(st, shared);
    else {
      try {
        const raw = stand.getDynamicProperty(STAND_KEY);
        if (typeof raw === "string") {
          Object.assign(st, JSON.parse(raw));
          tagSet(stand, STAND_KEY, st);
        }
      } catch (e) {}
    }
    if (st.opv !== 2) {
      st.op = 8;
      st.opv = 2;
    }
    stands.set(stand.id, st);
  }
  return st;
}

export function cornerOffset(data, rot) {
  const sx = data.size.x, sz = data.size.z;
  let minX = Infinity, maxZ = -Infinity;
  for (const [x, z] of [[0, 0], [sx - 1, 0], [0, sz - 1], [sx - 1, sz - 1]]) {
    const [du, dv] = turn(x + 1 - data.pu, z + 1 - data.pv, rot);
    minX = Math.min(minX, Math.round(data.pu + du));
    maxZ = Math.max(maxZ, Math.round(data.pv + dv));
  }
  return { x: 1 - minX, z: -1 - maxZ };
}

export function shownAt(st, data) {
  const off = !data ? { x: 0, z: 0 } : st.c ? { x: -data.cx, z: -data.cz } : cornerOffset(data, st.rot);
  return {
    rot: st.rot,
    x: st.mx + off.x,
    y: st.y,
    z: st.mz + off.z,
    ly: data ? Math.min(st.ly, data.size.y - 1) : st.ly,
    lm: st.lm || 0
  };
}

export function isModelBuild(item) {
  return !!item && BUILD_MODEL[item] === true;
}

export function modelShown(stand, st) {
  if (!st || st.hid) return false;
  try {
    if (stand.typeId !== "minecraft:armor_stand") return false;
    const item = handItem(stand);
    return !!item && isModelBuild(item) && (!st.b || st.b === item);
  } catch (e) {
    return false;
  }
}

export function syncStand(stand, st, data) {
  if (!infoReady) return;
  let code = buildCode(st.b);
  if (!code) {
    try {
      code = buildCode(handItem(stand));
    } catch (e) {}
  }
  if (!code && handLoading()) {
    try {
      if (stand.getProperty("bmp:b")) return;
    } catch (e) {}
  }
  try {
    if (stand.getProperty("bmp:b") !== code) stand.setProperty("bmp:b", code);
  } catch (e) {}
  const want = shownAt(st, data);
  if (!modelShown(stand, st)) {
    want.ly = 1023;
    want.lm = 0;
  }
  for (const k of ["rot", "x", "y", "z", "ly", "lm"]) {
    try {
      if (stand.getProperty("bmp:" + k) !== want[k]) stand.setProperty("bmp:" + k, want[k]);
    } catch (e) {}
  }
}

export const dirtyDims = new Set();

export function saveStand(stand, st) {
  try {
    dirtyDims.add(stand.dimension.id);
  } catch (e) {}
  syncParts(stand, st);
  tagSet(stand, STAND_KEY, st);
  const build = buildOf(stand);
  syncStand(stand, st, build ? blocksOf(build) : null);
}

world.afterEvents.entityDie.subscribe(ev => {
  if (!LEAD) return;
  const dead = ev.deadEntity;
  let id, loc, dim;
  try {
    if (dead.typeId !== "minecraft:armor_stand") return;
    id = dead.id;
    loc = dead.location;
    dim = dead.dimension;
  } catch (e) {
    return;
  }
  const st = stands.get(id);
  const gift = st && st.gift;
  if (!gift) return;
  const sweep = () => {
    try {
      for (const it of dim.getEntities({ type: "minecraft:item", location: loc, maxDistance: 3 })) {
        const stack = it.getComponent("minecraft:item")?.itemStack;
        if (stack && stack.typeId === gift) {
          if (stack.amount > 1) {
            stack.amount -= 1;
            it.getComponent("minecraft:item").itemStack = stack;
          } else it.remove();
          return true;
        }
      }
    } catch (e) {}
    return false;
  };
  system.run(() => {
    if (!sweep()) system.runTimeout(sweep, 2);
  });
});
