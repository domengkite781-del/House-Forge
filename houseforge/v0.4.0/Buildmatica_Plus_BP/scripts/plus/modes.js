import { fromWorld, toWorld, turn } from "./geometry.js";
import { GameMode, system } from "@minecraft/server";
import { LOOK_REACH, MODE_KEY, REACH, WALK_PER_RUN } from "./config.js";
import { sameBlock, tagGet, tagSet } from "./stands.js";
import { tryPlace } from "./placing.js";
import { placesFree } from "./menu.js";
import { activeBuilds } from "./standcache.js";
import { canEditBuild } from "./access.js";

export const bucketCache = new WeakMap();
export const doneCells = new Map();
export const PATH_AHEAD = 4.5;
export const PATH_PER_RUN = 2;

export function bucketsOf(data) {
  let m = bucketCache.get(data);
  if (m) return m;
  m = new Map();
  for (const b of data.list) {
    if (b.second) continue;
    const k = (b.x >> 3) + "," + (b.y >> 3) + "," + (b.z >> 3);
    let arr = m.get(k);
    if (!arr) m.set(k, arr = []);
    arr.push(b);
  }
  bucketCache.set(data, m);
  return m;
}

export function localOf(a, x, y, z) {
  const [du, dv] = turn(x - a.bx - a.data.pu, z - a.bz - a.data.pv, (4 - a.rot) % 4);
  return { x: Math.round(a.data.pu + du) - 1, y: y - a.by, z: Math.round(a.data.pv + dv) - 1 };
}

export function doneMap(a) {
  const k = a.bx + "," + a.by + "," + a.bz + "," + a.rot + "," + a.data.size.x;
  let m = doneCells.get(k);
  if (!m) {
    if (doneCells.size > 32) doneCells.clear();
    doneCells.set(k, m = new WeakMap());
  }
  return m;
}

export const WALK_RANGE_KEY = "bpl:walkrange";
export const WALK_RANGES = [5, 10, 15, 20, 25, 32];

export function walkRange(player) {
  const r = setting(player, WALK_RANGE_KEY, REACH);
  return WALK_RANGES.includes(r) ? r : REACH;
}

export function barReach(player) {
  const mode = setting(player, MODE_KEY, "none");
  return mode === "walk" ? walkRange(player) : mode === "look" ? LOOK_REACH : 2;
}

export function printerMode(player, free, builds) {
  const reach = walkRange(player);
  const eye = player.getHeadLocation();
  const feet = player.location;
  const mv = player.getVelocity();
  const v = Math.hypot(mv.x, mv.z) > 0.03 ? mv : player.getViewDirection();
  const fl = Math.hypot(v.x, v.z) || 1;
  const fx = v.x / fl, fz = v.z / fl;
  const sx = Math.floor(feet.x), sy = Math.floor(feet.y + 0.01) - 1, sz = Math.floor(feet.z);
  const now = system.currentTick;
  const dim = player.dimension;
  const picks = [];
  for (const a of builds) {
    const done = doneMap(a);
    const lp = localOf(a, Math.floor(eye.x), Math.floor(eye.y), Math.floor(eye.z));
    const bk = bucketsOf(a.data);
    for (let bx = (lp.x - reach) >> 3; bx <= (lp.x + reach) >> 3; bx++) {
      for (let by = (lp.y - reach) >> 3; by <= (lp.y + reach) >> 3; by++) {
        for (let bz = (lp.z - reach) >> 3; bz <= (lp.z + reach) >> 3; bz++) {
          const arr = bk.get(bx + "," + by + "," + bz);
          if (!arr) continue;
          for (const b of arr) {
            const dt = done.get(b);
            if (dt !== undefined && now - dt < 200) continue;
            const w = toWorld(a, b);
            const ex = w.x + 0.5 - eye.x, ey = w.y + 0.5 - eye.y, ez = w.z + 0.5 - eye.z;
            if (ex * ex + ey * ey + ez * ez > reach * reach) continue;
            if (insidePlayer(player, w.x, w.y, w.z)) continue;
            const dx = w.x - sx, dy = w.y - sy, dz = w.z - sz;
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
            const h = Math.hypot(dx, dz);
            const ahead = h > 0 ? (dx * fx + dz * fz) / h : 0;
            let score = dist - ahead * Math.min(dist, 4) + dist * 0.05;
            let path = false;
            if (w.y <= sy && w.y >= sy - 1) {
              const rx = w.x + 0.5 - feet.x, rz = w.z + 0.5 - feet.z;
              const along = rx * fx + rz * fz;
              const side = Math.abs(rx * fz - rz * fx);
              if (along > -1.2 && along < PATH_AHEAD && side < 1.6) {
                score = -1000 + Math.max(0, along) * 10 + side * 3 + (sy - w.y) * 5;
                path = true;
              }
            }
            picks.push({ a, b, w, done, score, path });
          }
        }
      }
    }
  }
  picks.sort((p, q) => p.score - q.score);
  let left = WALK_PER_RUN, pathLeft = PATH_PER_RUN, checks = 0;
  for (const pk of picks) {
    if (left <= 0 && pathLeft <= 0) return;
    if (pk.path ? pathLeft <= 0 : left <= 0) continue;
    if (++checks > 600) return;
    let blk;
    try {
      blk = dim.getBlock(pk.w);
    } catch (e) {}
    if (blk && sameBlock(blk.typeId, pk.b.p.type.id)) {
      pk.done.set(pk.b, now);
      continue;
    }
    if (tryPlace(player, free, pk.a, pk.b)) {
      if (pk.path) pathLeft--;
      else left--;
    }
  }
}

export function insidePlayer(player, x, y, z) {
  const l = player.location;
  return x + 1 > l.x - 0.3 && x < l.x + 0.3 && z + 1 > l.z - 0.3 && z < l.z + 0.3 && y + 1 > l.y && y < l.y + 1.8;
}

export function lookMode(player, free, builds) {
  const dim = player.dimension;
  const eye = player.getHeadLocation();
  const d = player.getViewDirection();
  let x = Math.floor(eye.x), y = Math.floor(eye.y), z = Math.floor(eye.z);
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = sx ? Math.abs(1 / d.x) : Infinity;
  const tdy = sy ? Math.abs(1 / d.y) : Infinity;
  const tdz = sz ? Math.abs(1 / d.z) : Infinity;
  let tx = sx > 0 ? (x + 1 - eye.x) * tdx : sx < 0 ? (eye.x - x) * tdx : Infinity;
  let ty = sy > 0 ? (y + 1 - eye.y) * tdy : sy < 0 ? (eye.y - y) * tdy : Infinity;
  let tz = sz > 0 ? (z + 1 - eye.z) * tdz : sz < 0 ? (eye.z - z) * tdz : Infinity;
  let stop = LOOK_REACH;
  try {
    const hit = player.getBlockFromViewDirection({ maxDistance: LOOK_REACH });
    if (hit) {
      const hx = hit.block.location.x + hit.faceLocation.x - eye.x;
      const hy = hit.block.location.y + hit.faceLocation.y - eye.y;
      const hz = hit.block.location.z + hit.faceLocation.z - eye.z;
      stop = Math.sqrt(hx * hx + hy * hy + hz * hz);
    }
  } catch (e) {}
  try {
    if (player.getEntitiesFromViewDirection({ maxDistance: Math.max(0.5, stop), type: "minecraft:armor_stand" }).length) return;
  } catch (e) {}
  let t = 0;
  while (t <= stop) {
    if (!insidePlayer(player, x, y, z)) {
      for (const a of builds) {
        const b = fromWorld(a, x, y, z);
        if (b && tryPlace(player, free, a, b)) return;
      }
    }
    if (tx < ty && tx < tz) {
      t = tx;
      tx += tdx;
      x += sx;
    } else if (ty < tz) {
      t = ty;
      ty += tdy;
      y += sy;
    } else {
      t = tz;
      tz += tdz;
      z += sz;
    }
  }
}

export function setting(player, k, def) {
  const t = tagGet(player, k);
  if (t !== undefined) return t;
  try {
    const v = player.getDynamicProperty(k);
    if (v === undefined) return def;
    tagSet(player, k, v);
    return v;
  } catch (e) {
    return def;
  }
}

export function setSetting(player, k, v) {
  tagSet(player, k, v);
}

export function canPrint(player) {
  const mode = player.getGameMode();
  return mode !== GameMode.Spectator && mode !== GameMode.Adventure;
}

export function printFor(player) {
  if (!canPrint(player)) return;
  const mode = setting(player, MODE_KEY, "none");
  if (mode !== "look" && mode !== "walk") return;
  const free = placesFree(player);
  const builds = activeBuilds(player).filter(a => canEditBuild(player, a));
  if (!builds.length) return;
  if (mode === "walk") printerMode(player, free, builds);
  else lookMode(player, free, builds);
}
