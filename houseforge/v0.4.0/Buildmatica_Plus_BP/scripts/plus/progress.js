import { canEdit, lockText } from "./access.js";
import { areaAdd, areaRemove } from "./areas.js";
import { jobs, nearestStand } from "./camera.js";
import { GameMode, system, world } from "@minecraft/server";
import { LEAD } from "./leader.js";
import { barReach, setSetting, setting } from "./modes.js";
import { AUTO_STAND_KEY, MODE_KEY, SCAN } from "./config.js";
import { boxOf, buildCache, farHere, farLayer, nearBox, scanStands, standHere, tightBox } from "./standcache.js";
import { gridBoxFor } from "./partbox.js";
import { ghostRefresh } from "./ghost/ghost.js";
import { fromWorld, hangsFromBuild, standBuild, toWorld, visible } from "./geometry.js";
import { TAB_KEY, buildName, freshMenu } from "./menu.js";
import { AUTO_LAYER_KEY, SKIP_DECOR_KEY, flowLiquid, layerSkip } from "./placing.js";
import { sameBlock, saveStand, standState, standsNear, syncStand } from "./stands.js";
import { status, statusOf, tell } from "./jobs.js";
import { dropsOff, wholeBox } from "./autobuild.js";
import { blocksOf, buildOf, candidates, startScan } from "./structures.js";
import { lastPlaced } from "./ui/hud.js";

export const layerCache = new WeakMap();

export const wholeScan = new Map();
export const PTS_MAX = 48;
export const layerSeen = new Map();
export const wholeProg = new Map();
export const layerProg = new Map();
export const warnAt = new Map();
export const SHOW_PROG_KEY = "bpl:progress";
const SLOW_SCAN = 200;
export const COUNTER_KEY = "bpl:counter";
export const LAYER_PROG_KEY = "bpl:layerprog";
export const itemOfPerm = new WeakMap();

export function itemOf(b) {
  let id = itemOfPerm.get(b.p);
  if (id === undefined) {
    try {
      id = b.p.getItemStack(1)?.typeId || null;
    } catch (e) {
      id = null;
    }
    itemOfPerm.set(b.p, id);
  }
  return id;
}
export const jobEnd = new Map();
export const jobEndKind = new Map();
export const jobEndStand = new Map();
export const jobLastFrac = new Map();

export function jobStand(player) {
  const job = jobs.get(player.id);
  let id = job && job.standId;
  if (!id && system.currentTick - (jobEnd.get(player.id) ?? -1000) <= 100) id = jobEndStand.get(player.id);
  if (!id) return null;
  try {
    const st = world.getEntity(id);
    return st && st.isValid ? st : null;
  } catch (e) {
    return null;
  }
}


export function notePlaced(player, a, b, wp) {
  const id = a && a.stand && a.stand.id;
  const e = id && wholeScan.get(id);
  if (!e) return;
  (e.recent || (e.recent = new Map())).set(wp.x + "," + wp.y + "," + wp.z, system.currentTick);
  const pit = itemOf(b);
  if (pit) lastPlaced.set(player.id, { it: pit, t: system.currentTick });
  if (!e.miss || !e.total) return;
  if (e.skip && layerSkip(b.p.type.id)) return;
  e.missN = Math.max(0, (e.missN ?? 0) - 1);
  e.pct = (e.total - e.missN) / e.total;
  const it = itemOf(b);
  if (it && e.left && e.left.get(it)) e.left.set(it, Math.max(0, e.left.get(it) - (b.pairCost ?? 1)));
  const wpr = wholeProg.get(player.id);
  if (wpr && wpr.stand === id) wpr.pct = e.pct;
}

export function noteHandPlaced(pos, typeId) {
  const k = pos.x + "," + pos.y + "," + pos.z;
  const now = system.currentTick;
  for (const e of wholeScan.values()) {
    const m = e.missIdx && e.missIdx.get(k);
    if (!m || !sameBlock(typeId, m.id)) continue;
    e.missIdx.delete(k);
    (e.recent || (e.recent = new Map())).set(k, now);
    if (!e.total) continue;
    e.missN = Math.max(0, (e.missN ?? 0) - 1);
    e.pct = (e.total - e.missN) / e.total;
    if (m.it && e.left && e.left.get(m.it)) e.left.set(m.it, Math.max(0, e.left.get(m.it) - m.c));
  }
}

world.afterEvents.playerPlaceBlock.subscribe(ev => {
  try {
    noteHandPlaced(ev.block.location, ev.block.typeId);
  } catch (e) {}
});

export function* scanWhole(dim, a, skip, out) {
  const miss = [];
  const left = new Map();
  const all = new Set();
  const need = new Map();
  const pts = new Map();
  const start = system.currentTick;
  const recent = out.recent || (out.recent = new Map());
  const prevIdx = out.missIdx;
  let total = 0, n = 0, missN = 0, unk = 0;
  for (const b of a.data.list) {
    if (b.second || flowLiquid(b)) continue;
    if (a.layer >= 0 && !visible(a, b)) continue;
    if (skip && layerSkip(b.p.type.id)) continue;
    const wp = toWorld(a, b);
    let w;
    try {
      w = dim.getBlock(wp);
    } catch (e) {}
    const wasMiss = !w && prevIdx ? prevIdx.get(wp.x + "," + wp.y + "," + wp.z) : null;
    if (!w && !wasMiss) {
      unk++;
      if (++n % 400 === 0) yield;
      continue;
    }
    total++;
    const it0 = itemOf(b);
    if (it0) {
      all.add(it0);
      need.set(it0, (need.get(it0) || 0) + (b.pairCost ?? 1));
    }
    if (it0) {
      let arr = pts.get(it0);
      if (!arr) pts.set(it0, arr = []);
      const seen = need.get(it0);
      if (arr.length < PTS_MAX) arr.push(wp);
      else if (Math.random() * seen < PTS_MAX) arr[Math.floor(Math.random() * PTS_MAX)] = wp;
    }
    if (wasMiss || !sameBlock(w.typeId, b.p.type.id)) {
      missN++;
      const it = it0;
      if (miss.length < 20000) miss.push({ x: wp.x, y: wp.y, z: wp.z, id: b.p.type.id, it, c: b.pairCost ?? 1 });
      if (it) left.set(it, (left.get(it) || 0) + (b.pairCost ?? 1));
    }
    if (++n % 400 === 0) yield;
  }
  const kept = [];
  for (const m of miss) {
    const t = recent.get(m.x + "," + m.y + "," + m.z);
    if (t !== undefined && t >= start) {
      missN--;
      if (m.it && left.has(m.it)) left.set(m.it, Math.max(0, left.get(m.it) - m.c));
    } else kept.push(m);
  }
  for (const [k, t] of recent) if (t < start) recent.delete(k);
  out.miss = kept;
  out.missIdx = new Map(kept.map(m => [m.x + "," + m.y + "," + m.z, m]));
  out.left = left;
  out.all = all;
  out.need = need;
  out.pts = pts;
  out.total = total;
  out.missN = missN;
  out.unk = unk;
  out.skip = skip;
  out.pct = total ? (total - missN) / total : 1;
  out.running = false;
  out.t = out.again ? -1000 : system.currentTick;
  out.again = false;
}

system.runInterval(() => {
  if (!LEAD) return;
  const now = system.currentTick;
  for (const player of world.getPlayers()) {
    try {
      const stand = jobStand(player) || standHere(player, barReach(player)) || nearestStand(player);
      if (!stand) {
        continue;
      }
      const st = standState(stand);
      if (st.hid) {
        continue;
      }
      const a = standBuild(stand);
      if (!a) {
        continue;
      }
      const live = jobs.has(player.id) || setting(player, SHOW_PROG_KEY, true) === true || markStyle(player) !== "off";
      if (!live && setting(player, AUTO_STAND_KEY, true) !== true) continue;
      let e = wholeScan.get(stand.id);
      if (!e) wholeScan.set(stand.id, e = { running: false, t: -1000, miss: null, pct: 0, scope: "" });
      const sa = a.layer >= 0 && setting(player, LAYER_PROG_KEY, true) !== true ? Object.assign({}, a, { layer: -1 }) : a;
      const scope = sa.layer + "|" + (sa.lm || 0);
      if (e.scope !== scope) {
        e.scope = scope;
        e.miss = null;
        wholeProg.delete(player.id);
        e.t = -1000;
        if (e.running) e.again = true;
      }
      if (!e.running && now - e.t > (jobs.has(player.id) ? 20 : live ? 40 : SLOW_SCAN)) {
        e.running = true;
        system.runJob(scanWhole(player.dimension, sa, setting(player, SKIP_DECOR_KEY, true) === true, e));
      }
      if (e.miss && !e.again) {
        const top = a.data.size.y;
        const lbl = a.layer < 0 ? "" : a.lm === 1 ? "Layers 1-" + (a.layer + 1) : a.lm === 2 ? "Layers " + (a.layer + 1) + "-" + top : "Layer " + (a.layer + 1);
        wholeProg.set(player.id, { stand: stand.id, name: buildName(a.build.item), pct: e.pct, t: now, lbl });
        const isBuilt = e.missN > 0 ? false : sa.layer < 0 && e.total > 0 && e.unk === 0 ? true : st.built;
        if (isBuilt !== st.built) {
          if (isBuilt === true && st.built === false) st.arm = 2;
          st.built = isBuilt;
          saveStand(stand, st);
        }
      }
      if (st.ly >= 0) continue;
      if (!e.miss) {
        continue;
      }
      if (st.nm || !e.miss.length || e.pct < 0.85 || jobs.has(player.id)) continue;
      const ms = markStyle(player);
      if (ms === "off") continue;
      const l = player.location;
      const d2 = w => (w.x + 0.5 - l.x) ** 2 + (w.y + 0.5 - l.y) ** 2 + (w.z + 0.5 - l.z) ** 2;
      const near = e.miss.slice().sort((p, q) => d2(p) - d2(q));
      setMarks(player, near.slice(0, 96), ms);
    } catch (err) {}
  }
}, 30);

export const markSets = new Map();

export function setMarks(player, cells, style) {
  markSets.set(player.id, { dim: player.dimension, cells, style, t: system.currentTick });
}

system.runInterval(() => {
  if (!LEAD || !markSets.size) return;
  const now = system.currentTick;
  for (const [id, m] of markSets) {
    if (now - m.t > 40) {
      markSets.delete(id);
      continue;
    }
    let shown = 0;
    for (const wp of m.cells) {
      if (shown >= 48) break;
      let w;
      try {
        w = m.dim.getBlock(wp);
      } catch (err) {}
      if (!w || sameBlock(w.typeId, wp.id)) continue;
      markCube(m.dim, wp, m.style);
      shown++;
    }
  }
}, 6);

export const MARK_KEY = "bpl:markstyle";
export const MARK_STYLES = ["grid", "line", "off"];

export function markStyle(player) {
  const s = setting(player, MARK_KEY, "grid");
  return MARK_STYLES.includes(s) ? s : "grid";
}

const FACES = [
  ["bpl:miss_xy", 0.5, 0.5, -0.005],
  ["bpl:miss_xy", 0.5, 0.5, 1.005],
  ["bpl:miss_xz", 0.5, -0.005, 0.5],
  ["bpl:miss_xz", 0.5, 1.005, 0.5],
  ["bpl:miss_yz", -0.005, 0.5, 0.5],
  ["bpl:miss_yz", 1.005, 0.5, 0.5]
];

export function markCube(dim, w, style) {
  try {
    if (style === "line") dim.spawnParticle("bpl:miss_beam", { x: w.x + 0.5, y: w.y + 6, z: w.z + 0.5 });
    else if (style !== "off") for (const f of FACES) dim.spawnParticle(f[0], { x: w.x + f[1], y: w.y + f[2], z: w.z + f[3] });
  } catch (e) {}
}
export const layerAreas = new Map();
export const AREA_MAX = 5;
export const AREA_NEAR = 32;
export const AREA_DROP = 48;

export function dropArea(id) {
  const cur = layerAreas.get(id);
  if (!cur) return;
  areaRemove(world.getDimension(cur.dim), cur.name);
  layerAreas.delete(id);
}

export function holdArea(dim, id, box) {
  const now = system.currentTick;
  const cur = layerAreas.get(id);
  if (cur) {
    cur.t = now;
    if (JSON.stringify(cur.box) === JSON.stringify(box)) return;
    areaRemove(dim, cur.name);
    layerAreas.delete(id);
  }
  if (layerAreas.size >= AREA_MAX + 2) return;
  const name = "bpl_" + id.replace(/[^0-9a-zA-Z]/g, "").slice(-8);
  try {
    if (!areaAdd(dim, box.min.x + " " + box.min.y + " " + box.min.z + " " + box.max.x + " " + box.max.y + " " + box.max.z, name)) throw new Error("area");
    layerAreas.set(id, { name, dim: dim.id, box, t: now });
  } catch (e) {}
}

system.runInterval(() => {
  if (!LEAD) return;
  for (const p of world.getPlayers()) {
    try {
      scanStands(p.dimension);
    } catch (e) {}
  }
  const players = world.getPlayers();
  const far = c => {
    let best = Infinity;
    for (const p of players) {
      try {
        if (p.dimension.id !== c.dim) continue;
        const l = p.location, x = (c.box.min.x + c.box.max.x) / 2, z = (c.box.min.z + c.box.max.z) / 2;
        best = Math.min(best, (l.x - x) ** 2 + (l.z - z) ** 2);
      } catch (e) {}
    }
    return best;
  };
  const jobStands = new Set([...jobs.values()].map(j => j.standId));
  const nearEnough = (id, c) => {
    if (jobStands.has(id)) return true;
    const m = layerAreas.has(id) ? AREA_DROP : AREA_NEAR;
    return players.some(p => {
      try {
        return p.dimension.id === c.dim && nearBox(p.location, c.box, m);
      } catch (e) {
        return false;
      }
    });
  };
  const order = [...buildCache].map(([id, c]) => [id, c, far(c)]).sort((x, y) => x[2] - y[2]);
  let kept = 0;
  for (const [id, c] of order) {
    try {
      const dim = world.getDimension(c.dim);
      {
        if ((c.stand && c.stand.isValid && standState(c.stand).hid) || kept >= AREA_MAX || !nearEnough(id, c)) {
          dropArea(id);
          continue;
        }
        kept++;
        const cb = (c.rec && c.rec.tbox) || c.box;
        const box = { min: { x: cb.min.x, y: cb.min.y, z: cb.min.z }, max: { x: cb.max.x, y: cb.max.y, z: cb.max.z } };
        holdArea(dim, id, box);
      }
    } catch (e) {}
  }
}, 40);

system.runInterval(() => {
  const now = system.currentTick;
  for (const [id, ar] of layerAreas) {
    if (buildCache.has(id)) continue;
    let inside = false;
    for (const p of world.getPlayers()) {
      try {
        if (p.dimension.id === ar.dim && nearBox(p.location, ar.box, 16)) inside = true;
      } catch (e) {}
    }
    if (inside) continue;
    areaRemove(world.getDimension(ar.dim), ar.name);
    layerAreas.delete(id);
  }
}, 100);

export function layerCells(data, y) {
  let m = layerCache.get(data);
  if (!m) {
    m = new Map();
    for (const b of data.list) {
      if (b.second) continue;
      if (!m.has(b.y)) m.set(b.y, []);
      m.get(b.y).push(b);
    }
    layerCache.set(data, m);
  }
  return m.get(y) || [];
}

system.runInterval(() => {
  if (!LEAD) return;
  for (const player of world.getPlayers()) {
    try {
      if (setting(player, AUTO_LAYER_KEY, true) !== true || jobs.has(player.id)) continue;
      const stand = standHere(player) || nearestStand(player);
      if (!stand) {
        const fc = farHere(player);
        if (fc) farLayer(player, fc);
        continue;
      }
      const st = standState(stand);
      if (st.ly < 0 || st.hid) continue;
      const a = standBuild(stand);
      if (!a) continue;
      const top = a.data.size.y - 1;
      if (st.ly > top) continue;
      const skip = setting(player, SKIP_DECOR_KEY, true) === true;
      const miss = [];
      let unloaded = false, total = 0;
      let seen = layerSeen.get(stand.id);
      const seenKey = st.ly + "|" + a.bx + "," + a.by + "," + a.bz + "|" + a.rot;
      if (!seen || seen.key !== seenKey) layerSeen.set(stand.id, seen = { key: seenKey, ok: new Set() });
      for (const b of layerCells(a.data, st.ly)) {
        if (flowLiquid(b) || (skip && layerSkip(b.p.type.id)) || (a.lm !== 2 && hangsFromBuild(a, b))) continue;
        total++;
        const wp = toWorld(a, b);
        const k = wp.x + "," + wp.y + "," + wp.z;
        let w;
        try {
          w = player.dimension.getBlock(wp);
        } catch (e) {}
        if (!w) {
          unloaded = true;
          if (!seen.ok.has(k)) miss.push({ x: wp.x, y: wp.y, z: wp.z, id: b.p.type.id });
          continue;
        }
        if (sameBlock(w.typeId, b.p.type.id)) seen.ok.add(k);
        else {
          seen.ok.delete(k);
          miss.push({ x: wp.x, y: wp.y, z: wp.z, id: b.p.type.id });
        }
      }
      if (unloaded) holdArea(player.dimension, stand.id, boxOf(a));
      const done = miss.length === 0;
      layerProg.set(player.id, { stand: stand.id, ly: st.ly, pct: total ? (total - miss.length) / total : 1, t: system.currentTick });
      if (!st.nm && !done && total > 0 && (total - miss.length) / total >= 0.85) {
        const l = player.location;
        const d2 = w => (w.x + 0.5 - l.x) ** 2 + (w.y + 0.5 - l.y) ** 2 + (w.z + 0.5 - l.z) ** 2;
        miss.sort((p, q) => d2(p) - d2(q));
        const ms = markStyle(player);
        if (ms !== "off") setMarks(player, miss.slice(0, 96), ms);
      }
      if (!done) continue;
      const down = st.lm === 2;
      if (down ? st.ly <= 0 : st.ly >= top) {
        if (!st.lyDone) {
          st.lyDone = true;
          st.built = true;
          st.arm = 2;
          saveStand(stand, st);
          tell(player, "§6Buildmatica Plus§7: §fAll layers are done!");
        }
        continue;
      }
      const from = st.ly + 1;
      st.ly += down ? -1 : 1;
      st.lyDone = false;
      saveStand(stand, st);
      tell(player, "§6Buildmatica Plus§7: §fLayer §e" + from + " §7> §a" + (st.ly + 1));
    } catch (e) {}
  }
}, 30);

export function progressText(player, stand) {
  try {
    const a = standBuild(stand);
    if (!a) return "";
    const ps = statusOf(player, stand, Object.assign({}, a, { layer: -1 }));
    return ps && typeof ps.pct === "number" ? "   Done: " + ps.pct + "%%" : "";
  } catch (e) {
    return "";
  }
}

export function* clearJob(player, box, stands) {
  const dim = player.dimension;
  let n = 0, removed = 0, missed = 0;
  dropsOff(200);
  for (let x = box.min.x; x <= box.max.x; x++) {
    for (let z = box.min.z; z <= box.max.z; z++) {
      for (let y = box.max.y; y >= box.min.y; y--) {
        try {
          const blk = dim.getBlock({ x, y, z });
          if (!blk) missed++;
          else if (!blk.isAir && !blk.typeId.startsWith("bmg:")) {
            blk.setType("minecraft:air");
            removed++;
          }
        } catch (e) {
          missed++;
        }
        if ((++n & 511) === 0) {
          dropsOff(200);
          yield;
        }
      }
    }
  }
  for (const stand of stands) {
    try {
      if (!stand.isValid) continue;
      const st = standState(stand);
      st.hid = false;
      st.noAuto = false;
      st.nm = false;
      st.built = false;
      st.arm = 0;
      saveStand(stand, st);
      status.delete(stand.id);
      ghostRefresh(stand);
    } catch (e) {}
  }
  tell(player, "§6Buildmatica Plus§7: §fArea cleared: " + removed + " blocks removed.");
  if (missed) tell(player, "§6Buildmatica Plus§7: §cPart of the area is not loaded. Go closer and clear again.");
}

export function buildGrid(stand, a) {
  const grid = gridBoxFor(stand);
  return { box: grid || tightBox(a), stands: grid ? grid.stands : [stand] };
}

export function startClear(player) {
  if (player.getGameMode() !== GameMode.Creative) return "Clear area works in Creative only.";
  const stand = nearestStand(player);
  const a = stand ? standBuild(stand) : null;
  if (!a) return "No build near you.";
  if (!canEdit(player, stand)) return lockText(stand);
  const grid = buildGrid(stand, a);
  system.runJob(clearJob(player, grid.box, grid.stands));
  return null;
}

export const hasBuild = new Map();
export const tapped = new Map();

export function tappedStand(player) {
  const id = tapped.get(player.id);
  if (!id) return null;
  let stand;
  try {
    stand = world.getEntity(id);
  } catch (e) {}
  if (!stand || !stand.isValid) return null;
  const dx = stand.location.x - player.location.x, dz = stand.location.z - player.location.z;
  return dx * dx + dz * dz <= 64 ? stand : null;
}

system.runInterval(() => {
  if (!LEAD) return;
  if (!candidates) startScan();
  hasBuild.clear();
  for (const player of world.getPlayers()) {
    try {
      for (const stand of standsNear(player.dimension, player.location, SCAN)) {
        if (hasBuild.has(stand.id)) continue;
        const build = buildOf(stand);
        hasBuild.set(stand.id, !!build);
        const data = build ? blocksOf(build) : null;
        if (data) {
          const st = standState(stand);
          syncStand(stand, st, data);
        }
      }
    } catch (e) {}
  }
}, 20);

world.beforeEvents.playerInteractWithEntity.subscribe(ev => {
  if (!LEAD) return;
  const stand = ev.target;
  if (!stand || stand.typeId !== "minecraft:armor_stand" || ev.player.isSneaking) return;
  if (!hasBuild.get(stand.id)) {
    if (ev.itemStack || !candidates || !candidates.length) return;
    ev.cancel = true;
    const player = ev.player;
    tapped.set(player.id, stand.id);
    system.run(() => {
      setSetting(player, TAB_KEY, "look");
      freshMenu(player, undefined, "pick");
    });
    return;
  }
  const held = ev.itemStack?.typeId;
  if (held && candidates && candidates.includes(held) && canEdit(ev.player, stand)) return;
  ev.cancel = true;
  const player = ev.player;
  system.run(() => freshMenu(player));
});
